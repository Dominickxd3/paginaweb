import { Body, Controller, Delete, Get, Header, Headers, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { esTipo, type Tipo } from '../../../compartido/contratos';
import { noEncontrado, validar } from '../../../compartido/errores';
import type { Autor } from '../../auditoria/auditoria';
import { uuid } from '../../identidad/presentacion/controladores';
import { ElAutor, Publico, Requiere } from '../../identidad/presentacion/permisos';
import { Contenidos } from '../aplicacion/contenidos';

const marca = z.string('Falta la versión que estás editando').regex(/^0x[0-9A-F]{16}$/i, 'Versión no válida');
const numero = z.coerce.number().int().min(1);
function tipoDe(valor: unknown): Tipo {
  if (typeof valor !== 'string' || !esTipo(valor)) throw noEncontrado('Ese tipo de contenido');
  return valor;
}

@Controller('publico')
@Publico()
export class ControladorPublico {
  constructor(private readonly contenidos: Contenidos) {}

  @Get('pagina') @Header('cache-control', 'public, max-age=60, stale-if-error=86400')
  pagina() { return this.contenidos.publico(); }
}

@Controller('admin')
export class ControladorDeContenido {
  constructor(private readonly contenidos: Contenidos) {}

  @Get('inicio') @Requiere('contenido.ver')
  inicio() { return this.contenidos.resumenDeInicio(); }
  @Get('vista-previa') @Requiere('contenido.ver')
  vistaPrevia() { return this.contenidos.vistaPrevia(); }

  @Get('contenidos') @Requiere('contenido.ver')
  listar(@Query('tipo') tipo: string) { return this.contenidos.listar(tipoDe(tipo)); }
  @Post('contenidos') @Requiere('contenido.editar')
  crear(@Body() cuerpo: unknown, @ElAutor() autor: Autor) {
    const { tipo, datos } = validar(z.object({ tipo: z.string(), datos: z.unknown() }), cuerpo);
    return this.contenidos.crear(tipoDe(tipo), datos, autor);
  }
  @Get('contenidos/:id') @Requiere('contenido.ver')
  obtener(@Param('id') id: string) { return this.contenidos.obtener(validar(uuid, id)); }
  @Patch('contenidos/:id') @Requiere('contenido.editar')
  guardar(@Param('id') id: string, @Headers('if-match') version: string, @Body() cuerpo: unknown, @ElAutor() autor: Autor) {
    return this.contenidos.guardar(validar(uuid, id), cuerpo, validar(marca, version), autor);
  }
  @Delete('contenidos/:id/borrador') @Requiere('contenido.editar') @HttpCode(204)
  async descartar(@Param('id') id: string, @ElAutor() autor: Autor) { await this.contenidos.moverBorrador(validar(uuid, id), 'descartar', autor); }
  @Post('contenidos/:id/revision') @Requiere('contenido.editar') @HttpCode(204)
  async revision(@Param('id') id: string, @ElAutor() autor: Autor) { await this.contenidos.moverBorrador(validar(uuid, id), 'revision', autor); }
  @Post('contenidos/:id/devolver') @Requiere('contenido.publicar') @HttpCode(204)
  async devolver(@Param('id') id: string, @ElAutor() autor: Autor) { await this.contenidos.moverBorrador(validar(uuid, id), 'devolver', autor); }
  @Get('contenidos/:id/versiones') @Requiere('contenido.ver')
  versiones(@Param('id') id: string) { return this.contenidos.versiones(validar(uuid, id)); }
  @Post('contenidos/:id/versiones/:numero/restaurar') @Requiere('contenido.publicar') @HttpCode(204)
  async restaurar(@Param('id') id: string, @Param('numero') n: string, @ElAutor() autor: Autor) { await this.contenidos.restaurar(validar(uuid, id), validar(numero, n), autor); }
  @Post('contenidos/:id/retirar') @Requiere('contenido.publicar') @HttpCode(204)
  async retirar(@Param('id') id: string, @ElAutor() autor: Autor) { await this.contenidos.retirar(validar(uuid, id), autor); }

  @Post('publicaciones') @Requiere('contenido.publicar') @HttpCode(204)
  async publicar(@Body() cuerpo: unknown, @ElAutor() autor: Autor) {
    const { elementos, nota } = validar(z.object({ elementos: z.array(z.object({ id: uuid, marca })).min(1, 'Elige al menos un borrador').max(100), nota: z.string().trim().max(200).default('') }), cuerpo);
    await this.contenidos.publicar(elementos, nota, autor);
  }
}
