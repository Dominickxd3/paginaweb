import { Body, Controller, Get, HttpCode, Injectable, Module, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { BaseDeDatos, fecha, id } from '../../compartido/base-de-datos';
import { ErrorDeNegocio, noEncontrado, validar } from '../../compartido/errores';
import { Limitador } from '../../compartido/limitador';
import { Auditoria, esquemaDeLista, type Autor } from '../auditoria/auditoria';
import { Contenidos } from '../contenido/aplicacion/contenidos';
import { uuid } from '../identidad/presentacion/controladores';
import { ElAutor, Publico, Requiere } from '../identidad/presentacion/permisos';

const texto = z.string().trim().min(1).max(80);
const pedido = z.strictObject({
  codigo: z.string().regex(/^GP-[2-9A-HJ-NP-Z]{4}$/),
  origen: z.enum(['pedido', 'corte', 'asesor', 'provincia']),
  negocio: texto.optional(),
  ubicacion: z.enum(['Lima', 'provincia']).optional(),
  producto: texto.optional(),
  asesor: texto.optional(),
});
const DIA = `CONVERT(date, DATEADD(hour, -5, p.CreadoEn))`;

/** Pedidos iniciados: cuenta cuántas veces se abrió WhatsApp. No guarda nombres, teléfonos ni direcciones IP. */
@Injectable()
export class Pedidos {
  constructor(private readonly bd: BaseDeDatos, private readonly contenidos: Contenidos, private readonly auditoria: Auditoria) {}

  async registrar(p: z.infer<typeof pedido>) {
    const c = await this.contenidos.publico();
    const cortes = c.lineas.flatMap((l) => l.cortes.map((x) => `${x.nombre} (${l.nombre})`));
    // Solo entran valores que la web muestra de verdad
    const valido = (!p.negocio || c.pedido.negocios.some((n) => n.nombre === p.negocio))
      && (!p.producto || c.pedido.productos.some((x) => x.nombre === p.producto) || cortes.includes(p.producto));
    const asesorId = p.asesor ? await this.contenidos.idDeAsesor(p.asesor) : null;
    if (!valido || (p.asesor && !asesorId)) throw new ErrorDeNegocio(422, 'El pedido no es válido.');
    await this.bd.consultar(`INSERT INTO comercial.PedidoIniciado (Id, Codigo, Origen, Negocio, Ubicacion, Producto, AsesorId) VALUES (@0, @1, @2, @3, @4, @5, @6)`,
      [randomUUID(), p.codigo, p.origen, p.negocio ?? null, p.ubicacion ?? null, p.producto ?? null, asesorId]);
  }

  async listar(f: { pagina: number; tamano: number; buscar: string }) {
    const donde = `FROM comercial.PedidoIniciado p LEFT JOIN contenido.Elemento e ON e.Id = p.AsesorId WHERE @0 = '' OR p.Codigo LIKE '%' + @0 + '%' OR p.Producto LIKE '%' + @0 + '%'`;
    const [filas, [cuenta]] = await Promise.all([
      this.bd.consultar(`SELECT ${id('p.Id', 'id')}, RTRIM(p.Codigo) AS codigo, p.Origen AS origen, p.Negocio AS negocio, p.Ubicacion AS ubicacion, p.Producto AS producto, p.Estado AS estado, ${fecha('p.CreadoEn', 'creadoEn')},
        (SELECT TOP 1 JSON_VALUE(v.Datos, '$.nombre') FROM contenido.Version v WHERE v.ElementoId = e.Id ORDER BY v.Numero DESC) AS asesor
        ${donde} ORDER BY p.CreadoEn DESC, p.Id OFFSET @1 ROWS FETCH NEXT @2 ROWS ONLY`, [f.buscar, (f.pagina - 1) * f.tamano, f.tamano]),
      this.bd.consultar<{ total: number }>(`SELECT COUNT(*) AS total ${donde}`, [f.buscar]),
    ]);
    return { filas, total: cuenta!.total };
  }

  async resumen(dias: number) {
    const desde = `p.CreadoEn >= DATEADD(hour, 5, CONVERT(datetime2, DATEADD(day, 1 - @0, CONVERT(date, DATEADD(hour, -5, SYSUTCDATETIME())))))`;
    const grupo = (columna: string) => this.bd.consultar(`SELECT TOP 10 ${columna} AS nombre, COUNT(*) AS cantidad FROM comercial.PedidoIniciado p WHERE ${desde} AND ${columna} IS NOT NULL GROUP BY ${columna} ORDER BY COUNT(*) DESC, ${columna}`, [dias]);
    const [porDia, origen, producto, negocio, estado] = await Promise.all([
      this.bd.consultar(`SELECT CONVERT(varchar(10), ${DIA}, 126) AS dia, COUNT(*) AS cantidad FROM comercial.PedidoIniciado p WHERE ${desde} GROUP BY ${DIA} ORDER BY ${DIA}`, [dias]),
      grupo('p.Origen'), grupo('p.Producto'), grupo('p.Negocio'), grupo('p.Estado'),
    ]);
    return { porDia, origen, producto, negocio, estado };
  }

  async marcar(pedidoId: string, estado: string, autor: Autor) {
    const [fila] = await this.bd.consultar<{ codigo: string }>(`UPDATE comercial.PedidoIniciado SET Estado = @1 OUTPUT RTRIM(INSERTED.Codigo) AS codigo WHERE Id = @0`, [pedidoId, estado]);
    if (!fila) throw noEncontrado('Ese pedido');
    await this.auditoria.anotar(autor, { accion: 'pedido.marcar', entidad: 'pedido', entidadId: pedidoId, resumen: `Marcó el pedido ${fila.codigo} como ${estado.replace('_', ' ')}` });
  }
}

@Controller()
export class ControladorDePedidos {
  private readonly limite = new Limitador(40, 60_000);
  constructor(private readonly pedidos: Pedidos) {}

  @Post('publico/pedidos') @Publico() @HttpCode(204)
  async registrar(@Body() cuerpo: unknown, @Req() solicitud: FastifyRequest) {
    this.limite.contar(solicitud.ip);
    await this.pedidos.registrar(validar(pedido, cuerpo));
  }
  @Get('admin/pedidos') @Requiere('pedidos.ver')
  listar(@Query() consulta: unknown) { return this.pedidos.listar(validar(esquemaDeLista, consulta)); }
  @Get('admin/pedidos/resumen') @Requiere('pedidos.ver')
  resumen(@Query('dias') dias: unknown) { return this.pedidos.resumen(validar(z.coerce.number().int().min(1).max(365).default(30), dias)); }
  @Patch('admin/pedidos/:id') @Requiere('pedidos.confirmar') @HttpCode(204)
  async marcar(@Param('id') pedidoId: string, @Body() cuerpo: unknown, @ElAutor() autor: Autor) {
    await this.pedidos.marcar(validar(uuid, pedidoId), validar(z.object({ estado: z.enum(['iniciado', 'vendido', 'no_vendido']) }), cuerpo).estado, autor);
  }
}

@Module({ providers: [Pedidos], controllers: [ControladorDePedidos] })
export class ModuloDePedidos {}
