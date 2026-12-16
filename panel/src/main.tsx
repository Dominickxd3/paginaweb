import { QueryClientProvider } from '@tanstack/react-query';
import { addLocale, PrimeReactProvider } from 'primereact/api';
import 'primereact/resources/themes/lara-light-blue/theme.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { consultas } from './api';
import './estilos.scss';
import { Panel } from './Panel';

addLocale('es', { emptyMessage: 'Sin opciones', emptyFilterMessage: 'Sin resultados', aria: { close: 'Cerrar', listLabel: 'Opciones', firstPageLabel: 'Primera página', lastPageLabel: 'Última página', nextPageLabel: 'Página siguiente', previousPageLabel: 'Página anterior', pageLabel: 'Página {page}', showPassword: 'Mostrar clave', hidePassword: 'Ocultar clave' } } as never);

createRoot(document.getElementById('raiz')!).render(
  <StrictMode><PrimeReactProvider value={{ locale: 'es' }}><QueryClientProvider client={consultas}><Panel /></QueryClientProvider></PrimeReactProvider></StrictMode>,
);
