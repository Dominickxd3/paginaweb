import { hash, verify } from '@node-rs/argon2';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { CONFIGURACION, type Configuracion } from '../../../compartido/configuracion';

export const resumir = (texto: string) => createHash('sha256').update(texto).digest('hex');
// Argon2id con los parámetros que recomienda OWASP
export const protegerClave = (clave: string) => hash(clave, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
export const compararClave = (protegida: string, clave: string) => verify(protegida, clave);

@Injectable()
export class Cifrado {
  private readonly llave: Buffer;
  constructor(@Inject(CONFIGURACION) c: Configuracion) { this.llave = Buffer.from(c.CLAVE_CIFRADO, 'hex'); }

  cifrar(texto: string): string {
    const iv = randomBytes(12);
    const c = createCipheriv('aes-256-gcm', this.llave, iv);
    const datos = Buffer.concat([c.update(texto, 'utf8'), c.final()]);
    return [iv, c.getAuthTag(), datos].map((b) => b.toString('base64url')).join('.');
  }
  descifrar(texto: string): string {
    const [iv, sello, datos] = texto.split('.').map((p) => Buffer.from(p, 'base64url')) as [Buffer, Buffer, Buffer];
    const d = createDecipheriv('aes-256-gcm', this.llave, iv);
    d.setAuthTag(sello);
    return Buffer.concat([d.update(datos), d.final()]).toString('utf8');
  }
  /** Token contra solicitudes falsificadas, propio de cada sesión */
  csrf(token: string) { return createHmac('sha256', this.llave).update(`csrf:${token}`).digest('base64url'); }
}
