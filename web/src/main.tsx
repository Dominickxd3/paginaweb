import type { Contenido } from '@pecuario/contratos/src/contenido';
import { contenidoInicial } from '@pecuario/contratos/src/inicial';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import type { DatosDePagina } from './contenido/ContenidoContext';
import './styles/main.scss';

/** El servidor deja los datos en la página. Al editar el código se piden a la API, y sin ella se usa el contenido inicial. */
async function leerDatos(): Promise<DatosDePagina> {
  const nodo = document.getElementById('datos');
  if (nodo) return JSON.parse(nodo.textContent!) as DatosDePagina;
  if (import.meta.env.DEV) {
    const respuesta = await fetch('/api/v1/publico/pagina').catch(() => null);
    if (respuesta?.ok) return { contenido: (await respuesta.json()) as Contenido, raiz: '/', conectada: true };
  }
  return { contenido: contenidoInicial, raiz: '' };
}

void leerDatos().then((datos) => {
  const raiz = document.getElementById('raiz')!;
  const app = <StrictMode><App {...datos} /></StrictMode>;
  // En producción el HTML ya viene generado; en desarrollo la raíz está vacía
  if (raiz.firstElementChild) hydrateRoot(raiz, app);
  else createRoot(raiz).render(app);
});
