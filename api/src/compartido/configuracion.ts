import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';

/** Carpeta api/, tanto al ejecutar dist/ como desde las pruebas */
export const raizApi = resolve(__dirname, '../../../..');
export const raizProyecto = resolve(raizApi, '..');

const esquema = z.object({
  ENTORNO: z.enum(['desarrollo', 'pruebas', 'produccion']).default('desarrollo'),
  PUERTO: z.coerce.number().default(4000),
  DIRECCION: z.string().default('127.0.0.1'),
  ORIGEN_PANEL: z.url().default('http://localhost:4000'),
  BD_SERVIDOR: z.string().default('localhost\\SQLEXPRESS'),
  BD_PUERTO: z.coerce.number().default(1433),
  BD_NOMBRE: z.string().regex(/^\w+$/).default('GrupoPecuarioWeb'),
  /** Vacío: usa la cuenta de Windows */
  BD_USUARIO: z.string().default(''),
  BD_CLAVE: z.string().default(''),
  BD_CONFIAR_CERTIFICADO: z.enum(['si', 'no']).default('no'),
  CLAVE_CIFRADO: z.string().regex(/^[0-9a-f]{64}$/, 'debe tener 64 caracteres hexadecimales; «npm run preparar» la genera'),
  CARPETA_ARCHIVOS: z.string().default('almacen'),
});
export type Entorno = z.infer<typeof esquema>;
export type Configuracion = Entorno;
export const CONFIGURACION = Symbol('configuracion');

export function leerConfiguracion(): Configuracion {
  const archivo = resolve(raizApi, '.env');
  if (existsSync(archivo)) process.loadEnvFile(archivo);
  const r = esquema.safeParse(process.env);
  if (!r.success) throw new Error(`Configuración incompleta en api/.env:\n${r.error.issues.map((i) => `- ${i.path.join('.')}: ${i.message}`).join('\n')}`);
  if (r.data.ENTORNO === 'produccion' && !r.data.ORIGEN_PANEL.startsWith('https://')) throw new Error('En producción, ORIGEN_PANEL debe empezar con https://');
  return { ...r.data, CARPETA_ARCHIVOS: resolve(raizApi, r.data.CARPETA_ARCHIVOS) };
}
