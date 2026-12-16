import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { BaseDeDatos, fecha, id, type Consultas } from '../../../compartido/base-de-datos';
import type { Rol } from '../../../compartido/contratos';

export interface Usuario {
  id: string; correo: string; nombre: string; rol: Rol; hashClave: string; debeCambiarClave: boolean;
  secretoTotp: string | null; totpActivo: boolean; ultimoPasoTotp: number; bloqueado: boolean; activo: boolean;
}
export interface SesionActiva { id: string; confirmada: boolean; usuario: Usuario }

const campos = `${id('u.Id', 'id')}, u.Correo AS correo, u.Nombre AS nombre, u.Rol AS rol, u.HashClave AS hashClave, u.DebeCambiarClave AS debeCambiarClave,
  u.SecretoTotpCifrado AS secretoTotp, u.TotpActivo AS totpActivo, CONVERT(float, u.UltimoPasoTotp) AS ultimoPasoTotp,
  CONVERT(bit, CASE WHEN u.BloqueadoHasta > SYSUTCDATETIME() THEN 1 ELSE 0 END) AS bloqueado, u.Activo AS activo`;

@Injectable()
export class RepositorioDeUsuarios {
  constructor(private readonly bd: BaseDeDatos) {}

  async porCorreo(correo: string) { return (await this.bd.consultar<Usuario>(`SELECT ${campos} FROM seguridad.Usuario u WHERE u.Correo = @0`, [correo]))[0]; }
  async porId(usuarioId: string, t: Consultas = this.bd) { return (await t.consultar<Usuario>(`SELECT ${campos} FROM seguridad.Usuario u WHERE u.Id = @0`, [usuarioId]))[0]; }

  listar() {
    return this.bd.consultar(`SELECT ${id('Id', 'id')}, Correo AS correo, Nombre AS nombre, Rol AS rol, Activo AS activo, TotpActivo AS totpActivo, ${fecha('UltimoAccesoEn', 'ultimoAccesoEn')} FROM seguridad.Usuario ORDER BY Nombre`);
  }

  async crear(u: { correo: string; nombre: string; rol: Rol; hashClave: string }, t: Consultas = this.bd) {
    const nuevo = randomUUID();
    await t.consultar(`INSERT INTO seguridad.Usuario (Id, Correo, Nombre, Rol, HashClave, DebeCambiarClave) VALUES (@0, @1, @2, @3, @4, 1)`, [nuevo, u.correo, u.nombre, u.rol, u.hashClave]);
    return nuevo;
  }
  async cambiar(usuarioId: string, u: { nombre: string; rol: Rol; activo: boolean }, t: Consultas) {
    await t.consultar(`UPDATE seguridad.Usuario SET Nombre = @1, Rol = @2, Activo = @3 WHERE Id = @0`, [usuarioId, u.nombre, u.rol, u.activo]);
  }
  async administradoresActivos(t: Consultas) {
    return (await t.consultar<{ total: number }>(`SELECT COUNT(*) AS total FROM seguridad.Usuario WHERE Rol = 'administrador' AND Activo = 1`))[0]!.total;
  }
  async cambiarClave(usuarioId: string, hashClave: string, temporal: boolean, t: Consultas = this.bd) {
    await t.consultar(`UPDATE seguridad.Usuario SET HashClave = @1, DebeCambiarClave = @2, IntentosFallidos = 0, BloqueadoHasta = NULL WHERE Id = @0`, [usuarioId, hashClave, temporal]);
  }
  async quitarDobleFactor(usuarioId: string, t: Consultas) {
    await t.consultar(`UPDATE seguridad.Usuario SET SecretoTotpCifrado = NULL, TotpActivo = 0, UltimoPasoTotp = 0 WHERE Id = @0; DELETE FROM seguridad.CodigoRecuperacion WHERE UsuarioId = @0`, [usuarioId]);
  }
  async guardarSecreto(usuarioId: string, cifrado: string) {
    await this.bd.consultar(`UPDATE seguridad.Usuario SET SecretoTotpCifrado = @1 WHERE Id = @0 AND TotpActivo = 0`, [usuarioId, cifrado]);
  }
  async activarDobleFactor(usuarioId: string, hashes: string[], t: Consultas) {
    await t.consultar(`UPDATE seguridad.Usuario SET TotpActivo = 1 WHERE Id = @0; DELETE FROM seguridad.CodigoRecuperacion WHERE UsuarioId = @0`, [usuarioId]);
    for (const h of hashes) await t.consultar(`INSERT INTO seguridad.CodigoRecuperacion (Id, UsuarioId, HashCodigo) VALUES (@0, @1, @2)`, [randomUUID(), usuarioId, h]);
  }
  /** Falso si el código ya se usó, incluso desde otra solicitud simultánea */
  async gastarPaso(usuarioId: string, paso: number) {
    return (await this.bd.consultar(`UPDATE seguridad.Usuario SET UltimoPasoTotp = @1 OUTPUT INSERTED.Id WHERE Id = @0 AND UltimoPasoTotp < @1`, [usuarioId, paso])).length === 1;
  }
  async gastarRecuperacion(usuarioId: string, hash: string) {
    return (await this.bd.consultar(`UPDATE seguridad.CodigoRecuperacion SET UsadoEn = SYSUTCDATETIME() OUTPUT INSERTED.Id WHERE UsuarioId = @0 AND HashCodigo = @1 AND UsadoEn IS NULL`, [usuarioId, hash])).length === 1;
  }
  /** Cinco fallos seguidos bloquean la cuenta 15 minutos */
  async anotarFallo(usuarioId: string) {
    await this.bd.consultar(`UPDATE seguridad.Usuario SET
      BloqueadoHasta = CASE WHEN IntentosFallidos >= 4 THEN DATEADD(minute, 15, SYSUTCDATETIME()) ELSE BloqueadoHasta END,
      IntentosFallidos = CASE WHEN IntentosFallidos >= 4 THEN 0 ELSE IntentosFallidos + 1 END WHERE Id = @0`, [usuarioId]);
  }
  async anotarAcceso(usuarioId: string) {
    await this.bd.consultar(`UPDATE seguridad.Usuario SET IntentosFallidos = 0, BloqueadoHasta = NULL, UltimoAccesoEn = SYSUTCDATETIME() WHERE Id = @0`, [usuarioId]);
  }

  async abrirSesion(usuarioId: string, hashToken: string, confirmada: boolean) {
    await this.bd.consultar(`INSERT INTO seguridad.Sesion (Id, UsuarioId, HashToken, Confirmada, ExpiraEn) VALUES (@0, @1, @2, @3, DATEADD(minute, @4, SYSUTCDATETIME()))`, [randomUUID(), usuarioId, hashToken, confirmada, confirmada ? 720 : 10]);
  }
  /** Una sesión vence a las 12 horas, o tras una hora sin uso */
  async sesion(hashToken: string): Promise<SesionActiva | undefined> {
    const [fila] = await this.bd.consultar<Usuario & { sesionId: string; confirmada: boolean }>(
      `SELECT ${id('s.Id', 'sesionId')}, s.Confirmada AS confirmada, ${campos} FROM seguridad.Sesion s JOIN seguridad.Usuario u ON u.Id = s.UsuarioId
       WHERE s.HashToken = @0 AND s.RevocadaEn IS NULL AND s.ExpiraEn > SYSUTCDATETIME() AND s.UltimoUsoEn > DATEADD(hour, -1, SYSUTCDATETIME()) AND u.Activo = 1`, [hashToken]);
    if (!fila) return;
    await this.bd.consultar(`UPDATE seguridad.Sesion SET UltimoUsoEn = SYSUTCDATETIME() WHERE Id = @0 AND UltimoUsoEn < DATEADD(minute, -1, SYSUTCDATETIME())`, [fila.sesionId]);
    const { sesionId, confirmada, ...usuario } = fila;
    return { id: sesionId, confirmada, usuario };
  }
  async cerrarSesion(sesionId: string) { await this.bd.consultar(`UPDATE seguridad.Sesion SET RevocadaEn = SYSUTCDATETIME() WHERE Id = @0`, [sesionId]); }
  async cerrarTodas(usuarioId: string, t: Consultas = this.bd, excepto: string | null = null) {
    await t.consultar(`UPDATE seguridad.Sesion SET RevocadaEn = SYSUTCDATETIME() WHERE UsuarioId = @0 AND RevocadaEn IS NULL AND (@1 IS NULL OR Id <> @1)`, [usuarioId, excepto]);
  }
  async borrarVencidas() { await this.bd.consultar(`DELETE FROM seguridad.Sesion WHERE ExpiraEn < DATEADD(day, -7, SYSUTCDATETIME())`); }
}
