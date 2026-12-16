// Enciende juntas la API (con el panel) y la web pública. Se detienen con Ctrl+C.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('.', import.meta.url));
const piezas = [
  { nombre: 'api', carpeta: 'api', archivo: 'dist/api/src/principal.js' },
  { nombre: 'web', carpeta: 'web', archivo: 'servidor.mjs', necesita: 'dist-ssr/plantilla.html' },
];
for (const { carpeta, archivo, necesita = archivo } of piezas) {
  if (!existsSync(`${raiz}${carpeta}/${necesita}`)) { console.error('Falta compilar. Ejecuta: npm run compilar'); process.exit(1); }
}
if (!existsSync(`${raiz}api/.env`)) { console.error('Falta la configuración. Ejecuta: npm run preparar'); process.exit(1); }

const procesos = piezas.map(({ nombre, carpeta, archivo }) => {
  const p = spawn(process.execPath, [archivo], { cwd: `${raiz}${carpeta}`, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const salida of [p.stdout, p.stderr]) salida.on('data', (t) => process.stdout.write(String(t).replace(/^(?=.)/gm, `[${nombre}] `)));
  p.on('exit', (codigo) => { console.log(`[${nombre}] se detuvo`); detener(codigo ?? 0); });
  return p;
});
let deteniendo = false;
function detener(codigo) {
  if (deteniendo) return;
  deteniendo = true;
  process.exitCode = codigo;
  for (const p of procesos) p.kill();
}
process.on('SIGINT', () => detener(0));
process.on('SIGTERM', () => detener(0));
