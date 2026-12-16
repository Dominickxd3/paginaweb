import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { leerConfiguracion, raizApi } from '../compartido/configuracion';
import { cargarInicial, prepararBase } from './instalar';

async function preparar() {
  const archivo = resolve(raizApi, '.env');
  if (!existsSync(archivo)) {
    writeFileSync(archivo, readFileSync(resolve(raizApi, '.env.ejemplo'), 'utf8').replace(/^CLAVE_CIFRADO=$/m, `CLAVE_CIFRADO=${randomBytes(32).toString('hex')}`), { mode: 0o600 });
    console.log('Se creó api/.env');
  }
  const c = leerConfiguracion();
  console.log(`Base ${c.BD_NOMBRE}: ${await prepararBase(c)} migraciones aplicadas.`);
  console.log((await cargarInicial(c)) ? 'Se cargó el contenido actual de la web.' : 'El contenido ya estaba cargado.');
}
preparar().then(() => process.exit(0), (e: unknown) => { console.error(e); process.exit(1); });
