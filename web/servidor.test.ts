import { contenidoInicial } from '@pecuario/contratos/src/inicial';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';

const escuchar = (s: Server) => new Promise<string>((ok) => s.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${(s.address() as AddressInfo).port}`)));
const id = '3f0c1f2e-6b1c-4d62-9a52-0d8d5a3c9e11';
let api: Server; let web: Server; let url: string; let cache: string;

// Necesita la web compilada: «npm run build» antes de «npm test»
const compilada = existsSync(join(import.meta.dirname, 'dist-ssr/entry-server.js'));
beforeAll(async () => {
  if (!compilada) return;
  api = createServer((q, r) => {
    if (q.url === '/api/v1/publico/pagina') r.end(JSON.stringify({ ...contenidoInicial, seo: { ...contenidoInicial.seo, titulo: '</script><script>alert(1)</script>' } }));
    else if (q.url === `/recursos/${id}/480.webp`) r.end('foto');
    else r.writeHead(404).end();
  });
  process.env.URL_API = await escuchar(api);
  process.env.DOMINIO = 'https://ejemplo.test';
  cache = await mkdtemp(join(tmpdir(), 'pecuario-web-'));
  const { crearServidor } = (await import('./servidor.mjs' as string)) as { crearServidor(o: { cache: string }): Promise<Server> };
  web = await crearServidor({ cache });
  url = await escuchar(web);
});
afterAll(async () => { web?.close(); api?.close(); if (cache) await rm(cache, { recursive: true, force: true }); });

it.runIf(compilada)('entrega el contenido de la API y sigue en pie si esta se cae', async () => {
  const inicio = await fetch(url);
  const html = await inicio.text();
  expect(html).toContain(contenidoInicial.pagina.portada.titulo);
  expect(html).not.toContain('<script>alert(1)');
  expect(inicio.headers.get('content-security-policy')).toContain("script-src 'self'");
  expect((await fetch(url, { headers: { 'if-none-match': inicio.headers.get('etag')! } })).status).toBe(304);

  const res = await (await fetch(`${url}/productos/res`)).text();
  expect(res).toContain('<title>Cortes de res | Grupo Pecuario</title>');
  expect(res).toContain('<link rel="canonical" href="https://ejemplo.test/productos/res">');
  expect((await fetch(`${url}/productos/pescado`)).status).toBe(404);
  expect((await fetch(`${url}/..%2f..%2fpackage.json`)).status).toBe(404);
  expect((await fetch(`${url}/api/v1/admin/inicio`)).status).toBe(404);
  expect(await (await fetch(`${url}/recursos/${id}/480.webp`)).text()).toBe('foto');

  api.closeAllConnections();
  await new Promise((ok) => api.close(ok));
  expect((await fetch(url)).status).toBe(200);
  expect(await (await fetch(`${url}/recursos/${id}/480.webp`)).text()).toBe('foto');
});
