import { Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { timingSafeEqual } from 'node:crypto';
import { CONFIGURACION, type Configuracion } from '../../../compartido/configuracion';
import { puede } from '../../../compartido/contratos';
import { ErrorDeNegocio } from '../../../compartido/errores';
import { Cifrado, resumir } from '../infraestructura/cifrado';
import { RepositorioDeUsuarios } from '../infraestructura/repositorio-de-usuarios';
import { REGLA, type Regla, type Solicitud } from './permisos';

export const nombreDeCookie = (c: Configuracion) => (c.ENTORNO === 'produccion' ? '__Host-sesion' : 'sesion');
const iguales = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Protege toda la API: una ruta sin regla declarada queda cerrada. */
@Injectable()
export class Guardia implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly usuarios: RepositorioDeUsuarios,
    private readonly cifrado: Cifrado,
    @Inject(CONFIGURACION) private readonly configuracion: Configuracion,
  ) {}

  async canActivate(contexto: ExecutionContext) {
    const solicitud = contexto.switchToHttp().getRequest<Solicitud>();
    const regla = this.reflector.getAllAndOverride<Regla | undefined>(REGLA, [contexto.getHandler(), contexto.getClass()]);
    if (!regla) throw new ErrorDeNegocio(403, 'Esta ruta no está habilitada.');
    const escribe = !['GET', 'HEAD'].includes(solicitud.method);
    const delPanel = solicitud.url.startsWith('/api/v1/admin/');
    if (delPanel && escribe && solicitud.headers.origin !== this.configuracion.ORIGEN_PANEL) throw new ErrorDeNegocio(403, 'La solicitud no viene del panel.');
    if (regla.tipo === 'publico') return true;

    const token = solicitud.cookies[nombreDeCookie(this.configuracion)];
    const sesion = token ? await this.usuarios.sesion(resumir(token)) : undefined;
    if (!sesion || !token) throw new ErrorDeNegocio(401, 'Tu sesión terminó. Entra de nuevo.');
    solicitud.sesion = sesion;
    solicitud.token = token;
    if (regla.tipo === 'primer-paso') return true;
    if (!sesion.confirmada) throw new ErrorDeNegocio(401, 'Falta confirmar el código de tu teléfono.');
    if (escribe && !iguales(String(solicitud.headers['x-csrf'] ?? ''), this.cifrado.csrf(token))) throw new ErrorDeNegocio(403, 'La página del panel venció. Vuelve a cargarla.');
    if (regla.tipo === 'permiso') {
      if (sesion.usuario.debeCambiarClave) throw new ErrorDeNegocio(403, 'Primero cambia tu clave temporal.');
      if (!puede(sesion.usuario.rol, regla.permiso)) throw new ErrorDeNegocio(403, 'Tu rol no permite hacer esto.');
    }
    return true;
  }
}
