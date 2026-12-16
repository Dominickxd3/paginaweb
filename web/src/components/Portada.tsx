import { useRef } from 'react';
import { useContenido } from '../contenido/ContenidoContext';
import { useAvance } from '../hooks/useAvance';
import { BotonPedido } from './BotonPedido';
import { Foto } from './Foto';

export const ID_ACCION = 'portada-accion';

/** La portada queda fija mientras se baja: las manos llevan la carne a la caja. */
export function Portada() {
  const ref = useRef<HTMLElement>(null);
  useAvance(ref);
  const { titulo, texto, imagen, manos } = useContenido().pagina.portada;

  return (
    <section className="portada" id="inicio" ref={ref}>
      <div className="portada__fijo">
        <div className="ancho">
          <div className="portada__texto">
            <h1>{titulo}</h1>
            <p>{texto}</p>
            <BotonPedido id={ID_ACCION} />
          </div>
        </div>
        {/* Dos capas del mismo tamaño: el fondo y, si existe, lo que se mueve al bajar */}
        <div className="portada__foto">
          <div className="portada__escena">
            <Foto imagen={imagen} sizes="(max-width: 900px) 100vw, 60vw" loading="eager" fetchPriority="high" />
            {manos && <Foto imagen={manos} className="portada__manos" sizes="(max-width: 900px) 100vw, 60vw" loading="eager" fetchPriority="high" alt="" />}
          </div>
          {/* La curva repite la órbita roja del logo: vertical en computadora y horizontal en celular */}
          <svg className="portada__curva" viewBox="0 0 200 1000" preserveAspectRatio="none" aria-hidden="true">
            <path className="portada__cielo" d="M-2 0H190C40 250-10 640 60 1000H-2Z" />
            <path className="portada__orbita" d="M190 0C40 250-10 640 60 1000H74C18 640 62 250 190 0Z" />
          </svg>
          <svg className="portada__curva portada__curva--celular" viewBox="0 0 1440 200" preserveAspectRatio="none" aria-hidden="true">
            <path className="portada__cielo" d="M0-2H1440V30C1000-10 420 40 0 190Z" />
            <path className="portada__orbita" d="M1440 30C1000-10 420 40 0 190V170C420 26 1000-18 1440 30Z" />
          </svg>
        </div>
      </div>
    </section>
  );
}
