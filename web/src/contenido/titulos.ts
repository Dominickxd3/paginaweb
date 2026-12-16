import type { Animal, Contenido } from '@pecuario/contratos/src/contenido';

/** «Cortes de res»: usa el nombre con que la línea aparece en el pedido */
export function tituloDeLinea({ lineas, pedido }: Contenido, clave: Animal) {
  const nombre = lineas.find((l) => l.clave === clave)!.nombre;
  const titulo = pedido.productos.find((p) => p.nombre.toLowerCase().endsWith(nombre.toLowerCase()))?.nombre ?? nombre;
  return titulo[0]!.toUpperCase() + titulo.slice(1);
}

export function seoDe(contenido: Contenido, categoria?: Animal) {
  if (!categoria) return contenido.seo;
  const linea = contenido.lineas.find((l) => l.clave === categoria)!;
  const titulo = tituloDeLinea(contenido, categoria);
  return { titulo: `${titulo} | Grupo Pecuario`, descripcion: `${titulo} para tu negocio: ${linea.cortes.map((c) => c.nombre.toLowerCase()).join(', ')}. Haz tu pedido por WhatsApp.`, imagen: linea.imagen };
}
