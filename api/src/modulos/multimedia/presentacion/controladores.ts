import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Patch, Post, Query, Req, Res } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { z } from 'zod';
import { CONFIGURACION, type Configuracion } from '../../../compartido/configuracion';
import { nombresDeProcedencia } from '../../../compartido/contratos';
import { ErrorDeNegocio, noEncontrado, validar } from '../../../compartido/errores';
import { esquemaDeLista, type Autor } from '../../auditoria/auditoria';
import { Contenidos } from '../../contenido/aplicacion/contenidos';
import { resumir } from '../../identidad/infraestructura/cifrado';
import { RepositorioDeUsuarios } from '../../identidad/infraestructura/repositorio-de-usuarios';
import { uuid } from '../../identidad/presentacion/controladores';
import { nombreDeCookie } from '../../identidad/presentacion/guardia';
import { ElAutor, Publico, Requiere, type Solicitud } from '../../identidad/presentacion/permisos';
import { Biblioteca } from '../aplicacion/biblioteca';
import { Almacen } from '../dominio/almacen';
import { RepositorioDeRecursos } from '../infraestructura/repositorio-de-recursos';

const ficha = z.object({
  nombre: z.string().trim().min(1, 'Escribe un nombre').max(120),
  textoAlternativo: z.string().trim().max(250),
  procedencia: z.enum(nombresDeProcedencia, 'Elige de dónde viene'),
  licencia: z.string().trim().max(300).default(''),
});

async function leerArchivo(solicitud: Solicitud) {
  if (!solicitud.isMultipart()) throw new ErrorDeNegocio(415, 'Envía la imagen como archivo.');
  const campos: Record<string, string> = {};
  let datos: Buffer | null = null;
  for await (const parte of solicitud.parts()) {
    if (parte.type === 'file') datos = await parte.toBuffer();
    else campos[parte.fieldname] = String(parte.value);
  }
  if (!datos?.length) throw new ErrorDeNegocio(422, 'Elige una imagen.', [{ ruta: 'archivo', mensaje: 'Elige una imagen' }]);
  return { campos, datos };
}

@Controller('admin/recursos')
export class ControladorDeRecursos {
  constructor(private readonly biblioteca: Biblioteca, private readonly recursos: RepositorioDeRecursos, private readonly contenidos: Contenidos) {}

  @Get() @Requiere('contenido.ver')
  listar(@Query() consulta: unknown) {
    return this.recursos.listar(validar(esquemaDeLista.extend({ filtro: z.enum(['todas', 'por-revisar', 'papelera']).default('todas') }), consulta));
  }
  @Post() @Requiere('contenido.editar')
  async subir(@Req() solicitud: Solicitud, @ElAutor() autor: Autor) {
    const { campos, datos } = await leerArchivo(solicitud);
    return this.biblioteca.subir(validar(ficha, campos), datos, autor);
  }
  @Post(':id/versiones') @Requiere('contenido.editar')
  async reemplazar(@Param('id') id: string, @Req() solicitud: Solicitud, @ElAutor() autor: Autor) {
    validar(uuid, id);
    const { datos } = await leerArchivo(solicitud);
    await this.biblioteca.reemplazar(id, datos, autor);
    return this.contenidos.usarVersionNueva(id, autor);
  }
  @Patch(':id') @Requiere('contenido.editar') @HttpCode(204)
  async cambiar(@Param('id') id: string, @Body() cuerpo: unknown, @ElAutor() autor: Autor) { await this.biblioteca.cambiarFicha(validar(uuid, id), validar(ficha, cuerpo), autor); }
  @Post(':id/aprobar') @Requiere('multimedia.revisar') @HttpCode(204)
  async aprobar(@Param('id') id: string, @ElAutor() autor: Autor) { await this.biblioteca.aprobar(validar(uuid, id), autor); }
  @Delete(':id') @Requiere('contenido.editar') @HttpCode(204)
  async retirar(@Param('id') id: string, @ElAutor() autor: Autor) { await this.biblioteca.retirar(validar(uuid, id), autor); }
  @Post(':id/recuperar') @Requiere('contenido.editar') @HttpCode(204)
  async recuperar(@Param('id') id: string, @ElAutor() autor: Autor) { await this.biblioteca.recuperar(validar(uuid, id), autor); }
}

/** Entrega las imágenes publicadas a cualquiera, y las de borradores solo a quien entró al panel. */
@Controller({ path: '/' })
@Publico()
export class ControladorDeArchivos {
  constructor(
    private readonly almacen: Almacen,
    private readonly contenidos: Contenidos,
    private readonly usuarios: RepositorioDeUsuarios,
    @Inject(CONFIGURACION) private readonly configuracion: Configuracion,
  ) {}

  @Get('recursos/:version/:archivo')
  async entregar(@Param('version') version: string, @Param('archivo') archivo: string, @Req() solicitud: Solicitud, @Res() respuesta: FastifyReply) {
    if (!uuid.safeParse(version).success || !/^\d{1,4}\.webp$/.test(archivo)) throw noEncontrado('Esa imagen');
    const publica = await this.contenidos.esImagenPublica(version);
    if (!publica) {
      const token = solicitud.cookies[nombreDeCookie(this.configuracion)];
      if (!token || !(await this.usuarios.sesion(resumir(token)))?.confirmada) throw noEncontrado('Esa imagen');
    }
    const datos = await this.almacen.leer(`${version}/${archivo}`);
    if (!datos) throw noEncontrado('Esa imagen');
    // Cada versión tiene su propia dirección, así que nunca cambia
    return respuesta.header('content-type', 'image/webp').header('cache-control', publica ? 'public, max-age=31536000, immutable' : 'private, no-store').send(datos);
  }
}
