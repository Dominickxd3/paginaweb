import { z } from 'zod';

/*
 * Cada tipo de contenido se describe una sola vez. De aquí salen la validación de la API
 * y los formularios del panel, para que nunca acepten cosas distintas.
 */
interface Base { clave: string; etiqueta: string; ayuda?: string; opcional?: boolean }
export type Campo =
  | (Base & { tipo: 'texto'; max: number; largo?: boolean; formato?: 'whatsapp' | 'correo' | 'url' | 'enlace' })
  | (Base & { tipo: 'numero'; min: number; max: number })
  | (Base & { tipo: 'si-no' })
  | (Base & { tipo: 'color' })
  | (Base & { tipo: 'fecha' })
  | (Base & { tipo: 'asesor' })
  | (Base & { tipo: 'fijo' })
  /** `real`: muestra instalaciones, personal o vehículos propios. No admite fotos provisionales en producción. */
  | (Base & { tipo: 'imagen'; real?: boolean })
  | (Base & { tipo: 'grupo'; campos: Campo[] })
  /** `fija`: no se pueden agregar ni quitar elementos */
  | (Base & { tipo: 'lista'; campos: Campo[]; min: number; max: number; fija?: boolean; ordenable?: boolean; nombreItem: string });

export interface Definicion {
  nombre: string;
  singular: string;
  descripcion: string;
  /** Solo existe un elemento de este tipo */
  unico?: boolean;
  /** Los elementos son siempre los mismos: se editan, pero no se crean ni se retiran */
  cerrado?: boolean;
  /** Campo que sirve como nombre en las listas */
  titulo?: string;
  campos: Campo[];
}

const texto = (clave: string, etiqueta: string, max: number, extra: Partial<Extract<Campo, { tipo: 'texto' }>> = {}): Campo => ({ tipo: 'texto', clave, etiqueta, max, ...extra });
const imagen = (clave: string, etiqueta: string, extra: { real?: boolean; opcional?: boolean; ayuda?: string } = {}): Campo => ({ tipo: 'imagen', clave, etiqueta, ...extra });
const orden: Campo = { tipo: 'numero', clave: 'orden', etiqueta: 'Posición', min: 0, max: 999, ayuda: 'Los números menores aparecen primero.' };

export const definiciones = {
  pagina: {
    nombre: 'Página de inicio', singular: 'página', unico: true,
    descripcion: 'Textos y fotos de cada sección, y el orden en que aparecen.',
    campos: [
      { tipo: 'grupo', clave: 'portada', etiqueta: 'Portada', campos: [
        texto('titulo', 'Título', 90), texto('texto', 'Texto', 220, { largo: true }),
        imagen('imagen', 'Foto de fondo'),
        imagen('manos', 'Capa que se mueve al bajar', { opcional: true, ayuda: 'PNG o WebP con fondo transparente y del mismo tamaño que la foto de fondo. Quítala si cambias la foto.' }),
      ] },
      { tipo: 'grupo', clave: 'productos', etiqueta: 'Productos', campos: [texto('titulo', 'Título', 90)] },
      { tipo: 'grupo', clave: 'cadena', etiqueta: 'Cómo trabajamos', campos: [
        texto('titulo', 'Título', 90),
        { tipo: 'lista', clave: 'pasos', etiqueta: 'Pasos', nombreItem: 'Paso', min: 3, max: 3, fija: true, campos: [texto('titulo', 'Título', 50), texto('texto', 'Texto', 260, { largo: true }), imagen('imagen', 'Foto', { real: true })] },
      ] },
      { tipo: 'grupo', clave: 'provincia', etiqueta: 'Pedidos de provincia', campos: [
        texto('titulo', 'Título', 90), texto('texto', 'Texto', 200, { ayuda: 'Escribe {asesor} donde deba ir el nombre del asesor de provincia.' }),
      ] },
      { tipo: 'grupo', clave: 'nosotros', etiqueta: 'Nosotros', campos: [
        texto('titulo', 'Título', 110),
        { tipo: 'lista', clave: 'parrafos', etiqueta: 'Párrafos', nombreItem: 'Párrafo', min: 1, max: 4, ordenable: true, campos: [texto('texto', 'Texto', 500, { largo: true })] },
        imagen('imagen', 'Foto', { real: true }),
      ] },
      { tipo: 'grupo', clave: 'contacto', etiqueta: 'Contacto', campos: [texto('titulo', 'Título', 90)] },
      { tipo: 'grupo', clave: 'marcas', etiqueta: 'Marcas aliadas', campos: [texto('titulo', 'Título', 60)] },
      { tipo: 'lista', clave: 'secciones', etiqueta: 'Orden de las secciones', nombreItem: 'Sección', min: 6, max: 6, fija: true, ordenable: true, ayuda: 'La portada siempre va primero.', campos: [
        { tipo: 'fijo', clave: 'id', etiqueta: 'Sección' },
        texto('menu', 'Nombre en el menú', 24, { opcional: true, ayuda: 'Vacío: no aparece en el menú.' }),
        { tipo: 'si-no', clave: 'visible', etiqueta: 'Visible' },
      ] },
    ],
  },
  linea: {
    nombre: 'Cortes', singular: 'tipo de carne', cerrado: true, titulo: 'nombre',
    descripcion: 'Los cuatro dibujos y sus cortes. Cada corte ya está unido a una parte del dibujo.',
    campos: [
      texto('nombre', 'Nombre', 30), imagen('imagen', 'Foto del botón'), orden,
      { tipo: 'lista', clave: 'cortes', etiqueta: 'Cortes', nombreItem: 'Corte', min: 1, max: 12, fija: true, ordenable: true, campos: [
        { tipo: 'fijo', clave: 'clave', etiqueta: 'Parte del dibujo' },
        texto('nombre', 'Nombre', 40), texto('zona', 'Descripción', 120), imagen('imagen', 'Foto'),
        { tipo: 'si-no', clave: 'visible', etiqueta: 'Visible' },
      ] },
    ],
  },
  especial: {
    nombre: 'Productos especiales', singular: 'producto', titulo: 'nombre',
    descripcion: 'Los productos que aparecen debajo del dibujo.',
    campos: [
      texto('nombre', 'Nombre', 50), texto('detalle', 'Descripción', 140, { largo: true }), imagen('imagen', 'Foto'),
      texto('producto', 'Producto en el pedido', 40, { ayuda: 'Debe ser igual a uno de la lista de productos en Reglas del pedido.' }),
      texto('accion', 'Texto del enlace', 40), orden,
    ],
  },
  asesor: {
    nombre: 'Asesores', singular: 'asesor', titulo: 'nombre',
    descripcion: 'Quién atiende a los clientes y en qué WhatsApp.',
    campos: [
      texto('nombre', 'Nombre y apellido', 60), texto('area', 'Área', 50), imagen('imagen', 'Foto', { real: true }),
      texto('whatsapp', 'WhatsApp', 15, { formato: 'whatsapp', ayuda: 'Con código de país y sin espacios. Ejemplo: 51 y los 9 dígitos.' }), orden,
    ],
  },
  pedido: {
    nombre: 'Reglas del pedido', singular: 'reglas', unico: true,
    descripcion: 'Qué asesor recibe cada pedido y qué productos se pueden elegir.',
    campos: [
      { tipo: 'asesor', clave: 'asesorProvincia', etiqueta: 'Asesor de provincia', ayuda: 'Atiende todos los pedidos de fuera de Lima.' },
      { tipo: 'lista', clave: 'negocios', etiqueta: 'Negocios de Lima', nombreItem: 'Negocio', min: 1, max: 12, ordenable: true, campos: [
        texto('nombre', 'Tipo de negocio', 40, { ayuda: 'Completa la frase «Tengo …». Ejemplo: un restaurante.' }),
        { tipo: 'asesor', clave: 'asesor', etiqueta: 'Lo atiende' },
      ] },
      { tipo: 'lista', clave: 'productos', etiqueta: 'Productos', nombreItem: 'Producto', min: 1, max: 20, ordenable: true, campos: [
        texto('nombre', 'Producto', 40, { ayuda: 'Completa la frase «necesito …». Ejemplo: cortes de res.' }),
      ] },
      { tipo: 'si-no', clave: 'codigoEnMensaje', etiqueta: 'Añadir un código al mensaje', ayuda: 'Agrega «Pedido GP-7K4M» al WhatsApp para poder ubicar el pedido en el panel y marcar si se vendió.' },
    ],
  },
  marca: {
    nombre: 'Marcas aliadas', singular: 'marca', titulo: 'nombre',
    descripcion: 'Los logos que pasan en la cinta.',
    campos: [texto('nombre', 'Nombre', 50), imagen('imagen', 'Logo'), { tipo: 'numero', clave: 'ancho', etiqueta: 'Ancho en la página', min: 60, max: 260, ayuda: 'En píxeles.' }, orden],
  },
  campana: {
    nombre: 'Avisos', singular: 'aviso', titulo: 'texto',
    descripcion: 'Una franja sobre el menú, visible solo entre dos fechas.',
    campos: [
      texto('texto', 'Texto', 120), texto('enlaceTexto', 'Texto del enlace', 30, { opcional: true }), texto('enlace', 'Enlace', 300, { opcional: true, formato: 'enlace', ayuda: 'Una dirección https:// o una sección, como #productos.' }),
      { tipo: 'fecha', clave: 'desde', etiqueta: 'Desde' }, { tipo: 'fecha', clave: 'hasta', etiqueta: 'Hasta', ayuda: 'Incluye este día.' }, orden,
    ],
  },
  contacto: {
    nombre: 'Contacto y redes', singular: 'contacto', unico: true,
    descripcion: 'Los datos de la empresa que aparecen al pie.',
    campos: [
      texto('razonSocial', 'Razón social', 80), texto('whatsapp', 'WhatsApp general', 15, { formato: 'whatsapp', ayuda: 'Recibe los pedidos de cada corte.' }), texto('correo', 'Correo', 120, { formato: 'correo' }),
      texto('direccion', 'Dirección', 120), texto('distrito', 'Distrito y ciudad', 80), texto('busquedaEnMapa', 'Búsqueda en Google Maps', 200),
      texto('facebook', 'Facebook', 200, { formato: 'url', opcional: true }), texto('tiktok', 'TikTok', 200, { formato: 'url', opcional: true }), texto('instagram', 'Instagram', 200, { formato: 'url', opcional: true }),
    ],
  },
  apariencia: {
    nombre: 'Colores', singular: 'colores', unico: true,
    descripcion: 'Los colores de la marca. Solo se aceptan los que permiten leer bien los textos.',
    campos: [
      { tipo: 'color', clave: 'azul', etiqueta: 'Azul de títulos y enlaces' },
      { tipo: 'color', clave: 'azulNoche', etiqueta: 'Azul oscuro' },
      { tipo: 'color', clave: 'rojo', etiqueta: 'Rojo de los botones de pedido' },
    ],
  },
  seo: {
    nombre: 'Google y redes', singular: 'datos para buscadores', unico: true,
    descripcion: 'Cómo se ve la página en Google y al compartir el enlace.',
    campos: [texto('titulo', 'Título', 70), texto('descripcion', 'Descripción', 170, { largo: true }), imagen('imagen', 'Imagen al compartir', { ayuda: 'Horizontal, de 1200 × 630 px.' })],
  },
} satisfies Record<string, Definicion>;

export type Tipo = keyof typeof definiciones;
export const tipos = Object.keys(definiciones) as Tipo[];
export const definicionDe = (tipo: Tipo): Definicion => definiciones[tipo];
export const esTipo = (valor: string): valor is Tipo => Object.hasOwn(definiciones, valor);

/** Claridad relativa según WCAG */
function claridad(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contrasteConBlanco = (color: string) => 1.05 / (claridad(color) + 0.05);

const porcentaje = z.number().min(0).max(100);
const foco = z.strictObject({ x: porcentaje, y: porcentaje });
/** Imagen dentro de un contenido: apunta a una versión exacta del archivo */
export const esquemaImagen = z.strictObject({ recurso: z.uuid('Elige una imagen'), foco: foco.optional(), focoCelular: foco.optional() });
export type UsoDeImagen = z.infer<typeof esquemaImagen>;

const formatos = {
  whatsapp: z.string().regex(/^51\d{9}$/, 'Escribe 51 y los 9 dígitos, sin espacios'),
  correo: z.email('Escribe un correo válido'),
  url: z.string().regex(/^https:\/\/[^\s"<>]+$/, 'Debe empezar con https://'),
  enlace: z.string().regex(/^(https:\/\/[^\s"<>]+|#[a-z-]+)$/, 'Usa una dirección https:// o una sección como #productos'),
};

function esquemaDeCampo(campo: Campo): z.ZodType {
  switch (campo.tipo) {
    case 'texto': {
      const base = z.string('Completa este campo').trim().max(campo.max, `Máximo ${campo.max} caracteres`);
      const lleno = campo.formato ? base.pipe(formatos[campo.formato]) : base.min(1, 'Completa este campo');
      return campo.opcional ? z.union([z.literal(''), lleno]).default('') : lleno;
    }
    case 'numero': return z.number('Escribe un número').int('Sin decimales').min(campo.min, `Mínimo ${campo.min}`).max(campo.max, `Máximo ${campo.max}`);
    case 'si-no': return z.boolean();
    case 'color': return z.string().regex(/^#[0-9a-f]{6}$/i, 'Color no válido').refine((c) => contrasteConBlanco(c) >= 4.5, 'No se lee bien sobre blanco. Elige un color más oscuro.');
    case 'fecha': return z.iso.date('Elige una fecha');
    case 'asesor': return z.string().min(1, 'Elige un asesor').max(60);
    case 'fijo': return z.string().min(1).max(60);
    case 'imagen': return campo.opcional ? esquemaImagen.optional() : z.preprocess((v) => v ?? {}, esquemaImagen);
    case 'grupo': return esquemaDeCampos(campo.campos);
    case 'lista': return z.array(esquemaDeCampos(campo.campos)).min(campo.min, `Agrega al menos ${campo.min}`).max(campo.max, `Máximo ${campo.max}`);
  }
}
function esquemaDeCampos(campos: Campo[]) {
  return z.strictObject(Object.fromEntries(campos.map((c) => [c.clave, esquemaDeCampo(c)])));
}

const memoria = new Map<Tipo, z.ZodType>();
export function esquemaDe(tipo: Tipo): z.ZodType {
  let esquema = memoria.get(tipo);
  if (!esquema) {
    esquema = esquemaDeCampos(definicionDe(tipo).campos);
    if (tipo === 'campana') esquema = esquema.refine((d) => { const c = d as { desde: string; hasta: string }; return c.desde <= c.hasta; }, { path: ['hasta'], message: 'Debe ser igual o posterior a la fecha de inicio' });
    memoria.set(tipo, esquema);
  }
  return esquema;
}

export interface Problema { ruta: string; mensaje: string }
export function revisar(tipo: Tipo, datos: unknown): { datos?: Record<string, unknown>; problemas: Problema[] } {
  const r = esquemaDe(tipo).safeParse(datos);
  return r.success
    ? { datos: r.data as Record<string, unknown>, problemas: [] }
    : { problemas: r.error.issues.map((i) => ({ ruta: i.path.join('.'), mensaje: i.message })) };
}

/** Recorre todas las imágenes de un contenido */
export function imagenesDe(tipo: Tipo, datos: unknown): { ruta: string; uso: UsoDeImagen; real: boolean }[] {
  const halladas: { ruta: string; uso: UsoDeImagen; real: boolean }[] = [];
  const recorrer = (campos: Campo[], valor: unknown, ruta: string) => {
    if (!valor || typeof valor !== 'object') return;
    for (const campo of campos) {
      const v = (valor as Record<string, unknown>)[campo.clave];
      const r = ruta + campo.clave;
      if (campo.tipo === 'imagen' && v && typeof (v as UsoDeImagen).recurso === 'string') halladas.push({ ruta: r, uso: v as UsoDeImagen, real: campo.real ?? false });
      if (campo.tipo === 'grupo') recorrer(campo.campos, v, `${r}.`);
      if (campo.tipo === 'lista' && Array.isArray(v)) v.forEach((item, i) => recorrer(campo.campos, item, `${r}.${i}.`));
    }
  };
  recorrer(definicionDe(tipo).campos, datos, '');
  return halladas;
}
