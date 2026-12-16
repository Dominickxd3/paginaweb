import { Injectable } from '@nestjs/common';
import { BaseDeDatos, bloquear } from '../../../compartido/base-de-datos';
import type { Rol } from '../../../compartido/contratos';
import { ErrorDeNegocio, noEncontrado } from '../../../compartido/errores';
import { Auditoria, type Autor } from '../../auditoria/auditoria';
import { claveTemporal } from '../dominio/claves';
import { compararClave, protegerClave } from '../infraestructura/cifrado';
import { RepositorioDeUsuarios, type SesionActiva } from '../infraestructura/repositorio-de-usuarios';

@Injectable()
export class Usuarios {
  constructor(private readonly repositorio: RepositorioDeUsuarios, private readonly auditoria: Auditoria, private readonly bd: BaseDeDatos) {}

  listar() { return this.repositorio.listar(); }

  /** La clave temporal se muestra una sola vez; la persona debe cambiarla al entrar. */
  async crear(datos: { correo: string; nombre: string; rol: Rol }, autor: Autor) {
    if (await this.repositorio.porCorreo(datos.correo)) throw new ErrorDeNegocio(409, 'Ya hay un usuario con ese correo.', [{ ruta: 'correo', mensaje: 'Ya está en uso' }]);
    const clave = claveTemporal();
    const hashClave = await protegerClave(clave);
    const id = await this.bd.transaccion(async (t) => {
      const nuevo = await this.repositorio.crear({ ...datos, hashClave }, t);
      await this.auditoria.anotar(autor, { accion: 'usuario.crear', entidad: 'usuario', entidadId: nuevo, resumen: `Creó al usuario ${datos.nombre}`, despues: { rol: datos.rol } }, t);
      return nuevo;
    });
    return { id, claveTemporal: clave };
  }

  async cambiar(id: string, datos: { nombre: string; rol: Rol; activo: boolean }, autor: Autor) {
    await this.bd.transaccion(async (t) => {
      await bloquear(t, 'usuarios');
      const previo = await this.repositorio.porId(id, t);
      if (!previo) throw noEncontrado('Ese usuario');
      await this.repositorio.cambiar(id, datos, t);
      if ((await this.repositorio.administradoresActivos(t)) === 0) throw new ErrorDeNegocio(409, 'Debe quedar al menos un administrador activo.');
      // Cambiar el rol o desactivar a alguien lo saca del panel en ese momento
      if (previo.rol !== datos.rol || !datos.activo) await this.repositorio.cerrarTodas(id, t);
      await this.auditoria.anotar(autor, { accion: 'usuario.cambiar', entidad: 'usuario', entidadId: id, resumen: `Cambió al usuario ${datos.nombre}`, antes: { nombre: previo.nombre, rol: previo.rol, activo: previo.activo }, despues: datos }, t);
    });
  }

  async restablecer(id: string, autor: Autor) {
    const clave = claveTemporal();
    const hashClave = await protegerClave(clave);
    await this.bd.transaccion(async (t) => {
      const usuario = await this.repositorio.porId(id, t);
      if (!usuario) throw noEncontrado('Ese usuario');
      await this.repositorio.cambiarClave(id, hashClave, true, t);
      await this.repositorio.quitarDobleFactor(id, t);
      await this.repositorio.cerrarTodas(id, t);
      await this.auditoria.anotar(autor, { accion: 'usuario.restablecer', entidad: 'usuario', entidadId: id, resumen: `Restableció el acceso de ${usuario.nombre}` }, t);
    });
    return { claveTemporal: clave };
  }

  async cambiarClavePropia(sesion: SesionActiva, actual: string, nueva: string, autor: Autor) {
    const { usuario } = sesion;
    if (!(await compararClave(usuario.hashClave, actual))) throw new ErrorDeNegocio(422, 'La clave actual no es correcta.', [{ ruta: 'actual', mensaje: 'No es correcta' }]);
    if (actual === nueva) throw new ErrorDeNegocio(422, 'Elige una clave distinta de la actual.', [{ ruta: 'nueva', mensaje: 'Debe ser distinta' }]);
    const hashClave = await protegerClave(nueva);
    await this.bd.transaccion(async (t) => {
      await this.repositorio.cambiarClave(usuario.id, hashClave, false, t);
      await this.repositorio.cerrarTodas(usuario.id, t, sesion.id);
      await this.auditoria.anotar(autor, { accion: 'usuario.clave', entidad: 'usuario', entidadId: usuario.id, resumen: `${usuario.nombre} cambió su clave` }, t);
    });
  }
}
