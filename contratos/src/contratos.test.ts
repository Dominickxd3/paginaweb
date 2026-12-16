import { describe, expect, it } from 'vitest';
import { contenidoInicial, contrasteConBlanco, imagenesDe, puede, revisar, revisarConjunto, roles, type Contenido } from './index';

const copia = () => structuredClone(contenidoInicial) as Contenido;

describe('reglas entre contenidos', () => {
  it('el contenido inicial es válido', () => expect(revisarConjunto(contenidoInicial)).toEqual([]));
  it('no deja un negocio sin asesor', () => {
    const c = copia();
    c.asesores = c.asesores.filter((a) => a.clave !== 'horeca');
    expect(revisarConjunto(c).map((p) => p.mensaje)).toEqual(['«un restaurante» queda sin asesor.', '«un hotel» queda sin asesor.']);
  });
  it('no deja provincia sin asesor', () => {
    const c = copia();
    c.pedido.asesorProvincia = 'nadie';
    expect(revisarConjunto(c)).toHaveLength(1);
  });
  it('no acepta un producto especial que no se puede pedir', () => {
    const c = copia();
    c.pedido.productos = c.pedido.productos.filter((p) => p.nombre !== 'costillas americanas');
    expect(revisarConjunto(c)[0]?.ruta).toBe('especial.costillas-americanas');
  });
});

describe('validación de campos', () => {
  const recurso = '3f0c1f2e-6b1c-4d62-9a52-0d8d5a3c9e11';
  const asesor = { nombre: 'Ana Prueba', area: 'Ventas', imagen: { recurso }, whatsapp: '51999999999', orden: 1 };
  it('acepta un asesor correcto y encuentra su foto', () => {
    expect(revisar('asesor', asesor).problemas).toEqual([]);
    expect(imagenesDe('asesor', asesor)).toEqual([{ ruta: 'imagen', uso: { recurso }, real: true }]);
  });
  it.each(['970630528', '+51970630528', '51 970 630 528', ''])('rechaza el WhatsApp «%s»', (whatsapp) => expect(revisar('asesor', { ...asesor, whatsapp }).problemas[0]?.ruta).toBe('whatsapp'));
  it('rechaza campos desconocidos', () => expect(revisar('asesor', { ...asesor, script: 'x' }).problemas).toHaveLength(1));
  it('rechaza enlaces peligrosos', () => {
    const aviso = { texto: 'Hola', enlaceTexto: 'Ver', enlace: 'javascript:alert(1)', desde: '2026-01-01', hasta: '2026-01-02', orden: 0 };
    expect(revisar('campana', aviso).problemas[0]?.ruta).toBe('enlace');
    expect(revisar('campana', { ...aviso, enlace: '#productos' }).problemas).toEqual([]);
    expect(revisar('campana', { ...aviso, enlace: '', hasta: '2025-01-01' }).problemas[0]?.ruta).toBe('hasta');
  });
  it('rechaza colores que no se leen', () => {
    expect(contrasteConBlanco('#000000')).toBeCloseTo(21);
    expect(revisar('apariencia', { azul: '#00458b', azulNoche: '#002f60', rojo: '#ff9999' }).problemas[0]?.ruta).toBe('rojo');
    expect(revisar('apariencia', contenidoInicial.apariencia).problemas).toEqual([]);
  });
});

it('solo administrador y publicador publican', () => {
  expect((Object.keys(roles) as (keyof typeof roles)[]).filter((r) => puede(r, 'contenido.publicar'))).toEqual(['administrador', 'publicador']);
});
