import { NestFactory } from '@nestjs/core';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { ModuloPrincipal } from '../aplicacion';
import { BaseDeDatos, crearFuente } from '../compartido/base-de-datos';
import { raizProyecto, type Configuracion } from '../compartido/configuracion';
import { contenidoInicial, type Imagen, type Procedencia, type Tipo } from '../compartido/contratos';
import { Biblioteca } from '../modulos/multimedia/aplicacion/biblioteca';
import { RepositorioDeContenido } from '../modulos/contenido/infraestructura/repositorio-de-contenido';

/** Crea la base si no existe y aplica las migraciones pendientes */
export async function prepararBase(c: Configuracion) {
  const servidor = await crearFuente(c, 'master').initialize();
  try { await servidor.query(`IF DB_ID(N'${c.BD_NOMBRE}') IS NULL CREATE DATABASE [${c.BD_NOMBRE}] COLLATE Modern_Spanish_CI_AI`); } finally { await servidor.destroy(); }
  const base = await crearFuente(c).initialize();
  try { return (await base.runMigrations({ transaction: 'all' })).length; } finally { await base.destroy(); }
}

const procedencia = (src: string): Procedencia => (src.includes('provisional-') ? 'generada-con-ia' : src.includes('marca-') ? 'marca-aliada' : 'corporativa');

/** Llena la base con la web actual, ya publicada. Solo la primera vez. */
export async function cargarInicial(c: Configuracion) {
  const app = await NestFactory.createApplicationContext(ModuloPrincipal.con(c), { logger: ['error'] });
  try {
    const bd = app.get(BaseDeDatos);
    if ((await bd.consultar<{ n: number }>('SELECT COUNT(*) AS n FROM contenido.Elemento'))[0]!.n > 0) return false;
    const biblioteca = app.get(Biblioteca);
    const repositorio = app.get(RepositorioDeContenido);
    const subidas = new Map<string, string>();

    const subir = async (i: Imagen, dueno?: string) => {
      // El texto alternativo es de la imagen: la misma foto con otro texto se guarda aparte
      const huella = `${i.src}|${i.alt}`;
      let version = subidas.get(huella);
      if (!version) {
        const datos = await readFile(resolve(raizProyecto, 'web/public', i.src));
        const origen = procedencia(i.src);
        const nombre = dueno ?? i.src.replace(/^img\/(provisional-)?/, '').replace(/\.\w+$/, '').replaceAll('-', ' ');
        version = (await biblioteca.subir({ nombre: nombre[0]!.toUpperCase() + nombre.slice(1), textoAlternativo: i.alt, procedencia: origen, licencia: '' }, datos, { usuarioId: null })).versionId;
        subidas.set(huella, version);
      }
      return { recurso: version, ...(i.foco && { foco: i.foco }) };
    };
    /** Cambia cada imagen de la web por su referencia en la biblioteca */
    const convertir = async (v: unknown, dueno?: string): Promise<unknown> => {
      if (Array.isArray(v)) { const salida = []; for (const x of v) salida.push(await convertir(x)); return salida; }
      if (!v || typeof v !== 'object') return v;
      if ('src' in v) return subir(v as Imagen, dueno);
      const { nombre } = v as { nombre?: string };
      const salida: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) salida[k] = await convertir(x, nombre);
      return salida;
    };
    const i = contenidoInicial;
    const varios = (tipo: Tipo, lista: { clave: string }[]) => lista.map(({ clave, ...datos }, n) => ({ tipo, clave, datos: { ...datos, orden: (n + 1) * 10 } }));
    const elementos: { tipo: Tipo; clave: string; datos: unknown }[] = [
      { tipo: 'pagina', clave: 'inicio', datos: i.pagina }, { tipo: 'pedido', clave: 'pedido', datos: i.pedido }, { tipo: 'contacto', clave: 'contacto', datos: i.empresa },
      { tipo: 'apariencia', clave: 'apariencia', datos: i.apariencia }, { tipo: 'seo', clave: 'seo', datos: i.seo },
      ...varios('linea', i.lineas), ...varios('especial', i.especiales), ...varios('asesor', i.asesores), ...varios('marca', i.marcas),
    ];
    const listos: { tipo: Tipo; clave: string; datos: unknown }[] = [];
    for (const e of elementos) listos.push({ ...e, datos: await convertir(e.datos) });
    await bd.transaccion(async (t) => {
      const detalles = [];
      for (const e of listos) {
        const { id } = await repositorio.crearElemento(e.tipo, e.clave, t);
        const version = await repositorio.crearBorrador(id, e.tipo, e.datos, null, t);
        await repositorio.cambiarEstado(version, 'publicado', t);
        await repositorio.senalarPublicada(id, version, t);
        detalles.push({ versionId: version, accion: 'publicar' as const });
      }
      await repositorio.anotarPublicacion('Carga inicial con la web existente', null, detalles, t);
    });
    return true;
  } finally { await app.close(); }
}
