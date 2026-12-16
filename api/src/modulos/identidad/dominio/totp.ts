import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const PERIODO = 30;

export function aBase32(datos: Buffer): string {
  const bits = [...datos].map((b) => b.toString(2).padStart(8, '0')).join('');
  return (bits.match(/.{1,5}/g) ?? []).map((g) => ALFABETO[parseInt(g.padEnd(5, '0'), 2)]).join('');
}
export function deBase32(texto: string): Buffer {
  const bits = [...texto].map((c) => ALFABETO.indexOf(c).toString(2).padStart(5, '0')).join('');
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
}

export const nuevoSecreto = () => aBase32(randomBytes(20));
export const pasoActual = (ahora = Date.now()) => Math.floor(ahora / 1000 / PERIODO);

/** RFC 6238 con SHA-1 y 6 dígitos, lo que usan las aplicaciones de autenticación */
export function codigoEn(secreto: string, paso: number): string {
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(paso));
  const h = createHmac('sha1', deBase32(secreto)).update(contador).digest();
  const inicio = h[19]! & 15;
  return String((h.readUInt32BE(inicio) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

/** Devuelve el paso aceptado o null. Admite 30 segundos de diferencia y no acepta dos veces el mismo código. */
export function verificarCodigo(secreto: string, codigo: string, ultimoPaso: number, ahora = Date.now()): number | null {
  if (!/^\d{6}$/.test(codigo)) return null;
  const actual = pasoActual(ahora);
  for (const paso of [actual, actual - 1, actual + 1]) {
    if (paso > ultimoPaso && timingSafeEqual(Buffer.from(codigoEn(secreto, paso)), Buffer.from(codigo))) return paso;
  }
  return null;
}
