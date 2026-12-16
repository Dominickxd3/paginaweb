/** Lo que recibe la web: todo resuelto, sin identificadores internos de la base de datos. */
export interface Foco { x: number; y: number }

export interface Imagen {
  src: string;
  srcSet?: string;
  ancho: number;
  alto: number;
  alt: string;
  /** Punto que no debe quedar cortado, en porcentaje */
  foco?: Foco;
  focoCelular?: Foco;
}

export type Animal = 'res' | 'cerdo' | 'aves' | 'menudencias';
export type ClaveSeccion = 'productos' | 'cadena' | 'provincia' | 'nosotros' | 'contacto' | 'marcas';

export interface Pagina {
  portada: { titulo: string; texto: string; imagen: Imagen; manos?: Imagen };
  productos: { titulo: string };
  cadena: { titulo: string; pasos: { titulo: string; texto: string; imagen: Imagen }[] };
  provincia: { titulo: string; texto: string };
  nosotros: { titulo: string; parrafos: { texto: string }[]; imagen: Imagen };
  contacto: { titulo: string };
  marcas: { titulo: string };
  /** Orden y visibilidad. La portada siempre va primero. */
  secciones: { id: ClaveSeccion; menu: string; visible: boolean }[];
}

export interface Corte { clave: string; nombre: string; zona: string; imagen: Imagen; visible: boolean }
export interface Linea { clave: Animal; nombre: string; imagen: Imagen; cortes: Corte[] }
export interface Especial { clave: string; nombre: string; detalle: string; imagen: Imagen; producto: string; accion: string }
export interface Asesor { clave: string; nombre: string; area: string; imagen: Imagen; whatsapp: string }
export interface Marca { clave: string; nombre: string; imagen: Imagen; ancho: number }
export interface Campana { clave: string; texto: string; enlaceTexto: string; enlace: string; desde: string; hasta: string }

export interface Pedido {
  negocios: { nombre: string; asesor: string }[];
  asesorProvincia: string;
  productos: { nombre: string }[];
  /** Añade "Pedido GP-XXXX" al mensaje, para poder confirmar la venta en el panel */
  codigoEnMensaje: boolean;
}

export interface Empresa {
  razonSocial: string;
  whatsapp: string;
  correo: string;
  direccion: string;
  distrito: string;
  busquedaEnMapa: string;
  facebook: string;
  tiktok: string;
  instagram: string;
}

export interface Apariencia { azul: string; azulNoche: string; rojo: string }
export interface Seo { titulo: string; descripcion: string; imagen: Imagen }

export interface Contenido {
  pagina: Pagina;
  lineas: Linea[];
  especiales: Especial[];
  asesores: Asesor[];
  marcas: Marca[];
  campanas: Campana[];
  pedido: Pedido;
  empresa: Empresa;
  apariencia: Apariencia;
  seo: Seo;
}
