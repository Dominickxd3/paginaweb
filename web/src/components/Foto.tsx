import type { Imagen } from '@pecuario/contratos/src/contenido';
import type { CSSProperties, ImgHTMLAttributes } from 'react';
import { useDatosDePagina } from '../contenido/ContenidoContext';

interface Props extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'width' | 'height'> { imagen: Imagen }

const punto = ({ x, y }: { x: number; y: number }) => `${x}% ${y}%`;

/** Imagen administrable: elige el tamaño según la pantalla y respeta el punto que no debe cortarse. */
export function Foto({ imagen, alt = imagen.alt, sizes = '100vw', loading = 'lazy', ...resto }: Props) {
  const { raiz } = useDatosDePagina();
  const ruta = (r: string) => (r.startsWith('img/') ? raiz + r : r);
  const { foco, focoCelular } = imagen;
  const estilo = foco || focoCelular
    ? ({ objectPosition: 'var(--foco)', '--foco-amplio': foco && punto(foco), '--foco-celular': focoCelular && punto(focoCelular) } as CSSProperties)
    : undefined;
  return (
    <img
      src={ruta(imagen.src)}
      srcSet={imagen.srcSet?.split(', ').map(ruta).join(', ')}
      sizes={imagen.srcSet ? sizes : undefined}
      width={imagen.ancho}
      height={imagen.alto}
      loading={loading}
      alt={alt}
      style={estilo}
      {...resto}
    />
  );
}
