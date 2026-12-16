import { useContenido } from '../contenido/ContenidoContext';
import { Foto } from './Foto';
import { Revelar } from './Revelar';

export function Cadena() {
  const { titulo, pasos } = useContenido().pagina.cadena;
  return (
    <section className="cadena" id="cadena">
      <div className="ancho">
        <h2>{titulo}</h2>
        <div className="cadena__recorrido">
          <Revelar className="cadena__ruta">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 70C30 56 60 28 100 12" vectorEffect="non-scaling-stroke" />
            </svg>
          </Revelar>
          <ol>
            {pasos.map((paso, i) => (
              <Revelar como="li" key={i}>
                <div className="cadena__marco"><Foto imagen={paso.imagen} sizes="(max-width: 900px) 100vw, 40vw" /></div>
                <h3>{paso.titulo}</h3>
                <p>{paso.texto}</p>
              </Revelar>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
