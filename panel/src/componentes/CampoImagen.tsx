import type { Foco, Imagen, Procedencia, UsoDeImagen } from '@pecuario/contratos';
import { procedencias } from '@pecuario/contratos';
import { useQuery } from '@tanstack/react-query';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { createContext, use, useState } from 'react';
import { leer, type Lista } from '../api';
import { Biblioteca, type Recurso } from './Biblioteca';
import { Marco } from './Formulario';

export interface ImagenesConocidas { [version: string]: Imagen }
/** Imágenes que el editor ya conoce; al elegir una nueva se agrega aquí para la vista previa */
export const Imagenes = createContext<{ imagenes: ImagenesConocidas; agregar: (version: string, imagen: Imagen) => void }>({ imagenes: {}, agregar: () => {} });

export const aImagen = (r: Recurso): Imagen => ({ src: `/recursos/${r.versionId}/${r.ancho}.webp`, ancho: r.ancho, alto: r.alto, alt: r.textoAlternativo });

function Enfoque({ imagen, etiqueta, foco, alCambiar }: { imagen: Imagen; etiqueta: string; foco?: Foco; alCambiar: (f?: Foco) => void }) {
  const f = foco ?? { x: 50, y: 50 };
  const deslizar = (eje: 'x' | 'y', nombre: string) => (
    <label>{nombre}<input type="range" min={0} max={100} value={f[eje]} onChange={(e) => alCambiar({ ...f, [eje]: Number(e.target.value) })} /></label>
  );
  return (
    <div className="enfoque">
      <h3>{etiqueta}</h3>
      <div className="enfoque__foto" onClick={(e) => { const c = e.currentTarget.getBoundingClientRect(); alCambiar({ x: Math.round(((e.clientX - c.left) / c.width) * 100), y: Math.round(((e.clientY - c.top) / c.height) * 100) }); }}>
        <img src={imagen.src} alt="" /><span style={{ left: `${f.x}%`, top: `${f.y}%` }} />
      </div>
      {deslizar('x', 'Horizontal')}{deslizar('y', 'Vertical')}
      <Button type="button" text size="small" label="Quitar punto" disabled={!foco} onClick={() => alCambiar(undefined)} />
    </div>
  );
}

interface Props { id: string; etiqueta: string; ayuda?: string; error?: string; opcional?: boolean; real?: boolean; uso?: UsoDeImagen; bloqueado?: boolean; alCambiar: (uso?: UsoDeImagen) => void }

export function CampoImagen({ uso, real, bloqueado, alCambiar, ...marco }: Props) {
  const { imagenes, agregar } = use(Imagenes);
  const [ventana, setVentana] = useState<'elegir' | 'enfocar' | null>(null);
  const imagen = uso && imagenes[uso.recurso];
  const { data } = useQuery({ ...leer<Lista<Recurso>>('/recursos?tamano=100'), enabled: !!uso });
  const recurso = data?.filas.find((r) => r.versionId === uso?.recurso);
  const provisional = recurso && procedencias[recurso.procedencia as Procedencia].provisional;

  return (
    <Marco {...marco}>
      <div className="campo-imagen">
        {imagen ? <img src={imagen.src} alt={imagen.alt} /> : <span className="campo-imagen__nada">Sin imagen</span>}
        <div>
          <Button type="button" id={marco.id} outlined size="small" label={uso ? 'Cambiar imagen' : 'Elegir imagen'} disabled={bloqueado} onClick={() => setVentana('elegir')} />
          {uso && imagen && <Button type="button" text size="small" label="Punto que no se corta" disabled={bloqueado} onClick={() => setVentana('enfocar')} />}
          {uso && marco.opcional && <Button type="button" text size="small" severity="danger" label="Quitar" disabled={bloqueado} onClick={() => alCambiar(undefined)} />}
          {provisional && <small className="provisional">{real ? 'Es provisional: en la web final aquí solo se acepta una foto real.' : recurso.revisadoEn ? 'Provisional, ya aprobada.' : 'Provisional, falta aprobarla.'}</small>}
        </div>
      </div>
      <Dialog visible={ventana === 'elegir'} onHide={() => setVentana(null)} header="Elegir imagen" className="ventana-amplia" draggable={false}>
        <Biblioteca alElegir={(r) => { agregar(r.versionId, aImagen(r)); alCambiar({ recurso: r.versionId }); setVentana(null); }} />
      </Dialog>
      {uso && imagen && (
        <Dialog visible={ventana === 'enfocar'} onHide={() => setVentana(null)} header="Punto que no se corta" className="ventana-amplia" draggable={false} footer={<Button type="button" label="Listo" onClick={() => setVentana(null)} />}>
          <p>La web recorta la foto según la pantalla. Toca lo que siempre debe verse.</p>
          <div className="enfoques">
            <Enfoque imagen={imagen} etiqueta="Computadora" foco={uso.foco} alCambiar={(foco) => { const { foco: _, ...resto } = uso; alCambiar({ ...resto, ...(foco && { foco }) }); }} />
            <Enfoque imagen={imagen} etiqueta="Celular" foco={uso.focoCelular} alCambiar={(f) => { const { focoCelular: _, ...resto } = uso; alCambiar({ ...resto, ...(f && { focoCelular: f }) }); }} />
          </div>
        </Dialog>
      )}
    </Marco>
  );
}
