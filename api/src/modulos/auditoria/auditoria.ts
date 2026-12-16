import { Controller, Get, Global, Injectable, Module, Query } from '@nestjs/common';
import { z } from 'zod';
import { BaseDeDatos, fecha, type Consultas } from '../../compartido/base-de-datos';
import { validar } from '../../compartido/errores';
import { Requiere } from '../identidad/presentacion/permisos';

/** Quién hace la operación y en qué solicitud */
export interface Autor { usuarioId: string | null; solicitud?: string }
export interface Suceso { accion: string; entidad: string; entidadId: string; resumen: string; antes?: unknown; despues?: unknown }

@Injectable()
export class Auditoria {
  constructor(private readonly bd: BaseDeDatos) {}

  /** Con `t`, el registro se guarda solo si la operación termina bien */
  async anotar(autor: Autor, s: Suceso, t: Consultas = this.bd) {
    const json = (v: unknown) => (v === undefined ? null : JSON.stringify(v));
    await t.consultar(
      `INSERT INTO auditoria.Registro (UsuarioId, Accion, Entidad, EntidadId, Resumen, Antes, Despues, IdSolicitud) VALUES (@0, @1, @2, @3, @4, @5, @6, @7)`,
      [autor.usuarioId, s.accion, s.entidad, s.entidadId, s.resumen.slice(0, 300), json(s.antes), json(s.despues), autor.solicitud ?? null],
    );
  }

  async listar(pagina: number, tamano: number, buscar: string) {
    const filtro = `FROM auditoria.Registro r LEFT JOIN seguridad.Usuario u ON u.Id = r.UsuarioId WHERE @0 = '' OR r.Resumen LIKE '%' + @0 + '%' OR u.Nombre LIKE '%' + @0 + '%'`;
    const [filas, [cuenta]] = await Promise.all([
      this.bd.consultar(`SELECT CONVERT(varchar(20), r.Id) AS id, ${fecha('r.Momento', 'momento')}, u.Nombre AS usuario, r.Accion AS accion, r.Resumen AS resumen, r.Antes AS antes, r.Despues AS despues ${filtro} ORDER BY r.Id DESC OFFSET @1 ROWS FETCH NEXT @2 ROWS ONLY`, [buscar, (pagina - 1) * tamano, tamano]),
      this.bd.consultar<{ total: number }>(`SELECT COUNT(*) AS total ${filtro}`, [buscar]),
    ]);
    return { filas, total: cuenta!.total };
  }
}

export const esquemaDeLista = z.object({
  pagina: z.coerce.number().int().min(1).max(100_000).default(1),
  tamano: z.coerce.number().int().min(1).max(100).default(20),
  buscar: z.string().trim().max(80).default(''),
});

@Controller('admin/auditoria')
export class ControladorDeAuditoria {
  constructor(private readonly auditoria: Auditoria) {}

  @Get()
  @Requiere('auditoria.ver')
  listar(@Query() consulta: unknown) {
    const { pagina, tamano, buscar } = validar(esquemaDeLista, consulta);
    return this.auditoria.listar(pagina, tamano, buscar);
  }
}

@Global()
@Module({ providers: [Auditoria], controllers: [ControladorDeAuditoria], exports: [Auditoria] })
export class ModuloDeAuditoria {}
