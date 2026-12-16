// Genera dist/index.html con el contenido inicial y guarda la plantilla que usa servidor.mjs.
import { readFile, writeFile } from 'node:fs/promises';

const { contenidoInicial, generar } = await import('../dist-ssr/entry-server.js');
const ruta = new URL('../dist/index.html', import.meta.url);
const plantilla = (await readFile(ruta, 'utf8'))
  .replace(/<script type="module" crossorigin/g, '<script defer')
  .replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"');
if (!plantilla.includes('<!--app-->')) throw new Error('Falta la marca <!--app--> en index.html');

await writeFile(new URL('../dist-ssr/plantilla.html', import.meta.url), plantilla);
const html = plantilla.replace('<!--app-->', () => generar({ contenido: contenidoInicial, raiz: '' }));
await writeFile(ruta, html);
console.log(`dist/index.html listo (${Math.round(html.length / 1024)} KB)`);
