import { useId, useState } from 'react';
import { useDatosDePagina } from '../contenido/ContenidoContext';
import { mapas, type Animal, type Mapa } from '../data/mapas';
import { enlaceWhatsApp, mensajeDeCorte } from '../pedido/pedido';
import { usePedido } from '../pedido/PedidoContext';
import { Foto } from './Foto';
import { Revelar } from './Revelar';

interface PropsAnimal {
  animal: Animal;
  activo: string;
  /** Los cortes ocultos en el panel tampoco se dibujan */
  cortes: string[];
  alElegir: (corte: string) => void;
}

/** Dibujo con zonas que se pueden tocar. Los botones de al lado hacen lo mismo con teclado y lector de pantalla. */
function DibujoAnimal({ animal, activo, cortes, alElegir }: PropsAnimal) {
  const recorte = useId();
  const mapa: Mapa = mapas[animal];
  return (
    <svg className="mapa__dibujo" viewBox="45 40 820 505" aria-hidden="true">
      <clipPath id={recorte}><path d={mapa.silueta} /></clipPath>
      <path className="mapa__fondo" d={mapa.fondo} />
      <path className="mapa__cuerpo" d={mapa.silueta} />
      <g clipPath={`url(#${recorte})`}>
        {Object.entries(mapa.zonas).filter(([clave]) => cortes.includes(clave)).map(([clave, trazo]) => (
          <path key={clave} className={`mapa__zona${clave === activo ? ' mapa__zona--activa' : ''}`} d={trazo} onClick={() => alElegir(clave)} />
        ))}
      </g>
      <path className="mapa__contorno" d={mapa.silueta} pathLength="1" />
      {mapa.lineas.map((trazo) => <path key={trazo} className="mapa__contorno" d={trazo} pathLength="1" />)}
      {mapa.detalles?.map((trazo) => <path key={trazo} className="mapa__detalle" d={trazo} />)}
    </svg>
  );
}

export function MapaDeCortes() {
  const { contenido: { lineas, empresa }, categoria } = useDatosDePagina();
  const { codigo, registrar } = usePedido();
  const [animal, setAnimal] = useState<Animal>(categoria ?? lineas[0]!.clave);
  const [elegidos, setElegidos] = useState<Partial<Record<Animal, string>>>({});

  const linea = lineas.find(({ clave }) => clave === animal) ?? lineas[0]!;
  const corte = linea.cortes.find(({ clave }) => clave === elegidos[animal]) ?? linea.cortes[0]!;
  const elegir = (clave: string) => setElegidos((previos) => ({ ...previos, [animal]: clave }));

  return (
    <div className="mapa">
      <Revelar className="vitrina">
        <div className="vitrina__fila" role="group" aria-label="Tipo de carne">
          {lineas.map(({ clave, nombre, imagen }) => (
            <button key={clave} type="button" aria-pressed={clave === animal} onClick={() => setAnimal(clave)}>
              <Foto imagen={imagen} sizes="(max-width: 900px) 50vw, 25vw" alt="" />
              <span>{nombre}</span>
            </button>
          ))}
        </div>
      </Revelar>

      <Revelar className="mapa__fila">
        <div className="mapa__animal">
          <p className="mapa__ayuda">Toca una parte para ver el corte</p>
          <DibujoAnimal key={animal} animal={animal} activo={corte.clave} cortes={linea.cortes.map((c) => c.clave)} alElegir={elegir} />
          <div className="mapa__lista" role="group" aria-label={`Cortes: ${linea.nombre}`}>
            {linea.cortes.map(({ clave, nombre }) => (
              <button key={clave} type="button" aria-pressed={clave === corte.clave} onClick={() => elegir(clave)}>{nombre}</button>
            ))}
          </div>
        </div>

        <article className="mapa__corte">
          <div className="mapa__foto">
            <Foto key={corte.imagen.src} imagen={corte.imagen} sizes="(max-width: 900px) 100vw, 40vw" />
          </div>
          <div aria-live="polite">
            <h3>{corte.nombre}</h3>
            <p>{corte.zona}</p>
          </div>
          <a className="boton boton--grande" href={enlaceWhatsApp(empresa.whatsapp, mensajeDeCorte(corte.nombre, linea.nombre, codigo))} target="_blank" rel="noopener" onClick={() => registrar({ origen: 'corte', producto: `${corte.nombre} (${linea.nombre})` })}>
            Pedir {corte.nombre.toLowerCase()}
          </a>
        </article>
      </Revelar>
    </div>
  );
}
