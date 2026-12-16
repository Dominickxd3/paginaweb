import { useContenido } from '../contenido/ContenidoContext';
import { Foto } from './Foto';
import { Revelar } from './Revelar';

export function Nosotros() {
  const { titulo, parrafos, imagen } = useContenido().pagina.nosotros;
  return (
    <section className="nosotros" id="nosotros">
      <Revelar className="ancho nosotros__fila">
        <div className="nosotros__foto"><Foto imagen={imagen} sizes="(max-width: 900px) 100vw, 45vw" /></div>
        <div className="nosotros__texto">
          <h2>{titulo}</h2>
          {parrafos.map(({ texto }, i) => <p key={i}>{texto}</p>)}
        </div>
      </Revelar>
    </section>
  );
}
