import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { InjectOptions } from 'fastify';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { crearAplicacion } from '../aplicacion';
import { cargarInicial, prepararBase } from '../comandos/instalar';
import { crearFuente } from '../compartido/base-de-datos';
import { raizApi, type Configuracion } from '../compartido/configuracion';
import type { Rol } from '../compartido/contratos';
import { Usuarios } from '../modulos/identidad/aplicacion/usuarios';
import { codigoEn, pasoActual } from '../modulos/identidad/dominio/totp';

export const ORIGEN = 'http://panel.prueba';
const BASE = 'GrupoPecuarioWeb_Pruebas';
const CLAVE = 'Clave-de-prueba-92';

export async function configuracionDePrueba(cambios: Partial<Configuracion> = {}): Promise<Configuracion> {
  const archivo = resolve(raizApi, '.env');
  if (existsSync(archivo)) process.loadEnvFile(archivo);
  return {
    ENTORNO: 'pruebas', PUERTO: 0, DIRECCION: '127.0.0.1', ORIGEN_PANEL: ORIGEN, BD_NOMBRE: BASE, CLAVE_CIFRADO: 'ab'.repeat(32),
    BD_SERVIDOR: process.env.BD_SERVIDOR ?? 'localhost\\SQLEXPRESS', BD_PUERTO: Number(process.env.BD_PUERTO ?? 1433), BD_USUARIO: process.env.BD_USUARIO ?? '', BD_CLAVE: process.env.BD_CLAVE ?? '', BD_CONFIAR_CERTIFICADO: 'si',
    CARPETA_ARCHIVOS: await mkdtemp(join(tmpdir(), 'pecuario-')), ...cambios,
  };
}
async function borrarBase(c: Configuracion) {
  if (!c.BD_NOMBRE.endsWith('_Pruebas')) throw new Error('Solo se borra la base de pruebas');
  const servidor = await crearFuente(c, 'master').initialize();
  await servidor.query(`IF DB_ID('${c.BD_NOMBRE}') IS NOT NULL BEGIN ALTER DATABASE [${c.BD_NOMBRE}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [${c.BD_NOMBRE}]; END`);
  await servidor.destroy();
}

let clientes = 0;
export class Cliente {
  // Cada persona llega desde su propia dirección: el límite de intentos es por dirección
  private readonly remoteAddress = `10.0.0.${(clientes++ % 250) + 1}`;
  cookie = '';
  csrf = '';
  constructor(readonly app: NestFastifyApplication) {}
  async pedir(method: InjectOptions['method'], url: string, cuerpo?: unknown, cabeceras: Record<string, string> = {}) {
    const r = await this.app.inject({
      method, remoteAddress: this.remoteAddress, url: url.startsWith('/recursos') ? url : `/api/v1${url}`,
      headers: { origin: ORIGEN, ...(this.cookie && { cookie: this.cookie }), ...(this.csrf && { 'x-csrf': this.csrf }), ...cabeceras },
      ...(cuerpo !== undefined && { payload: cuerpo as never }),
    });
    const nueva = r.cookies.find((c) => c.name === 'sesion');
    if (nueva) this.cookie = `sesion=${nueva.value}`;
    return { estado: r.statusCode, cuerpo: (r.headers['content-type']?.includes('json') && r.body ? r.json() : r.rawPayload) as any, cabeceras: r.headers };
  }
  archivo(url: string, datos: Buffer, campos: Record<string, string> = {}) {
    const borde = '----prueba';
    const partes = Object.entries(campos).map(([k, v]) => Buffer.from(`--${borde}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
    const cuerpo = Buffer.concat([...partes, Buffer.from(`--${borde}\r\nContent-Disposition: form-data; name="archivo"; filename="foto.png"\r\nContent-Type: image/png\r\n\r\n`), datos, Buffer.from(`\r\n--${borde}--\r\n`)]);
    return this.pedir('POST', url, cuerpo, { 'content-type': `multipart/form-data; boundary=${borde}` });
  }
}

export async function levantar(cambios: Partial<Configuracion> = {}) {
  const c = await configuracionDePrueba(cambios);
  await borrarBase(c);
  await prepararBase(c);
  await cargarInicial(c);
  const app = await crearAplicacion(c);
  app.useLogger(['error']);
  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  /** Recorre el acceso completo: clave temporal, doble factor y clave propia */
  const entrar = async (rol: Rol, correo = `${rol}@prueba.pe`) => {
    const { claveTemporal, id } = await app.get(Usuarios).crear({ correo, nombre: `Prueba ${rol}`, rol }, { usuarioId: null });
    const cliente = new Cliente(app);
    const primero = await cliente.pedir('POST', '/admin/acceso', { correo, clave: claveTemporal });
    const secreto: string = primero.cuerpo.configurar.secreto;
    const segundo = await cliente.pedir('POST', '/admin/acceso/doble-factor', { codigo: codigoEn(secreto, pasoActual()) });
    cliente.csrf = (await cliente.pedir('GET', '/admin/sesion')).cuerpo.csrf;
    const cambio = await cliente.pedir('POST', '/admin/cuenta/clave', { actual: claveTemporal, nueva: CLAVE });
    if (cambio.estado !== 204) throw new Error(JSON.stringify([primero, segundo, cambio]));
    return { cliente, id, correo, clave: CLAVE, secreto, codigos: segundo.cuerpo.codigos as string[] };
  };
  const terminar = async () => {
    await app.close();
    await borrarBase(c);
    await rm(c.CARPETA_ARCHIVOS, { recursive: true, force: true });
  };
  return { app, entrar, terminar, configuracion: c };
}
