import 'reflect-metadata';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import estaticos from '@fastify/static';
import { Global, Module, RequestMethod, type DynamicModule } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ModuloDeBaseDeDatos } from './compartido/base-de-datos';
import { CONFIGURACION, raizProyecto, type Configuracion } from './compartido/configuracion';
import { FiltroDeErrores } from './compartido/errores';
import { ModuloDeAuditoria } from './modulos/auditoria/auditoria';
import { ModuloDeContenido } from './modulos/contenido/contenido.modulo';
import { ModuloDeIdentidad } from './modulos/identidad/identidad.modulo';
import { ModuloDeMultimedia } from './modulos/multimedia/multimedia.modulo';
import { ModuloDePedidos } from './modulos/pedidos/pedidos.modulo';
import { ModuloDeSalud } from './modulos/salud/salud.modulo';

@Global()
@Module({})
export class ModuloPrincipal {
  static con(configuracion: Configuracion): DynamicModule {
    return {
      module: ModuloPrincipal,
      providers: [{ provide: CONFIGURACION, useValue: configuracion }],
      exports: [CONFIGURACION],
      imports: [ModuloDeBaseDeDatos, ModuloDeAuditoria, ModuloDeIdentidad, ModuloDeMultimedia, ModuloDeContenido, ModuloDePedidos, ModuloDeSalud],
    };
  }
}

// La vista previa dibuja la web dentro del panel: por eso admite las letras de Google y el mapa
const politica = [
  "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", 'font-src https://fonts.gstatic.com data:',
  "img-src 'self' data: blob:", "connect-src 'self'", "frame-src 'self' https://www.google.com", "frame-ancestors 'self'", "base-uri 'none'", "form-action 'self'",
].join('; ');

export async function crearAplicacion(configuracion: Configuracion): Promise<NestFastifyApplication> {
  const adaptador = new FastifyAdapter({ bodyLimit: 512 * 1024, trustProxy: 'loopback', genReqId: () => randomUUID(), forceCloseConnections: 'idle' });
  const app = await NestFactory.create<NestFastifyApplication>(ModuloPrincipal.con(configuracion), adaptador, { logger: configuracion.ENTORNO === 'pruebas' ? ['error'] : ['error', 'warn', 'log'] });
  app.setGlobalPrefix('api/v1', { exclude: [{ path: 'recursos/:version/:archivo', method: RequestMethod.GET }, { path: 'salud/vivo', method: RequestMethod.GET }, { path: 'salud/listo', method: RequestMethod.GET }] });
  app.useGlobalFilters(new FiltroDeErrores());
  app.enableShutdownHooks();

  await app.register(cookie as never);
  await app.register(multipart as never, { limits: { fileSize: 15 * 1024 * 1024, files: 1, fields: 6, fieldSize: 2000 } } as never);

  const fastify = adaptador.getInstance();
  fastify.addHook('onRequest', (solicitud, respuesta, listo) => {
    void respuesta.headers({
      'content-security-policy': politica, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN',
      'x-robots-tag': 'noindex', 'permissions-policy': 'camera=(), microphone=(), geolocation=()', 'x-solicitud': String(solicitud.id),
      ...(solicitud.url.startsWith('/api/v1/admin') && { 'cache-control': 'no-store' }),
      ...(configuracion.ENTORNO === 'produccion' && { 'strict-transport-security': 'max-age=31536000' }),
    });
    listo();
  });

  const panel = resolve(raizProyecto, 'panel/dist');
  if (existsSync(panel)) {
    await app.register(estaticos as never, { root: panel, serve: false } as never);
    // Las rutas del panel las resuelve el navegador
    fastify.get('/*', (solicitud, respuesta) => {
      const ruta = solicitud.url.split('?')[0]!;
      if (/^\/(img|assets)\/[\w./-]+$|^\/vista-previa\.html$/.test(ruta)) return respuesta.sendFile(ruta, ruta.startsWith('/assets/') ? { maxAge: '1y', immutable: true } : { maxAge: 0 });
      if (/^\/(api|recursos|salud)\//.test(ruta) || /\.\w+$/.test(ruta)) return respuesta.status(404).send({ title: 'No existe', status: 404 });
      return respuesta.header('cache-control', 'no-cache').sendFile('index.html');
    });
  }
  return app;
}
