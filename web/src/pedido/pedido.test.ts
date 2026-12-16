import { describe, expect, it } from 'vitest';
import { zonasDeCorte } from '@pecuario/contratos';
import { contenidoInicial as contenido } from '@pecuario/contratos/src/inicial';
import { mapas } from '../data/mapas';
import { asesorDe, claveDeAsesor, enlaceDePedido, mensajeDeCorte, mensajeDePedido, nuevoCodigo, pedidoInicial, type Lugar } from './pedido';

const { lineas, pedido: { negocios, productos } } = contenido;

// Las 10 combinaciones de la página original
const casos: [string, Lugar, string][] = [
  ['un restaurante', 'Lima', 'Alexandra Román'],
  ['un hotel', 'Lima', 'Alexandra Román'],
  ['un puesto de mercado', 'Lima', 'Mirian Flores'],
  ['una distribuidora', 'Lima', 'Lesly Quispe'],
  ['una empresa', 'Lima', 'Lesly Quispe'],
  ['un restaurante', 'provincia', 'Jefferson Paz'],
  ['un hotel', 'provincia', 'Jefferson Paz'],
  ['un puesto de mercado', 'provincia', 'Jefferson Paz'],
  ['una distribuidora', 'provincia', 'Jefferson Paz'],
  ['una empresa', 'provincia', 'Jefferson Paz'],
];

describe('pedido por WhatsApp', () => {
  it('cubre todos los negocios', () => {
    expect(new Set(casos.map(([n]) => n))).toEqual(new Set(negocios.map((n) => n.nombre)));
  });

  it.each(casos)('%s en %s lo atiende %s', (negocio, lugar, nombre) => {
    const pedido = { ...pedidoInicial(contenido), negocio, lugar };
    const asesor = asesorDe(contenido, claveDeAsesor(contenido, pedido));
    expect(asesor.nombre).toBe(nombre);
    const mensaje = `Hola, ${nombre.split(' ')[0]}. Tengo ${negocio} en ${lugar} y necesito cortes de res. ¿Me ayudas con una cotización?`;
    expect(mensajeDePedido(contenido, pedido)).toBe(mensaje);
    expect(mensajeDePedido(contenido, pedido, 'GP-7K4M')).toBe(`${mensaje} Pedido GP-7K4M.`);
    const url = new URL(enlaceDePedido(contenido, pedido));
    expect(url.origin + url.pathname).toBe(`https://wa.me/${asesor.whatsapp}`);
    expect(url.searchParams.get('text')).toBe(mensaje);
  });

  it('incluye cada producto en el mensaje', () => {
    for (const { nombre: producto } of productos) expect(mensajeDePedido(contenido, { ...pedidoInicial(contenido), producto })).toContain(`necesito ${producto}.`);
  });

  it('cada corte lleva su propio mensaje', () => {
    const mensajes = lineas.flatMap(({ nombre, cortes }) => cortes.map((corte) => mensajeDeCorte(corte.nombre, nombre)));
    expect(new Set(mensajes).size).toBe(mensajes.length);
    expect(mensajes).toContain('Hola, Grupo Pecuario. Quiero pedir entraña fina (res). ¿Me ayudas con el precio y la disponibilidad?');
  });

  it('cada corte tiene su zona en el dibujo', () => {
    for (const { clave, cortes } of lineas) {
      expect(Object.keys(mapas[clave].zonas).sort()).toEqual(cortes.map((c) => c.clave).sort());
      expect([...zonasDeCorte[clave]].sort()).toEqual(cortes.map((c) => c.clave).sort());
    }
  });

  it('el código tiene el formato que acepta la API', () => {
    for (let i = 0; i < 200; i++) expect(nuevoCodigo()).toMatch(/^GP-[2-9A-HJ-NP-Z]{4}$/);
  });
});
