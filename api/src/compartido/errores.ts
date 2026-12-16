import { Catch, HttpException, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { z } from 'zod';
import type { Problema } from './contratos';

/** Error previsto, con un mensaje que puede leer quien usa el panel */
export class ErrorDeNegocio extends Error {
  constructor(readonly estado: number, mensaje: string, readonly problemas: Problema[] = []) { super(mensaje); }
}
export const noEncontrado = (que: string) => new ErrorDeNegocio(404, `${que} no existe o fue retirado.`);

export function validar<T extends z.ZodType>(esquema: T, datos: unknown): z.infer<T> {
  const r = esquema.safeParse(datos);
  if (r.success) return r.data;
  throw new ErrorDeNegocio(422, 'Revisa los datos marcados.', r.error.issues.map((i) => ({ ruta: i.path.join('.'), mensaje: i.message })));
}

/** Formato RFC 9457 */
@Catch()
export class FiltroDeErrores implements ExceptionFilter {
  private readonly registro = new Logger('Errores');

  catch(error: unknown, contexto: ArgumentsHost) {
    const solicitud = contexto.switchToHttp().getRequest<FastifyRequest>();
    const respuesta = contexto.switchToHttp().getResponse<FastifyReply>();
    let estado = 500;
    let detalle = 'Ocurrió un error en el servidor. Intenta de nuevo.';
    let problemas: Problema[] = [];
    const codigo = (error as { statusCode?: number })?.statusCode;
    if (error instanceof ErrorDeNegocio) { estado = error.estado; detalle = error.message; problemas = error.problemas; }
    else if (error instanceof HttpException) { estado = error.getStatus(); detalle = estado === 404 ? 'Esta dirección no existe.' : 'La solicitud no es válida.'; }
    else if (codigo && codigo >= 400 && codigo < 500) { estado = codigo; detalle = codigo === 413 ? 'El archivo supera el tamaño permitido.' : 'La solicitud no es válida.'; }
    if (estado >= 500) this.registro.error(`${solicitud.id} ${solicitud.method} ${solicitud.url.split('?')[0]}: ${error instanceof Error ? error.stack : String(error)}`);
    void respuesta.status(estado).header('content-type', 'application/problem+json; charset=utf-8')
      .send({ type: 'about:blank', title: detalle, status: estado, instance: solicitud.id, problemas });
  }
}
