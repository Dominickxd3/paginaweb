import type { Asesor, Contenido } from '@pecuario/contratos/src/contenido';

export const lugares = ['Lima', 'provincia'] as const;
export type Lugar = (typeof lugares)[number];
export interface Pedido { negocio: string; lugar: Lugar; producto: string }

export const pedidoInicial = ({ pedido }: Contenido): Pedido => ({ negocio: pedido.negocios[0]!.nombre, lugar: 'Lima', producto: pedido.productos[0]!.nombre });

export const primerNombre = (asesor: Asesor) => asesor.nombre.split(' ')[0] ?? asesor.nombre;
// La API no publica reglas con asesores que no existen; el primero es solo un respaldo
export const asesorDe = ({ asesores }: Contenido, clave: string) => asesores.find((a) => a.clave === clave) ?? asesores[0]!;

export function claveDeAsesor({ pedido }: Contenido, { negocio, lugar }: Pedido): string {
  return lugar === 'provincia' ? pedido.asesorProvincia : pedido.negocios.find((n) => n.nombre === negocio)?.asesor ?? pedido.asesorProvincia;
}

const conCodigo = (codigo?: string) => (codigo ? ` Pedido ${codigo}.` : '');

export function mensajeDePedido(contenido: Contenido, pedido: Pedido, codigo?: string): string {
  const asesor = asesorDe(contenido, claveDeAsesor(contenido, pedido));
  return `Hola, ${primerNombre(asesor)}. Tengo ${pedido.negocio} en ${pedido.lugar} y necesito ${pedido.producto}. ¿Me ayudas con una cotización?${conCodigo(codigo)}`;
}

/** Mensaje del botón "Pedir …" de cada corte */
export function mensajeDeCorte(corte: string, linea: string, codigo?: string): string {
  return `Hola, Grupo Pecuario. Quiero pedir ${corte.toLowerCase()} (${linea.toLowerCase()}). ¿Me ayudas con el precio y la disponibilidad?${conCodigo(codigo)}`;
}

export function enlaceWhatsApp(numero: string, mensaje?: string): string {
  return `https://wa.me/${numero}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''}`;
}

export function enlaceDePedido(contenido: Contenido, pedido: Pedido, codigo?: string): string {
  return enlaceWhatsApp(asesorDe(contenido, claveDeAsesor(contenido, pedido)).whatsapp, mensajeDePedido(contenido, pedido, codigo));
}

// Sin 0, O, 1 ni I, que se confunden al leerlos
const ALFABETO = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const nuevoCodigo = () => `GP-${[...crypto.getRandomValues(new Uint8Array(4))].map((n) => ALFABETO[n % 32]).join('')}`;
