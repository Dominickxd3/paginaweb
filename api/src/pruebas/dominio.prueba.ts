import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { raizApi } from '../compartido/configuracion';
import { hoyEnLima, aClave } from '../modulos/contenido/dominio/reglas';
import { esquemaDeClave } from '../modulos/identidad/dominio/claves';
import { aBase32, codigoEn, verificarCodigo } from '../modulos/identidad/dominio/totp';

describe('doble factor', () => {
  const secreto = aBase32(Buffer.from('12345678901234567890'));
  // Valores del anexo B del RFC 6238, con sus últimos 6 dígitos
  it.each([[59, '287082'], [1111111109, '081804'], [1234567890, '005924'], [20000000000, '353130']])('a los %s segundos el código es %s', (s, codigo) => {
    expect(codigoEn(secreto, Math.floor(s / 30))).toBe(codigo);
  });
  it('no acepta dos veces el mismo código', () => {
    expect(verificarCodigo(secreto, '287082', 0, 59_000)).toBe(1);
    expect(verificarCodigo(secreto, '287082', 1, 59_000)).toBeNull();
    expect(verificarCodigo(secreto, '287082', 0, 300_000)).toBeNull();
  });
});

it('rechaza claves débiles', () => {
  for (const c of ['corta', 'aaaaaaaaaaaaaa', 'GrupoPecuario']) expect(esquemaDeClave.safeParse(c).success).toBe(false);
  expect(esquemaDeClave.safeParse('mi camion azul 7').success).toBe(true);
});
it('usa el día de Lima, no el de Londres', () => expect(hoyEnLima(new Date('2026-12-17T03:00:00Z'))).toBe('2026-12-16'));
it('crea claves sin tildes ni signos', () => expect(aClave('  ¡Ñandú & Cía. S.A.!  ')).toBe('nandu-cia-s-a'));

it('el dominio no depende de las demás capas', () => {
  const modulos = resolve(raizApi, 'src/modulos');
  const archivos = readdirSync(modulos, { recursive: true, encoding: 'utf8' }).filter((f) => /[\\/]dominio[\\/].*\.ts$/.test(f));
  expect(archivos.length).toBeGreaterThan(3);
  for (const f of archivos) expect(readFileSync(join(modulos, f), 'utf8')).not.toMatch(/from '.*(infraestructura|aplicacion\/|presentacion|@nestjs|typeorm)/);
});
