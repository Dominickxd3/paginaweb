import { useContenido } from '../contenido/ContenidoContext';
import { Foto } from './Foto';

// La cinta son dos mitades iguales: al avanzar una mitad vuelve al inicio sin que se note el salto.
// Cada mitad debe ser más ancha que la columna de la página, así que con pocas marcas se repiten más.
const MARCAS_POR_MITAD = 10;

export function Marcas() {
  const { marcas, pagina } = useContenido();
  if (!marcas.length) return null;
  const copias = 2 * Math.ceil(MARCAS_POR_MITAD / marcas.length);
  return (
    <section className="marcas" id="marcas" aria-labelledby="marcas-titulo">
      <div className="ancho">
        <h2 id="marcas-titulo">{pagina.marcas.titulo}</h2>
        <div className="marcas__ventana">
          <div className="marcas__cinta">
            {Array.from({ length: copias }, (_, copia) => (
              <ul key={copia} aria-hidden={copia > 0 || undefined}>
                {marcas.map(({ clave, nombre, imagen, ancho }) => (
                  <li key={clave}><Foto imagen={{ ...imagen, ancho, alto: 80 }} sizes={`${ancho}px`} loading="eager" alt={copia ? '' : nombre} /></li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
