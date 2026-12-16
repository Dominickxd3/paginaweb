import { imagenesDe, procedencias, revisar, type Problema, type Procedencia, type Tipo } from '../../../compartido/contratos';

export interface FichaDeImagen { nombre: string; procedencia: Procedencia; revisado: boolean }

/** Lo que impide publicar un contenido por sí solo, sin mirar los demás */
export function problemasParaPublicar(tipo: Tipo, datos: unknown, imagenes: Map<string, FichaDeImagen>, produccion: boolean): Problema[] {
  const problemas = [...revisar(tipo, datos).problemas];
  for (const { ruta, uso, real } of imagenesDe(tipo, datos)) {
    const ficha = imagenes.get(uso.recurso);
    if (!ficha) { problemas.push({ ruta, mensaje: 'La imagen ya no está en la biblioteca.' }); continue; }
    if (!produccion || !procedencias[ficha.procedencia].provisional) continue;
    if (real) problemas.push({ ruta, mensaje: `«${ficha.nombre}» es provisional y esta sección muestra instalaciones o personal de la empresa. Usa una foto real.` });
    else if (!ficha.revisado) problemas.push({ ruta, mensaje: `«${ficha.nombre}» es provisional y falta aprobarla.` });
  }
  return problemas;
}

export const aClave = (texto: string) =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50).replace(/-$/, '') || 'elemento';

/** Fecha de hoy en Lima, como 2026-12-31 */
export const hoyEnLima = (ahora = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(ahora);
