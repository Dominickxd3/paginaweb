// Web pública: genera el HTML con lo publicado en el panel. Si la API no responde, usa la última versión buena.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const aqui = dirname(fileURLToPath(import.meta.url));
if (existsSync(join(aqui, '.env'))) process.loadEnvFile(join(aqui, '.env'));
const API = process.env.URL_API ?? 'http://127.0.0.1:4000';
const DOMINIO = (process.env.DOMINIO ?? '').replace(/\/$/, '');
const VIGENCIA = 30_000;

const tipos = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
const politica = [
  "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", 'font-src https://fonts.gstatic.com', "img-src 'self' data:",
  "connect-src 'self'", 'frame-src https://www.google.com', "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join('; ');
const seguridad = { 'content-security-policy': politica, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=()' };

const escapar = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const pedirApi = (ruta, opciones = {}) => fetch(API + ruta, { ...opciones, signal: AbortSignal.timeout(4000) });

export async function crearServidor({ cache = join(aqui, '.cache') } = {}) {
  const { contenidoInicial, generar, seoDe } = await import(pathToFileURL(join(aqui, 'dist-ssr/entry-server.js')).href);
  // En subpáginas las rutas relativas no sirven
  const plantilla = (await readFile(join(aqui, 'dist-ssr/plantilla.html'), 'utf8')).replaceAll('="./', '="/');
  const estaticos = resolve(aqui, 'dist');
  const copia = join(cache, 'contenido.json');

  let actual = null;
  let pendiente = null;
  const paginas = new Map();

  async function traer() {
    try {
      const r = await pedirApi('/api/v1/publico/pagina');
      if (!r.ok) throw new Error(`la API respondió ${r.status}`);
      const texto = await r.text();
      if (texto !== actual?.texto) {
        paginas.clear();
        await mkdir(cache, { recursive: true });
        await writeFile(copia, texto);
      }
      actual = { texto, contenido: JSON.parse(texto), vence: Date.now() + VIGENCIA };
    } catch (e) {
      console.error(`No se pudo leer el contenido (${e.message}). Se muestra la última versión.`);
      if (!actual) {
        const texto = await readFile(copia, 'utf8').catch(() => JSON.stringify(contenidoInicial));
        actual = { texto, contenido: JSON.parse(texto) };
      }
      actual.vence = Date.now() + 5_000;
    }
  }
  /** Con una versión en memoria nadie espera: se responde con ella y se renueva por detrás. */
  async function leer() {
    if (!actual || actual.vence < Date.now()) {
      pendiente ??= traer().finally(() => { pendiente = null; });
      if (!actual) await pendiente;
    }
    return actual.contenido;
  }

  function dibujar(contenido, ruta, categoria) {
    const datos = { contenido, categoria, raiz: '/', conectada: true };
    const seo = seoDe(contenido, categoria);
    const completa = (r) => (r.startsWith('http') ? r : `${DOMINIO}/${r.replace(/^\//, '')}`);
    const html = plantilla
      .replace(/<title>.*?<\/title>/, () => `<title>${escapar(seo.titulo)}</title>${DOMINIO ? `\n  <link rel="canonical" href="${DOMINIO}${ruta}">` : ''}`)
      .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + escapar(seo.descripcion))
      .replace(/(<meta property="og:title" content=")[^"]*/, (_, a) => a + escapar(seo.titulo))
      .replace(/(<meta property="og:description" content=")[^"]*/, (_, a) => a + escapar(seo.descripcion))
      .replace(/(<meta property="og:image" content=")[^"]*/, (_, a) => a + escapar(completa(seo.imagen.src)))
      .replace('<!--app-->', () => generar(datos))
      .replace('</body>', () => `<script type="application/json" id="datos">${JSON.stringify(datos).replace(/</g, '\\u003c')}</script>\n</body>`);
    return { html: Buffer.from(html), etag: `"${createHash('sha256').update(html).digest('base64url').slice(0, 27)}"` };
  }

  function responder(solicitud, respuesta, estado, tipo, cuerpo, cabeceras = {}) {
    const comprime = /text|json|javascript|svg|xml/.test(tipo) && cuerpo.length > 1024 && /\bgzip\b/.test(solicitud.headers['accept-encoding'] ?? '');
    if (cabeceras.etag && solicitud.headers['if-none-match'] === cabeceras.etag) return respuesta.writeHead(304, { ...seguridad, ...cabeceras }).end();
    const final = comprime ? gzipSync(cuerpo) : cuerpo;
    respuesta.writeHead(estado, { ...seguridad, 'content-type': tipo, 'content-length': final.length, vary: 'accept-encoding', ...(comprime && { 'content-encoding': 'gzip' }), ...cabeceras });
    respuesta.end(solicitud.method === 'HEAD' ? undefined : final);
  }
  const texto = (solicitud, respuesta, estado, mensaje, tipo = 'text/plain; charset=utf-8') => responder(solicitud, respuesta, estado, tipo, Buffer.from(mensaje));

  /** Las imágenes no cambian nunca, así que se guardan y sobreviven a una caída de la API. */
  async function imagen(solicitud, respuesta, ruta) {
    const eterna = { 'cache-control': 'public, max-age=31536000, immutable' };
    const archivo = join(cache, ruta);
    const guardada = await readFile(archivo).catch(() => null);
    if (guardada) return responder(solicitud, respuesta, 200, 'image/webp', guardada, eterna);
    const r = await pedirApi(ruta);
    if (!r.ok) return texto(solicitud, respuesta, 404, 'No existe');
    const datos = Buffer.from(await r.arrayBuffer());
    await mkdir(dirname(archivo), { recursive: true });
    await writeFile(archivo, datos);
    responder(solicitud, respuesta, 200, 'image/webp', datos, eterna);
  }

  async function pedido(solicitud, respuesta) {
    const partes = [];
    let largo = 0;
    for await (const p of solicitud) {
      largo += p.length;
      if (largo > 2048) return texto(solicitud, respuesta, 413, 'Muy largo');
      partes.push(p);
    }
    const r = await pedirApi('/api/v1/publico/pedidos', { method: 'POST', body: Buffer.concat(partes), headers: { 'content-type': 'application/json', 'x-forwarded-for': [solicitud.headers['x-forwarded-for'], solicitud.socket.remoteAddress].filter(Boolean).join(', ') } });
    respuesta.writeHead(r.status, seguridad).end();
  }

  async function atender(solicitud, respuesta) {
    const ruta = decodeURIComponent(new URL(solicitud.url, 'http://web').pathname);
    if (ruta === '/api/v1/publico/pedidos' && solicitud.method === 'POST') return pedido(solicitud, respuesta);
    if (!['GET', 'HEAD'].includes(solicitud.method)) return texto(solicitud, respuesta, 405, 'Método no permitido');
    if (ruta === '/salud/vivo') return texto(solicitud, respuesta, 200, 'bien');
    if (/^\/recursos\/[0-9a-f-]{36}\/\d{1,4}\.webp$/.test(ruta)) return imagen(solicitud, respuesta, ruta);
    if (ruta === '/robots.txt') return texto(solicitud, respuesta, 200, `User-agent: *\nAllow: /\n${DOMINIO ? `Sitemap: ${DOMINIO}/sitemap.xml\n` : ''}`);

    const contenido = await leer();
    if (ruta === '/sitemap.xml' && DOMINIO) {
      const rutas = ['/', ...contenido.lineas.map((l) => `/productos/${l.clave}`)];
      return texto(solicitud, respuesta, 200, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rutas.map((r) => `<url><loc>${DOMINIO}${r}</loc></url>`).join('')}</urlset>`, 'application/xml; charset=utf-8');
    }
    const categoria = /^\/productos\/([a-z]+)$/.exec(ruta)?.[1];
    if (ruta === '/' || contenido.lineas.some((l) => l.clave === categoria)) {
      let pagina = paginas.get(ruta);
      if (!pagina) paginas.set(ruta, (pagina = dibujar(contenido, ruta, categoria)));
      return responder(solicitud, respuesta, 200, 'text/html; charset=utf-8', pagina.html, { 'cache-control': 'public, max-age=60, stale-while-revalidate=60', etag: pagina.etag });
    }
    const archivo = resolve(estaticos, `.${ruta}`);
    if (archivo.startsWith(estaticos + sep) && extname(archivo) !== '.html' && tipos[extname(archivo)]) {
      const datos = await readFile(archivo).catch(() => null);
      if (datos) return responder(solicitud, respuesta, 200, tipos[extname(archivo)], datos, { 'cache-control': ruta.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=86400' });
    }
    texto(solicitud, respuesta, 404, '<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Página no encontrada | Grupo Pecuario</title><body style="font:1.1rem/1.6 sans-serif;margin:4rem auto;max-width:32rem;padding:0 1.5rem"><h1>Esta página no existe</h1><p><a href="/">Ir al inicio de Grupo Pecuario</a></p>', 'text/html; charset=utf-8');
  }

  return createServer((solicitud, respuesta) => {
    atender(solicitud, respuesta).catch((e) => {
      console.error(`${solicitud.method} ${solicitud.url}: ${e.message}`);
      if (!respuesta.headersSent) respuesta.writeHead(e instanceof URIError ? 400 : 502, seguridad);
      respuesta.end();
    });
  });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const puerto = Number(process.env.PUERTO_WEB ?? 3000);
  const direccion = process.env.DIRECCION_WEB ?? '127.0.0.1';
  const servidor = await crearServidor();
  servidor.listen(puerto, direccion, () => console.log(`Web lista en http://localhost:${puerto}`));
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { servidor.close(() => process.exit(0)); servidor.closeIdleConnections(); });
}
