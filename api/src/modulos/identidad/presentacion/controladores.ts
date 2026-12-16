import { Body, Controller, Get, HttpCode, Inject, Param, Patch, Post, Req, Res } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { z } from 'zod';
import { CONFIGURACION, type Configuracion } from '../../../compartido/configuracion';
import { nombresDeRol, roles } from '../../../compartido/contratos';
import { validar } from '../../../compartido/errores';
import { Limitador } from '../../../compartido/limitador';
import type { Autor } from '../../auditoria/auditoria';
import { Acceso } from '../aplicacion/acceso';
import { Usuarios } from '../aplicacion/usuarios';
import { esquemaDeClave } from '../dominio/claves';
import { Cifrado } from '../infraestructura/cifrado';
import { RepositorioDeUsuarios, type SesionActiva } from '../infraestructura/repositorio-de-usuarios';
import { nombreDeCookie } from './guardia';
import { ConSesion, ElAutor, PrimerPaso, Publico, Requiere, Sesion, type Solicitud } from './permisos';

const correo = z.string().trim().toLowerCase().pipe(z.email('Escribe un correo válido').max(120));
const nombre = z.string().trim().min(2, 'Escribe el nombre').max(80);
const rol = z.enum(nombresDeRol);
export const uuid = z.uuid();

@Controller('admin')
export class ControladorDeAcceso {
  private readonly limite = new Limitador(30, 15 * 60_000);
  constructor(
    private readonly acceso: Acceso,
    private readonly usuarios: Usuarios,
    private readonly repositorio: RepositorioDeUsuarios,
    private readonly cifrado: Cifrado,
    @Inject(CONFIGURACION) private readonly configuracion: Configuracion,
  ) {}

  private ponerCookie(respuesta: FastifyReply, token: string) {
    void respuesta.setCookie(nombreDeCookie(this.configuracion), token, { httpOnly: true, secure: this.configuracion.ENTORNO === 'produccion', sameSite: 'strict', path: '/', maxAge: 12 * 3600 });
  }

  @Post('acceso') @Publico() @HttpCode(200)
  async entrar(@Body() cuerpo: unknown, @Req() solicitud: Solicitud, @Res({ passthrough: true }) respuesta: FastifyReply) {
    this.limite.contar(solicitud.ip);
    const datos = validar(z.object({ correo, clave: z.string().min(1, 'Escribe tu clave').max(128) }), cuerpo);
    const { token, configurar } = await this.acceso.entrar(datos.correo, datos.clave, String(solicitud.id));
    this.ponerCookie(respuesta, token);
    return { configurar };
  }

  @Post('acceso/doble-factor') @PrimerPaso() @HttpCode(200)
  async confirmar(@Body() cuerpo: unknown, @Sesion() sesion: SesionActiva, @ElAutor() autor: Autor, @Req() solicitud: Solicitud, @Res({ passthrough: true }) respuesta: FastifyReply) {
    this.limite.contar(solicitud.ip);
    const { codigo } = validar(z.object({ codigo: z.string().trim().min(6, 'Escribe el código').max(20) }), cuerpo);
    const { token, codigos } = await this.acceso.confirmar(sesion, codigo, autor);
    this.ponerCookie(respuesta, token);
    return { codigos };
  }

  @Post('acceso/salir') @PrimerPaso() @HttpCode(204)
  async salir(@Sesion() sesion: SesionActiva, @Res({ passthrough: true }) respuesta: FastifyReply) {
    await this.repositorio.cerrarSesion(sesion.id);
    void respuesta.clearCookie(nombreDeCookie(this.configuracion), { path: '/' });
  }

  @Get('sesion') @ConSesion()
  sesion(@Sesion() { usuario }: SesionActiva, @Req() solicitud: Solicitud) {
    return {
      usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol, debeCambiarClave: usuario.debeCambiarClave },
      permisos: roles[usuario.rol].permisos,
      csrf: this.cifrado.csrf(solicitud.token!),
      entorno: this.configuracion.ENTORNO,
    };
  }

  @Post('cuenta/clave') @ConSesion() @HttpCode(204)
  async clave(@Body() cuerpo: unknown, @Sesion() sesion: SesionActiva, @ElAutor() autor: Autor, @Req() solicitud: Solicitud) {
    this.limite.contar(solicitud.ip);
    const { actual, nueva } = validar(z.object({ actual: z.string().min(1, 'Escribe tu clave actual').max(128), nueva: esquemaDeClave }), cuerpo);
    await this.usuarios.cambiarClavePropia(sesion, actual, nueva, autor);
  }
}

@Controller('admin/usuarios')
@Requiere('usuarios.administrar')
export class ControladorDeUsuarios {
  constructor(private readonly usuarios: Usuarios) {}

  @Get() listar() { return this.usuarios.listar(); }
  @Post() crear(@Body() cuerpo: unknown, @ElAutor() autor: Autor) { return this.usuarios.crear(validar(z.object({ correo, nombre, rol }), cuerpo), autor); }
  @Patch(':id') @HttpCode(204)
  async cambiar(@Param('id') id: string, @Body() cuerpo: unknown, @ElAutor() autor: Autor) {
    await this.usuarios.cambiar(validar(uuid, id), validar(z.object({ nombre, rol, activo: z.boolean() }), cuerpo), autor);
  }
  @Post(':id/restablecer') @HttpCode(200)
  restablecer(@Param('id') id: string, @ElAutor() autor: Autor) { return this.usuarios.restablecer(validar(uuid, id), autor); }
}
