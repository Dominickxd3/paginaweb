import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { toDataURL } from 'qrcode';
import { BaseDeDatos } from '../../../compartido/base-de-datos';
import { ErrorDeNegocio } from '../../../compartido/errores';
import { Auditoria, type Autor } from '../../auditoria/auditoria';
import { textoAlAzar } from '../dominio/claves';
import { nuevoSecreto, verificarCodigo } from '../dominio/totp';
import { Cifrado, compararClave, protegerClave, resumir } from '../infraestructura/cifrado';
import { RepositorioDeUsuarios, type SesionActiva, type Usuario } from '../infraestructura/repositorio-de-usuarios';

const datosIncorrectos = () => new ErrorDeNegocio(401, 'El correo o la clave no coinciden, o la cuenta está bloqueada por 15 minutos.');
const normalizar = (codigo: string) => codigo.toUpperCase().replace(/[^A-Z0-9]/g, '');

@Injectable()
export class Acceso {
  // Se compara aunque el correo no exista, para que la demora no lo revele
  private readonly relleno = protegerClave(randomBytes(16).toString('hex'));

  constructor(
    private readonly usuarios: RepositorioDeUsuarios,
    private readonly cifrado: Cifrado,
    private readonly auditoria: Auditoria,
    private readonly bd: BaseDeDatos,
  ) {}

  /** Primer paso: correo y clave. Devuelve un token que solo sirve para el doble factor. */
  async entrar(correo: string, clave: string, solicitud: string) {
    const usuario = await this.usuarios.porCorreo(correo);
    const coincide = await compararClave(usuario?.hashClave ?? (await this.relleno), clave);
    if (!usuario?.activo || usuario.bloqueado || !coincide) {
      if (usuario?.activo && !usuario.bloqueado) {
        await this.usuarios.anotarFallo(usuario.id);
        await this.auditoria.anotar({ usuarioId: usuario.id, solicitud }, { accion: 'acceso.fallido', entidad: 'usuario', entidadId: usuario.id, resumen: `Clave incorrecta para ${usuario.nombre}` });
      }
      throw datosIncorrectos();
    }
    const token = await this.abrir(usuario.id, false);
    return { token, configurar: usuario.totpActivo ? null : await this.prepararDobleFactor(usuario) };
  }

  private async prepararDobleFactor(usuario: Usuario) {
    const secreto = usuario.secretoTotp ? this.cifrado.descifrar(usuario.secretoTotp) : nuevoSecreto();
    if (!usuario.secretoTotp) await this.usuarios.guardarSecreto(usuario.id, this.cifrado.cifrar(secreto));
    const uri = `otpauth://totp/${encodeURIComponent(`Grupo Pecuario:${usuario.correo}`)}?secret=${secreto}&issuer=${encodeURIComponent('Grupo Pecuario')}`;
    return { secreto, qr: await toDataURL(uri, { margin: 1, width: 240 }) };
  }

  /** Segundo paso: código de la aplicación o de recuperación. El token cambia al completarse. */
  async confirmar(sesion: SesionActiva, codigo: string, autor: Autor) {
    const { usuario } = sesion;
    if (usuario.bloqueado || !usuario.secretoTotp) throw datosIncorrectos();
    const paso = verificarCodigo(this.cifrado.descifrar(usuario.secretoTotp), codigo.replace(/\s/g, ''), usuario.ultimoPasoTotp);
    const valido = paso !== null
      ? await this.usuarios.gastarPaso(usuario.id, paso)
      : usuario.totpActivo && (await this.usuarios.gastarRecuperacion(usuario.id, resumir(normalizar(codigo))));
    if (!valido) {
      await this.usuarios.anotarFallo(usuario.id);
      throw new ErrorDeNegocio(401, 'El código no es correcto o ya se usó. Espera el siguiente.');
    }
    let codigos: string[] | null = null;
    if (!usuario.totpActivo) {
      codigos = Array.from({ length: 8 }, () => `${textoAlAzar(5)}-${textoAlAzar(5)}`.toUpperCase());
      await this.bd.transaccion((t) => this.usuarios.activarDobleFactor(usuario.id, codigos!.map((c) => resumir(normalizar(c))), t));
    }
    await this.usuarios.cerrarSesion(sesion.id);
    await this.usuarios.anotarAcceso(usuario.id);
    await this.auditoria.anotar(autor, { accion: 'acceso.correcto', entidad: 'usuario', entidadId: usuario.id, resumen: `${usuario.nombre} entró al panel` });
    return { token: await this.abrir(usuario.id, true), codigos };
  }

  private async abrir(usuarioId: string, confirmada: boolean) {
    const token = randomBytes(32).toString('base64url');
    await this.usuarios.abrirSesion(usuarioId, resumir(token), confirmada);
    return token;
  }
}
