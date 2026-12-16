import sharp from 'sharp';
import { ErrorDeNegocio } from '../../../compartido/errores';

const ANCHOS = [480, 960, 1600];
const ANCHO_MAXIMO = 2400;
const FORMATOS = ['jpeg', 'png', 'webp', 'heif'];

export interface ImagenProcesada { ancho: number; alto: number; variantes: { ancho: number; datos: Buffer }[] }

/** Vuelve a codificar la imagen: comprueba su contenido real y elimina los metadatos, como la ubicación. */
export async function procesarImagen(datos: Buffer): Promise<ImagenProcesada> {
  try {
    const origen = sharp(datos, { limitInputPixels: 50_000_000, failOn: 'error' });
    const { format } = await origen.metadata();
    if (!format || !FORMATOS.includes(format)) throw new Error('formato');
    const { data, info } = await origen.autoOrient().resize({ width: ANCHO_MAXIMO, withoutEnlargement: true }).toColourspace('srgb').png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true });
    const anchos = [...ANCHOS.filter((a) => a < info.width * 0.9), info.width];
    const variantes = await Promise.all(anchos.map(async (ancho) => ({ ancho, datos: await sharp(data).resize({ width: ancho }).webp({ quality: 82 }).toBuffer() })));
    return { ancho: info.width, alto: info.height, variantes };
  } catch {
    throw new ErrorDeNegocio(422, 'No se pudo leer la imagen. Usa un archivo JPG, PNG, WebP o AVIF en buen estado.', [{ ruta: 'archivo', mensaje: 'Imagen no válida' }]);
  }
}
