import type { Animal, Contenido, Imagen, Linea } from './contenido';
import { definicionDe, type Campo, type Problema, type Tipo, type UsoDeImagen } from './definiciones';

export interface ElementoArmable { tipo: Tipo; clave: string; datos: Record<string, unknown> }

/** Cortes que tiene dibujado cada animal */
export const zonasDeCorte: Record<Animal, string[]> = {
  res: ['bife-ancho', 'bife-angosto', 'lomo-fino', 'picana', 'asado-de-tira', 'entrana-fina', 'pecho', 'osobuco'],
  cerdo: ['bondiola', 'chuleta', 'costillas', 'panceta', 'pierna'],
  aves: ['pechuga', 'ala', 'encuentro', 'pierna'],
  menudencias: ['lengua', 'corazon', 'higado', 'mondongo', 'rinon'],
};
const secciones = ['productos', 'cadena', 'provincia', 'nosotros', 'contacto', 'marcas'];

const sinFoto: Imagen = { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', ancho: 1, alto: 1, alt: '' };

function resolver(campos: Campo[], datos: Record<string, unknown>, buscar: (id: string) => Imagen | undefined): Record<string, unknown> {
  const salida: Record<string, unknown> = {};
  for (const campo of campos) {
    const valor = datos[campo.clave];
    if (campo.tipo === 'imagen') {
      const uso = valor as UsoDeImagen | undefined;
      if (!uso?.recurso) { if (!campo.opcional) salida[campo.clave] = sinFoto; continue; }
      salida[campo.clave] = { ...(buscar(uso.recurso) ?? sinFoto), ...(uso.foco && { foco: uso.foco }), ...(uso.focoCelular && { focoCelular: uso.focoCelular }) };
    } else if (campo.tipo === 'grupo') salida[campo.clave] = resolver(campo.campos, (valor ?? {}) as Record<string, unknown>, buscar);
    else if (campo.tipo === 'lista') salida[campo.clave] = ((valor ?? []) as Record<string, unknown>[]).map((v) => resolver(campo.campos, v, buscar));
    else salida[campo.clave] = valor ?? (campo.tipo === 'texto' ? '' : valor);
  }
  return salida;
}

/** Une los elementos sueltos en el contenido completo que entiende la web */
export function armarContenido(elementos: ElementoArmable[], buscar: (id: string) => Imagen | undefined): Contenido {
  const listos = elementos.map((e) => ({ tipo: e.tipo, clave: e.clave, datos: resolver(definicionDe(e.tipo).campos, e.datos, buscar) }));
  const uno = (tipo: Tipo) => {
    const hallado = listos.find((e) => e.tipo === tipo);
    if (!hallado) throw new Error(`Falta el contenido «${definicionDe(tipo).nombre}»`);
    return hallado.datos;
  };
  const varios = (tipo: Tipo) => listos
    .filter((e) => e.tipo === tipo)
    .sort((a, b) => Number(a.datos.orden) - Number(b.datos.orden) || a.clave.localeCompare(b.clave))
    .map(({ clave, datos: { orden: _, ...datos } }) => ({ clave, ...datos }));
  const lineas = varios('linea') as unknown as Linea[];
  return {
    pagina: uno('pagina') as unknown as Contenido['pagina'],
    lineas: lineas.map((l) => ({ ...l, cortes: l.cortes.filter((c) => c.visible) })),
    especiales: varios('especial') as unknown as Contenido['especiales'],
    asesores: varios('asesor') as unknown as Contenido['asesores'],
    marcas: varios('marca') as unknown as Contenido['marcas'],
    campanas: varios('campana') as unknown as Contenido['campanas'],
    pedido: uno('pedido') as unknown as Contenido['pedido'],
    empresa: uno('contacto') as unknown as Contenido['empresa'],
    apariencia: uno('apariencia') as unknown as Contenido['apariencia'],
    seo: uno('seo') as unknown as Contenido['seo'],
  };
}

/** Reglas entre contenidos: se comprueban sobre cómo quedaría la web después de publicar */
export function revisarConjunto(c: Contenido): Problema[] {
  const problemas: Problema[] = [];
  const falla = (ruta: string, mensaje: string) => problemas.push({ ruta, mensaje });
  const repetidos = (lista: string[]) => lista.filter((v, i) => lista.indexOf(v) !== i);
  const asesores = new Set(c.asesores.map((a) => a.clave));

  if (!asesores.has(c.pedido.asesorProvincia)) falla('pedido.asesorProvincia', 'Los pedidos de provincia quedan sin asesor.');
  for (const n of c.pedido.negocios) if (!asesores.has(n.asesor)) falla('pedido.negocios', `«${n.nombre}» queda sin asesor.`);
  for (const n of repetidos(c.pedido.negocios.map((x) => x.nombre.toLowerCase()))) falla('pedido.negocios', `«${n}» está repetido.`);
  for (const p of repetidos(c.pedido.productos.map((x) => x.nombre.toLowerCase()))) falla('pedido.productos', `«${p}» está repetido.`);

  const productos = new Set(c.pedido.productos.map((p) => p.nombre));
  for (const e of c.especiales) if (!productos.has(e.producto)) falla(`especial.${e.clave}`, `«${e.nombre}» pide «${e.producto}», que no está en los productos del pedido.`);

  if (!c.lineas.length) falla('linea', 'Debe quedar al menos un tipo de carne.');
  for (const l of c.lineas) {
    const zonas = zonasDeCorte[l.clave] ?? [];
    if (!l.cortes.length) falla(`linea.${l.clave}`, `«${l.nombre}» necesita al menos un corte visible.`);
    for (const corte of l.cortes) if (!zonas.includes(corte.clave)) falla(`linea.${l.clave}`, `«${corte.nombre}» no tiene una parte en el dibujo.`);
    for (const r of repetidos(l.cortes.map((x) => x.clave))) falla(`linea.${l.clave}`, `La parte «${r}» está repetida.`);
  }
  if ([...c.pagina.secciones.map((s) => s.id)].sort().join() !== [...secciones].sort().join()) falla('pagina.secciones', 'La lista de secciones no es válida.');
  return problemas;
}
