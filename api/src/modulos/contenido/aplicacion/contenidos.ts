import { Inject, Injectable } from '@nestjs/common';
import { BaseDeDatos, bloquear, type Consultas } from '../../../compartido/base-de-datos';
import { CONFIGURACION, type Configuracion } from '../../../compartido/configuracion';
import { armarContenido, definicionDe, imagenesDe, revisar, revisarConjunto, type Contenido, type ElementoArmable, type Problema, type Tipo } from '../../../compartido/contratos';
import { ErrorDeNegocio, noEncontrado } from '../../../compartido/errores';
import { Auditoria, type Autor } from '../../auditoria/auditoria';
import { aImagen, RepositorioDeRecursos } from '../../multimedia/infraestructura/repositorio-de-recursos';
import { aClave, hoyEnLima, problemasParaPublicar } from '../dominio/reglas';
import { RepositorioDeContenido, type ElementoGuardado } from '../infraestructura/repositorio-de-contenido';

const DURACION_MS = 60_000;
const cambioAjeno = () => new ErrorDeNegocio(412, 'Otra persona cambió este contenido mientras lo editabas. Recarga para ver su versión.');
interface Publicado { contenido: Contenido; imagenes: Set<string>; asesores: Map<string, string>; vence: number }

@Injectable()
export class Contenidos {
  private memoria: Publicado | null = null;
  constructor(
    private readonly repositorio: RepositorioDeContenido,
    private readonly recursos: RepositorioDeRecursos,
    private readonly auditoria: Auditoria,
    private readonly bd: BaseDeDatos,
    @Inject(CONFIGURACION) private readonly configuracion: Configuracion,
  ) {}

  nombreDe(e: { tipo: Tipo; clave: string; publicada?: { datos: Record<string, unknown> } | null; borrador?: { datos: Record<string, unknown> } | null }) {
    const d = definicionDe(e.tipo);
    const datos = e.borrador?.datos ?? e.publicada?.datos;
    return d.titulo && datos ? String(datos[d.titulo] ?? e.clave) : d.nombre;
  }
  private resumen(e: ElementoGuardado) {
    const actual = e.borrador ?? e.publicada!;
    return { id: e.id, tipo: e.tipo, clave: e.clave, nombre: this.nombreDe(e), estado: actual.estado, publicado: !!e.publicada, modificadoEn: actual.modificadoEn, autor: actual.autor, marca: actual.marca, orden: actual.datos.orden ?? null, imagen: imagenesDe(e.tipo, actual.datos)[0]?.uso.recurso ?? null };
  }
  private async uno(id: string, t?: Consultas) {
    const [e] = await this.repositorio.elementos({ id }, t);
    if (!e) throw noEncontrado('Ese contenido');
    return e;
  }

  async listar(tipo: Tipo) {
    const lista = (await this.repositorio.elementos({ tipo })).map((e) => this.resumen(e));
    const fotos = await this.imagenes(lista.flatMap((e) => e.imagen ?? []));
    return lista.sort((a, b) => Number(a.orden) - Number(b.orden)).map((e) => ({ ...e, imagen: e.imagen ? fotos[e.imagen] ?? null : null }));
  }
  async obtener(id: string) {
    const e = await this.uno(id);
    const actual = e.borrador ?? e.publicada!;
    return { ...this.resumen(e), datos: actual.datos, numero: actual.numero };
  }
  /** Todo lo necesario para dibujar la web en el panel con los borradores */
  async vistaPrevia() {
    const elementos = (await this.repositorio.elementos()).map((e) => ({ id: e.id, tipo: e.tipo, clave: e.clave, datos: (e.borrador ?? e.publicada!).datos }));
    return { elementos, imagenes: await this.imagenes(elementos.flatMap((e) => imagenesDe(e.tipo, e.datos).map((i) => i.uso.recurso))) };
  }
  private async imagenes(ids: string[]) {
    return Object.fromEntries([...(await this.recursos.versiones([...new Set(ids)]))].map(([id, v]) => [id, aImagen(v)]));
  }

  private async revisarImagenes(tipo: Tipo, datos: unknown, t: Consultas) {
    const usos = imagenesDe(tipo, datos);
    const halladas = await this.recursos.versiones(usos.map((i) => i.uso.recurso), t);
    const faltan = usos.filter((i) => !halladas.has(i.uso.recurso.toLowerCase()));
    if (faltan.length) throw new ErrorDeNegocio(422, 'Revisa los datos marcados.', faltan.map((i) => ({ ruta: i.ruta, mensaje: 'La imagen ya no está en la biblioteca.' })));
  }
  private limpios(tipo: Tipo, entrada: unknown) {
    const { datos, problemas } = revisar(tipo, entrada);
    if (!datos) throw new ErrorDeNegocio(422, 'Revisa los datos marcados.', problemas);
    return datos;
  }

  async crear(tipo: Tipo, entrada: unknown, autor: Autor) {
    const d = definicionDe(tipo);
    if (d.unico || d.cerrado) throw new ErrorDeNegocio(409, 'De este tipo no se pueden agregar más.');
    const datos = this.limpios(tipo, entrada);
    return this.bd.transaccion(async (t) => {
      await this.revisarImagenes(tipo, datos, t);
      const { id } = await this.repositorio.crearElemento(tipo, aClave(String(datos[d.titulo!])), t);
      await this.repositorio.crearBorrador(id, tipo, datos, autor.usuarioId, t);
      await this.auditoria.anotar(autor, { accion: 'contenido.crear', entidad: tipo, entidadId: id, resumen: `Creó el borrador de ${d.singular} «${String(datos[d.titulo!])}»`, despues: datos }, t);
      return { id };
    });
  }

  async guardar(id: string, entrada: unknown, marca: string, autor: Autor) {
    await this.bd.transaccion(async (t) => {
      await bloquear(t, `elemento:${id}`);
      const e = await this.uno(id, t);
      const actual = e.borrador ?? e.publicada!;
      if (actual.marca !== marca) throw cambioAjeno();
      const datos = this.limpios(e.tipo, entrada);
      await this.revisarImagenes(e.tipo, datos, t);
      if (e.borrador) await this.repositorio.cambiarBorrador(e.borrador.id, e.tipo, datos, autor.usuarioId, t);
      else await this.repositorio.crearBorrador(id, e.tipo, datos, autor.usuarioId, t);
      await this.auditoria.anotar(autor, { accion: 'contenido.guardar', entidad: e.tipo, entidadId: id, resumen: `Guardó un borrador de «${this.nombreDe(e)}»`, antes: actual.datos, despues: datos }, t);
    });
    return this.obtener(id);
  }

  async moverBorrador(id: string, accion: 'revision' | 'devolver' | 'descartar', autor: Autor) {
    await this.bd.transaccion(async (t) => {
      await bloquear(t, `elemento:${id}`);
      const e = await this.uno(id, t);
      if (!e.borrador) throw new ErrorDeNegocio(409, 'Este contenido no tiene un borrador.');
      if (accion === 'descartar') await this.repositorio.borrarBorrador(e, t);
      else await this.repositorio.cambiarEstado(e.borrador.id, accion === 'revision' ? 'vista_previa' : 'borrador', t);
      const verbo = { revision: 'Envió a revisión', devolver: 'Devolvió a borrador', descartar: 'Descartó el borrador de' }[accion];
      await this.auditoria.anotar(autor, { accion: `contenido.${accion}`, entidad: e.tipo, entidadId: id, resumen: `${verbo} «${this.nombreDe(e)}»`, ...(accion === 'descartar' && { antes: e.borrador.datos }) }, t);
    });
  }

  async versiones(id: string) {
    await this.uno(id);
    return this.repositorio.versiones(id);
  }
  /** Nunca reescribe el pasado: copia la versión antigua en un borrador nuevo. */
  async restaurar(id: string, numero: number, autor: Autor) {
    await this.bd.transaccion(async (t) => {
      await bloquear(t, `elemento:${id}`);
      const e = await this.uno(id, t);
      if (e.borrador) throw new ErrorDeNegocio(409, 'Ya hay un borrador. Publícalo o descártalo antes de restaurar.');
      const antigua = (await this.repositorio.versiones(id, t)).find((v) => v.numero === numero);
      if (!antigua) throw noEncontrado('Esa versión');
      const datos = this.limpios(e.tipo, antigua.datos);
      await this.revisarImagenes(e.tipo, datos, t);
      await this.repositorio.crearBorrador(id, e.tipo, datos, autor.usuarioId, t);
      await this.auditoria.anotar(autor, { accion: 'contenido.restaurar', entidad: e.tipo, entidadId: id, resumen: `Restauró la versión ${numero} de «${this.nombreDe(e)}» como borrador` }, t);
    });
  }

  /** Publica varios borradores juntos: o salen todos o no sale ninguno. */
  async publicar(pedidos: { id: string; marca: string }[], nota: string, autor: Autor) {
    await this.bd.transaccion(async (t) => {
      await bloquear(t, 'publicar');
      const todos = await this.repositorio.elementos({}, t);
      const elegidos = pedidos.map((p) => {
        const e = todos.find((x) => x.id === p.id);
        if (!e?.borrador) throw new ErrorDeNegocio(409, 'Uno de los borradores ya no existe. Recarga la lista.');
        if (e.borrador.marca !== p.marca) throw cambioAjeno();
        return e;
      });
      const resultado = todos.flatMap((e): ElementoArmable[] => {
        const v = elegidos.includes(e) ? e.borrador : e.publicada;
        return v ? [{ tipo: e.tipo, clave: e.clave, datos: v.datos }] : [];
      });
      const fichas = await this.recursos.versiones(resultado.flatMap((e) => imagenesDe(e.tipo, e.datos).map((i) => i.uso.recurso)), t);
      const problemas: Problema[] = elegidos.flatMap((e) => problemasParaPublicar(e.tipo, e.borrador!.datos, fichas, this.configuracion.ENTORNO === 'produccion').map((p) => ({ ruta: `${e.id}:${p.ruta}`, mensaje: `${this.nombreDe(e)}: ${p.mensaje}` })));
      if (!problemas.length) problemas.push(...revisarConjunto(this.armar(resultado, fichas)));
      if (problemas.length) throw new ErrorDeNegocio(422, 'No se publicó nada. Corrige esto primero:', problemas);

      for (const e of elegidos) {
        if (e.publicada) await this.repositorio.cambiarEstado(e.publicada.id, 'archivado', t);
        await this.repositorio.cambiarEstado(e.borrador!.id, 'publicado', t);
        await this.repositorio.senalarPublicada(e.id, e.borrador!.id, t);
        await this.auditoria.anotar(autor, { accion: 'contenido.publicar', entidad: e.tipo, entidadId: e.id, resumen: `Publicó «${this.nombreDe(e)}»`, antes: e.publicada?.datos, despues: e.borrador!.datos }, t);
      }
      await this.repositorio.anotarPublicacion(nota, autor.usuarioId, elegidos.map((e) => ({ versionId: e.borrador!.id, accion: 'publicar' })), t);
    });
    this.memoria = null;
  }

  async retirar(id: string, autor: Autor) {
    await this.bd.transaccion(async (t) => {
      await bloquear(t, 'publicar');
      const todos = await this.repositorio.elementos({}, t);
      const e = todos.find((x) => x.id === id);
      if (!e) throw noEncontrado('Ese contenido');
      const d = definicionDe(e.tipo);
      if (d.unico || d.cerrado) throw new ErrorDeNegocio(409, 'Este contenido no se puede retirar.');
      if (!e.publicada) throw new ErrorDeNegocio(409, 'Todavía no está publicado. Descarta el borrador.');
      const quedan = todos.filter((x) => x !== e && x.publicada).map((x) => ({ tipo: x.tipo, clave: x.clave, datos: x.publicada!.datos }));
      const problemas = revisarConjunto(this.armar(quedan, new Map()));
      if (problemas.length) throw new ErrorDeNegocio(422, `No se puede retirar «${this.nombreDe(e)}»:`, problemas);
      if (e.borrador) await this.repositorio.borrarBorrador(e, t);
      await this.repositorio.cambiarEstado(e.publicada.id, 'archivado', t);
      await this.repositorio.retirarElemento(id, t);
      await this.repositorio.anotarPublicacion(`Se retiró «${this.nombreDe(e)}»`, autor.usuarioId, [{ versionId: e.publicada.id, accion: 'retirar' }], t);
      await this.auditoria.anotar(autor, { accion: 'contenido.retirar', entidad: e.tipo, entidadId: id, resumen: `Retiró de la web «${this.nombreDe(e)}»`, antes: e.publicada.datos }, t);
    });
    this.memoria = null;
  }

  /** Pasa los contenidos a la versión nueva de una imagen, siempre como borradores */
  async usarVersionNueva(recursoId: string, autor: Autor) {
    return this.bd.transaccion(async (t) => {
      const [nueva, ...viejas] = await this.repositorio.versionesDeRecurso(recursoId, t);
      if (!nueva) throw noEncontrado('Esa imagen');
      const cambiados: string[] = [];
      for (const e of await this.repositorio.elementos({}, t)) {
        const datos = structuredClone((e.borrador ?? e.publicada!).datos);
        const usos = imagenesDe(e.tipo, datos).filter((i) => viejas.includes(i.uso.recurso.toLowerCase()));
        if (!usos.length) continue;
        for (const { uso } of usos) uso.recurso = nueva;
        if (e.borrador) await this.repositorio.cambiarBorrador(e.borrador.id, e.tipo, datos, autor.usuarioId, t);
        else await this.repositorio.crearBorrador(e.id, e.tipo, datos, autor.usuarioId, t);
        cambiados.push(this.nombreDe(e));
      }
      return { cambiados };
    });
  }

  async resumenDeInicio() {
    const pendientes = (await this.repositorio.elementos()).filter((e) => e.borrador).map((e) => ({ ...this.resumen(e), imagen: undefined }));
    const [porRevisar, publicaciones] = await Promise.all([this.recursos.listar({ pagina: 1, tamano: 1, buscar: '', filtro: 'por-revisar' }), this.repositorio.ultimasPublicaciones()]);
    return { pendientes, imagenesPorRevisar: porRevisar.total, publicaciones };
  }

  private armar(elementos: ElementoArmable[], fichas: Awaited<ReturnType<RepositorioDeRecursos['versiones']>>) {
    return armarContenido(elementos, (id) => { const v = fichas.get(id.toLowerCase()); return v && aImagen(v); });
  }
  private async publicado(): Promise<Publicado> {
    if (this.memoria && this.memoria.vence > Date.now()) return this.memoria;
    const elementos = (await this.repositorio.elementos()).filter((e) => e.publicada).map((e) => ({ id: e.id, tipo: e.tipo, clave: e.clave, datos: e.publicada!.datos }));
    const ids = elementos.flatMap((e) => imagenesDe(e.tipo, e.datos).map((i) => i.uso.recurso));
    const contenido = this.armar(elementos, await this.recursos.versiones([...new Set(ids)]));
    return (this.memoria = { contenido, imagenes: new Set(ids), asesores: new Map(elementos.filter((e) => e.tipo === 'asesor').map((e) => [e.clave, e.id])), vence: Date.now() + DURACION_MS });
  }
  /** Lo que ve el público hoy */
  async publico(): Promise<Contenido> {
    const { contenido } = await this.publicado();
    const hoy = hoyEnLima();
    return { ...contenido, campanas: contenido.campanas.filter((c) => c.desde <= hoy && hoy <= c.hasta) };
  }
  async esImagenPublica(versionId: string) { return (await this.publicado()).imagenes.has(versionId); }
  async idDeAsesor(clave: string) { return (await this.publicado()).asesores.get(clave) ?? null; }
}
