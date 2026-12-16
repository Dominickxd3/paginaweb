import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import type { Permiso } from '../../../compartido/contratos';
import type { Autor } from '../../auditoria/auditoria';
import type { SesionActiva } from '../infraestructura/repositorio-de-usuarios';

export const REGLA = 'regla-de-acceso';
/** publico: cualquiera · primer-paso: falta el doble factor · sesion: cualquier usuario del panel */
export type Regla = { tipo: 'publico' | 'primer-paso' | 'sesion' } | { tipo: 'permiso'; permiso: Permiso };
export const Publico = () => SetMetadata(REGLA, { tipo: 'publico' } satisfies Regla);
export const PrimerPaso = () => SetMetadata(REGLA, { tipo: 'primer-paso' } satisfies Regla);
export const ConSesion = () => SetMetadata(REGLA, { tipo: 'sesion' } satisfies Regla);
export const Requiere = (permiso: Permiso) => SetMetadata(REGLA, { tipo: 'permiso', permiso } satisfies Regla);

export type Solicitud = FastifyRequest & { sesion?: SesionActiva; token?: string };
const solicitud = (c: ExecutionContext) => c.switchToHttp().getRequest<Solicitud>();
export const Sesion = createParamDecorator((_: unknown, c: ExecutionContext) => solicitud(c).sesion);
export const ElAutor = createParamDecorator((_: unknown, c: ExecutionContext): Autor => ({ usuarioId: solicitud(c).sesion?.usuario.id ?? null, solicitud: String(solicitud(c).id) }));
