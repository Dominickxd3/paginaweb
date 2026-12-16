import { contenidoInicial } from '@pecuario/contratos/src/inicial';
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from './App';
import type { DatosDePagina } from './contenido/ContenidoContext';
import { seoDe } from './contenido/titulos';

export { contenidoInicial, seoDe };
export const generar = (datos: DatosDePagina) => renderToString(<StrictMode><App {...datos} /></StrictMode>);
