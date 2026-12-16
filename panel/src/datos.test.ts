import { definiciones, revisar, type Campo } from '@pecuario/contratos';
import { expect, it } from 'vitest';
import { huella, mover, poner, vacio } from './datos';

it('cambia un valor anidado sin tocar el original', () => {
  const datos = { a: [{ b: 1 }, { b: 2 }], c: 3 };
  expect(poner(datos, 'a.1.b', 9)).toEqual({ a: [{ b: 1 }, { b: 9 }], c: 3 });
  expect(datos.a[1]!.b).toBe(2);
  expect(poner(datos, 'c', undefined)).toEqual({ a: datos.a });
});
it('mueve sin perder elementos', () => {
  expect(mover(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
  expect(mover(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'c', 'b']);
});
it('un elemento nuevo no tiene campos desconocidos', () => {
  for (const tipo of ['marca', 'asesor', 'especial', 'campana'] as const) {
    expect(revisar(tipo, vacio(definiciones[tipo].campos as Campo[])).problemas.some((p) => p.ruta === '')).toBe(false);
  }
});
it('la huella no depende del orden de las claves', () => expect(huella({ a: 1, b: { d: 1, c: 2 } })).toBe(huella({ b: { c: 2, d: 1 }, a: 1 })));
