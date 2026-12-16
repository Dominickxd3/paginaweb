import { useContenido } from '../contenido/ContenidoContext';

/** Franja con los avisos vigentes. La API ya los filtra por fecha. */
export function Aviso() {
  const { campanas } = useContenido();
  if (!campanas.length) return null;
  return (
    <aside className="aviso" aria-label="Avisos">
      {campanas.map(({ clave, texto, enlace, enlaceTexto }) => (
        <p className="ancho" key={clave}>{texto}{enlace && enlaceTexto && <> <a href={enlace} {...(enlace.startsWith('https') && { target: '_blank', rel: 'noopener' })}>{enlaceTexto}</a></>}</p>
      ))}
    </aside>
  );
}
