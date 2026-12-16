import { Inject, Injectable } from '@nestjs/common';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { CONFIGURACION, type Configuracion } from '../../../compartido/configuracion';
import { Almacen } from '../dominio/almacen';

@Injectable()
export class AlmacenEnDisco extends Almacen {
  constructor(@Inject(CONFIGURACION) private readonly configuracion: Configuracion) { super(); }

  private ruta(clave: string) {
    const raiz = this.configuracion.CARPETA_ARCHIVOS;
    const ruta = resolve(raiz, clave);
    if (!ruta.startsWith(raiz + sep)) throw new Error('Clave de archivo no válida');
    return ruta;
  }
  async guardar(clave: string, datos: Buffer) {
    const ruta = this.ruta(clave);
    await mkdir(dirname(ruta), { recursive: true });
    await writeFile(ruta, datos);
  }
  async leer(clave: string) { return readFile(this.ruta(clave)).catch(() => null); }
  async borrar(prefijo: string) { await rm(this.ruta(prefijo), { recursive: true, force: true }); }
}
