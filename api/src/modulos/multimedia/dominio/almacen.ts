/** Dónde se guardan los archivos. Hoy es una carpeta; un servicio compatible con S3 solo debe cumplir este contrato. */
export abstract class Almacen {
  abstract guardar(clave: string, datos: Buffer): Promise<void>;
  abstract leer(clave: string): Promise<Buffer | null>;
  abstract borrar(prefijo: string): Promise<void>;
}
