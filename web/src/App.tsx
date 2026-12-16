import type { ClaveSeccion } from '@pecuario/contratos/src/contenido';
import { contenidoInicial } from '@pecuario/contratos/src/inicial';
import { PrimeReactProvider, addLocale } from 'primereact/api';
import { useLayoutEffect, type ComponentType } from 'react';
import { Aviso } from './components/Aviso';
import { BarraPedido } from './components/BarraPedido';
import { Cabecera } from './components/Cabecera';
import { Cadena } from './components/Cadena';
import { Contacto } from './components/Contacto';
import { Marcas } from './components/Marcas';
import { Nosotros } from './components/Nosotros';
import { Pie } from './components/Pie';
import { Portada } from './components/Portada';
import { Productos } from './components/Productos';
import { Provincia } from './components/Provincia';
import { VentanaPedido } from './components/VentanaPedido';
import { ContenidoProvider, type DatosDePagina } from './contenido/ContenidoContext';
import { PedidoProvider } from './pedido/PedidoContext';

addLocale('es', { emptyMessage: 'Sin opciones', aria: { listLabel: 'Opciones', close: 'Cerrar' } });

// useLayoutEffect avisa al generar el HTML en el servidor, donde no hace falta
const useEfectoInicial = typeof window === 'undefined' ? () => {} : useLayoutEffect;

const secciones: Record<ClaveSeccion, ComponentType> = { productos: Productos, cadena: Cadena, provincia: Provincia, nosotros: Nosotros, contacto: Contacto, marcas: Marcas };

export function App(datos: DatosDePagina) {
  const { contenido: { apariencia, pagina }, categoria } = datos;
  // Sin JavaScript no existe .anima y todo el contenido se ve desde el inicio
  useEfectoInicial(() => {
    document.documentElement.classList.add('anima');
  }, []);
  const base = contenidoInicial.apariencia;
  const colores = [['azul', apariencia.azul, base.azul], ['azul-noche', apariencia.azulNoche, base.azulNoche], ['rojo', apariencia.rojo, base.rojo]].filter(([, color, original]) => color !== original);

  return (
    <PrimeReactProvider value={{ locale: 'es' }}>
      <ContenidoProvider datos={datos}>
        <PedidoProvider>
          {colores.length > 0 && <style>{`:root{${colores.map(([nombre, color]) => `--${nombre}:${color}`).join(';')}}`}</style>}
          <a className="saltar" href="#contenido">Saltar al contenido</a>
          <Aviso />
          <Cabecera />
          <main id="contenido">
            {categoria
              ? <><Productos /><Contacto /></>
              : <><Portada />{pagina.secciones.filter((s) => s.visible).map(({ id }) => { const Seccion = secciones[id]; return <Seccion key={id} />; })}</>}
          </main>
          <Pie />
          <BarraPedido />
          <VentanaPedido />
        </PedidoProvider>
      </ContenidoProvider>
    </PrimeReactProvider>
  );
}
