import type { Campo } from '@pecuario/contratos';

type Datos = Record<string, unknown>;

/** Cambia un valor anidado sin modificar el original: poner(datos, 'cortes.2.nombre', 'Lomo') */
export function poner<T>(datos: T, ruta: string, valor: unknown): T {
  const [clave, ...resto] = ruta.split('.');
  const copia = (Array.isArray(datos) ? [...datos] : { ...(datos as Datos) }) as Datos;
  if (resto.length) copia[clave!] = poner(copia[clave!], resto.join('.'), valor);
  else if (valor === undefined) delete copia[clave!];
  else copia[clave!] = valor;
  return copia as T;
}

/** Valores de partida para un elemento nuevo */
export function vacio(campos: Campo[]): Datos {
  const salida: Datos = {};
  for (const c of campos) {
    if (c.tipo === 'grupo') salida[c.clave] = vacio(c.campos);
    else if (c.tipo === 'lista') salida[c.clave] = Array.from({ length: c.min }, () => vacio(c.campos));
    else if (c.tipo === 'si-no') salida[c.clave] = c.clave === 'visible';
    else if (c.tipo === 'numero') salida[c.clave] = c.clave === 'orden' ? 100 : c.min;
    else if (c.tipo !== 'imagen') salida[c.clave] = '';
  }
  return salida;
}

export function mover<T>(lista: T[], de: number, a: number): T[] {
  const copia = [...lista];
  copia.splice(a, 0, ...copia.splice(de, 1));
  return copia;
}

/** Orden estable de claves, para saber si algo cambió de verdad */
export const huella = (v: unknown): string => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x));
