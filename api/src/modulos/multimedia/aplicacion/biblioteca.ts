import { Injectable, Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { BaseDeDatos, type Consultas } from '../../../compartido/base-de-datos';
import { procedencias } from '../../../compartido/contratos';
import { ErrorDeNegocio, noEncontrado } from '../../../compartido/errores';
import { Auditoria, type Autor } from '../../auditoria/auditoria';
import { RepositorioDeUsuarios } from '../../identidad/infraestructura/repositorio-de-usuarios';
import { Almacen } from '../dominio/almacen';
import { procesarImagen } from '../infraestructura/imagenes';
import { RepositorioDeRecursos, type Ficha } from '../infraestructura/repositorio-de-recursos';

@Injectable()
export class Biblioteca implements OnApplicationBootstrap, OnModuleDestroy {
  private reloj?: NodeJS.Timeout;
  private limpieza = Promise.resolve();
  constructor(
    private readonly recursos: RepositorioDeRecursos,
    private readonly almacen: Almacen,
    private readonly auditoria: Auditoria,
    private readonly usuarios: RepositorioDeUsuarios,
    private readonly bd: BaseDeDatos,
  ) {}

  onApplicationBootstrap() {
    const limpiar = () => { this.limpieza = this.limpiar().catch((e: unknown) => new Logger('Limpieza').error(e)); };
    limpiar();
    this.reloj = setInterval(limpiar, 24 * 3600_000);
    this.reloj.unref();
  }
  /** Espera a la limpieza en curso: después se cierra la base */
  async onModuleDestroy() {
    clearInterval(this.reloj);
    await this.limpieza;
  }

  private async limpiar() {
    await this.usuarios.borrarVencidas();
    for (const version of await this.recursos.vaciarVencidos()) await this.almacen.borrar(version);
  }

  subir(ficha: Ficha, datos: Buffer, autor: Autor) {
    return this.guardar(datos, autor, async (t) => {
      const recursoId = await this.recursos.crear(ficha, t);
      await this.auditoria.anotar(autor, { accion: 'recurso.subir', entidad: 'recurso', entidadId: recursoId, resumen: `Subió la imagen «${ficha.nombre}»` }, t);
      return recursoId;
    });
  }

  /** Agrega una versión nueva. La web no cambia hasta que se publiquen los contenidos que la usan. */
  reemplazar(recursoId: string, datos: Buffer, autor: Autor) {
    return this.guardar(datos, autor, async (t) => {
      const ficha = await this.recursos.ficha(recursoId, t);
      if (!ficha || ficha.eliminado) throw noEncontrado('Esa imagen');
      // Un archivo distinto necesita su propia revisión
      await this.recursos.revisar(recursoId, null, t);
      await this.auditoria.anotar(autor, { accion: 'recurso.reemplazar', entidad: 'recurso', entidadId: recursoId, resumen: `Reemplazó la imagen «${ficha.nombre}»` }, t);
      return recursoId;
    });
  }

  private async guardar(datos: Buffer, autor: Autor, preparar: (t: Consultas) => Promise<string>) {
    const { ancho, alto, variantes } = await procesarImagen(datos);
    const versionId = randomUUID();
    try {
      for (const v of variantes) await this.almacen.guardar(`${versionId}/${v.ancho}.webp`, v.datos);
      const recursoId = await this.bd.transaccion(async (t) => {
        const id = await preparar(t);
        await this.recursos.agregarVersion({
          id: versionId, recursoId: id, hash: createHash('sha256').update(datos).digest('hex'), ancho, alto,
          variantes: variantes.map((v) => ({ ancho: v.ancho, bytes: v.datos.length })), autor: autor.usuarioId,
        }, t);
        return id;
      });
      return { id: recursoId, versionId };
    } catch (e) {
      await this.almacen.borrar(versionId);
      throw e;
    }
  }

  async cambiarFicha(id: string, ficha: Ficha, autor: Autor) {
    await this.conFicha(id, async (previa, t) => {
      await this.recursos.cambiarFicha(id, ficha, t);
      await this.auditoria.anotar(autor, { accion: 'recurso.cambiar', entidad: 'recurso', entidadId: id, resumen: `Cambió los datos de «${ficha.nombre}»`, antes: { nombre: previa.nombre, textoAlternativo: previa.textoAlternativo, procedencia: previa.procedencia, licencia: previa.licencia }, despues: ficha }, t);
    });
  }
  async aprobar(id: string, autor: Autor) {
    await this.conFicha(id, async (f, t) => {
      if (!procedencias[f.procedencia].provisional) throw new ErrorDeNegocio(409, 'Esta imagen no necesita revisión.');
      if (!f.licencia) throw new ErrorDeNegocio(422, 'Antes de aprobarla, escribe de dónde viene y con qué permiso se usa.', [{ ruta: 'licencia', mensaje: 'Completa este campo' }]);
      await this.recursos.revisar(id, autor.usuarioId, t);
      await this.auditoria.anotar(autor, { accion: 'recurso.aprobar', entidad: 'recurso', entidadId: id, resumen: `Aprobó la imagen provisional «${f.nombre}»`, despues: { licencia: f.licencia } }, t);
    });
  }
  async retirar(id: string, autor: Autor) {
    await this.conFicha(id, async (f, t) => {
      if (f.visible) throw new ErrorDeNegocio(409, 'La imagen está en uso. Cámbiala primero en el contenido que la muestra.');
      await this.recursos.mandarAPapelera(id, true, t);
      await this.auditoria.anotar(autor, { accion: 'recurso.retirar', entidad: 'recurso', entidadId: id, resumen: `Envió a la papelera «${f.nombre}»` }, t);
    });
  }
  async recuperar(id: string, autor: Autor) {
    await this.conFicha(id, async (f, t) => {
      await this.recursos.mandarAPapelera(id, false, t);
      await this.auditoria.anotar(autor, { accion: 'recurso.recuperar', entidad: 'recurso', entidadId: id, resumen: `Recuperó de la papelera «${f.nombre}»` }, t);
    }, true);
  }

  private conFicha(id: string, tarea: (f: NonNullable<Awaited<ReturnType<RepositorioDeRecursos['ficha']>>>, t: Consultas) => Promise<void>, enPapelera = false) {
    return this.bd.transaccion(async (t) => {
      const ficha = await this.recursos.ficha(id, t);
      if (!ficha || ficha.eliminado !== enPapelera) throw noEncontrado('Esa imagen');
      await tarea(ficha, t);
    });
  }
}
