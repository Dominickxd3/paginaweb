import sharp from 'sharp';
import { BaseDeDatos } from '../compartido/base-de-datos';
import { contenidoInicial } from '../compartido/contratos';
import { Contenidos } from '../modulos/contenido/aplicacion/contenidos';
import { Cliente, levantar } from './ayuda';

let s: Awaited<ReturnType<typeof levantar>>;
let publicador: Cliente;
let editor: Cliente;
let comercial: Cliente;
let visitante: Cliente;
beforeAll(async () => {
  s = await levantar();
  publicador = (await s.entrar('publicador')).cliente;
  editor = (await s.entrar('editor')).cliente;
  comercial = (await s.entrar('comercial')).cliente;
  visitante = new Cliente(s.app);
});
afterAll(() => s.terminar());

const pagina = async () => (await visitante.pedir('GET', '/publico/pagina')).cuerpo as typeof contenidoInicial;
const primero = async (tipo: string, clave: string) => {
  const lista = (await editor.pedir('GET', `/admin/contenidos?tipo=${tipo}`)).cuerpo as { id: string; clave: string }[];
  return (await editor.pedir('GET', `/admin/contenidos/${lista.find((e) => e.clave === clave)!.id}`)).cuerpo;
};
const guardar = (e: { id: string; marca: string }, datos: unknown, c = editor) => c.pedir('PATCH', `/admin/contenidos/${e.id}`, datos, { 'if-match': e.marca });
const publicar = (...e: { id: string; marca: string }[]) => publicador.pedir('POST', '/admin/publicaciones', { elementos: e.map(({ id, marca }) => ({ id, marca })), nota: 'Prueba' });
const foto = (color: string, ancho = 1200) => sharp({ create: { width: ancho, height: 600, channels: 3, background: color } }).png().toBuffer();

it('la carga inicial entrega los mismos textos y datos que la web', async () => {
  const sinFotos = (v: unknown): unknown => JSON.parse(JSON.stringify(v, (k, x) => (['imagen', 'manos'].includes(k) ? (x as { alt: string }).alt : x)));
  expect(sinFotos(await pagina())).toEqual(sinFotos(contenidoInicial));
  expect((await pagina()).pagina.cadena.pasos[2]!.imagen.foco).toEqual({ x: 92, y: 50 });
});

it('un texto se publica sin recompilar y se puede restaurar', async () => {
  const e = await primero('pagina', 'inicio');
  const original = e.datos.portada.titulo;
  e.datos.portada.titulo = 'Título de prueba';
  const guardado = (await guardar(e, e.datos)).cuerpo;
  expect(guardado.estado).toBe('borrador');
  expect((await pagina()).pagina.portada.titulo).toBe(original);

  expect((await editor.pedir('POST', '/admin/publicaciones', { elementos: [guardado] })).estado).toBe(403);
  expect((await publicar(guardado)).estado).toBe(204);
  expect((await pagina()).pagina.portada.titulo).toBe('Título de prueba');

  const versiones = (await editor.pedir('GET', `/admin/contenidos/${e.id}/versiones`)).cuerpo as { numero: number; estado: string }[];
  expect(versiones.map((v) => [v.numero, v.estado])).toEqual([[2, 'publicado'], [1, 'archivado']]);
  expect((await publicador.pedir('POST', `/admin/contenidos/${e.id}/versiones/1/restaurar`)).estado).toBe(204);
  expect((await publicar(await primero('pagina', 'inicio'))).estado).toBe(204);
  expect((await pagina()).pagina.portada.titulo).toBe(original);
});

it('dos personas no se pisan los cambios', async () => {
  const e = await primero('seo', 'seo');
  const [a, b] = await Promise.all([guardar(e, { ...e.datos, titulo: 'Uno' }), guardar(e, { ...e.datos, titulo: 'Dos' })]);
  expect([a.estado, b.estado].sort()).toEqual([200, 412]);
  // Publicar algo que cambió después de revisarlo tampoco se permite
  expect((await publicar(e)).estado).toBe(412);
  expect((await editor.pedir('DELETE', `/admin/contenidos/${e.id}/borrador`)).estado).toBe(204);
});

it('explica qué campo está mal', async () => {
  const e = await primero('asesor', 'horeca');
  const r = await guardar(e, { ...e.datos, whatsapp: '123', nombre: '' });
  expect(r.estado).toBe(422);
  expect(r.cuerpo.problemas.map((p: { ruta: string }) => p.ruta)).toEqual(['nombre', 'whatsapp']);
});

it('no se retira un asesor que tiene negocios a su cargo', async () => {
  const e = await primero('asesor', 'online');
  const r = await publicador.pedir('POST', `/admin/contenidos/${e.id}/retirar`);
  expect(r.estado).toBe(422);
  expect(r.cuerpo.problemas[0].mensaje).toContain('un puesto de mercado');
  expect((await pagina()).asesores).toHaveLength(4);
});

it('un asesor nuevo y sus reglas salen juntos', async () => {
  const modelo = await primero('asesor', 'online');
  const { cuerpo: { id } } = await editor.pedir('POST', '/admin/contenidos', { tipo: 'asesor', datos: { ...modelo.datos, nombre: 'Ana Prueba', whatsapp: '51999999999', orden: 50 } });
  const asesor = (await editor.pedir('GET', `/admin/contenidos/${id}`)).cuerpo;
  const reglas = await primero('pedido', 'pedido');
  reglas.datos.asesorProvincia = 'ana-prueba';
  const conReglas = (await guardar(reglas, reglas.datos)).cuerpo;
  expect((await publicar(conReglas)).estado).toBe(422);
  expect((await publicar(conReglas, asesor)).estado).toBe(204);
  expect((await pagina()).pedido.asesorProvincia).toBe('ana-prueba');
});

describe('imágenes', () => {
  it('las sube limpias, con varios tamaños, y solo son públicas al publicarse', async () => {
    const r = await editor.archivo('/admin/recursos', await foto('#aa3333'), { nombre: 'Foto de prueba', textoAlternativo: 'Un fondo rojo', procedencia: 'corporativa' });
    expect(r.estado).toBe(201);
    const marca = await primero('marca', 'alliz');
    const guardado = (await guardar(marca, { ...marca.datos, imagen: { recurso: r.cuerpo.versionId } })).cuerpo;
    const ruta = `/recursos/${r.cuerpo.versionId}/480.webp`;
    expect((await visitante.pedir('GET', ruta)).estado).toBe(404);
    expect((await editor.pedir('GET', ruta)).estado).toBe(200);
    expect((await publicar(guardado)).estado).toBe(204);
    const publica = await visitante.pedir('GET', ruta);
    expect(publica.estado).toBe(200);
    expect(await sharp(publica.cuerpo as Buffer).metadata()).toMatchObject({ format: 'webp', width: 480 });
    expect((await pagina()).marcas.find((m) => m.clave === 'alliz')!.imagen).toMatchObject({ ancho: 1200, alto: 600, alt: 'Un fondo rojo' });
    expect((await editor.pedir('DELETE', `/admin/recursos/${r.cuerpo.id}`)).estado).toBe(409);

    const cambio = await editor.archivo(`/admin/recursos/${r.cuerpo.id}/versiones`, await foto('#3333aa', 800));
    expect(cambio.cuerpo.cambiados).toEqual(['Alliz']);
    expect((await pagina()).marcas.find((m) => m.clave === 'alliz')!.imagen.ancho).toBe(1200);
    expect((await publicar(await primero('marca', 'alliz'))).estado).toBe(204);
    expect((await pagina()).marcas.find((m) => m.clave === 'alliz')!.imagen.ancho).toBe(800);
  });
  it('rechaza lo que no es una foto, aunque diga serlo', async () => {
    const ficha = { nombre: 'x', textoAlternativo: 'x', procedencia: 'corporativa' };
    for (const datos of [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><script>1</script></svg>'), Buffer.from('MZ esto no es una foto')]) expect((await editor.archivo('/admin/recursos', datos, ficha)).estado).toBe(422);
    expect((await editor.archivo('/admin/recursos', Buffer.alloc(16 * 1024 * 1024), ficha)).estado).toBe(413);
  });
  it('no entrega archivos fuera de su carpeta', async () => {
    for (const ruta of ['/recursos/..%2f..%2f.env/1.webp', '/recursos/3f0c1f2e-6b1c-4d62-9a52-0d8d5a3c9e11/..%2f.env']) expect((await editor.pedir('GET', ruta)).estado).toBe(404);
  });
});

describe('pedidos', () => {
  it('los cuenta sin datos personales y el área comercial confirma la venta', async () => {
    const bien = { codigo: 'GP-7K4M', origen: 'pedido', negocio: 'un hotel', ubicacion: 'Lima', producto: 'cortes de res', asesor: 'horeca' };
    expect((await visitante.pedir('POST', '/publico/pedidos', bien)).estado).toBe(204);
    expect((await visitante.pedir('POST', '/publico/pedidos', { codigo: 'GP-7K4N', origen: 'corte', producto: 'Entraña fina (Res)' })).estado).toBe(204);
    expect((await visitante.pedir('POST', '/publico/pedidos', { ...bien, producto: 'algo inventado' })).estado).toBe(422);
    expect((await visitante.pedir('POST', '/publico/pedidos', { ...bien, telefono: '999999999' })).estado).toBe(422);
    const lista = (await comercial.pedir('GET', '/admin/pedidos?buscar=7K4M')).cuerpo;
    expect(lista).toMatchObject({ total: 1, filas: [{ codigo: 'GP-7K4M', asesor: 'Alexandra Román', estado: 'iniciado' }] });
    expect((await comercial.pedir('PATCH', `/admin/pedidos/${lista.filas[0].id}`, { estado: 'vendido' })).estado).toBe(204);
    const resumen = (await comercial.pedir('GET', '/admin/pedidos/resumen?dias=7')).cuerpo;
    expect(resumen.porDia[0].cantidad).toBe(2);
    expect(resumen.estado).toEqual(expect.arrayContaining([{ nombre: 'vendido', cantidad: 1 }]));
  });
});

it('la auditoría registra los cambios y nadie puede alterarla', async () => {
  const bd = s.app.get(BaseDeDatos);
  expect((await bd.consultar<{ n: number }>(`SELECT COUNT(*) AS n FROM auditoria.Registro WHERE Accion = 'contenido.publicar'`))[0]!.n).toBeGreaterThan(3);
  await expect(bd.consultar(`DELETE FROM auditoria.Registro`)).rejects.toThrow(/no se puede/);
  await expect(bd.consultar(`UPDATE auditoria.Registro SET Resumen = 'x'`)).rejects.toThrow(/no se puede/);
});

it('en producción no salen imágenes provisionales sin aprobar, ni aprobadas donde se muestra la empresa', async () => {
  const [res, asesor] = [await primero('linea', 'res'), await primero('asesor', 'horeca')];
  (s.configuracion as { ENTORNO: string }).ENTORNO = 'produccion';
  try {
    const contenidos = s.app.get(Contenidos);
    const autor = { usuarioId: null };
    const guardado = await contenidos.guardar(res.id, res.datos, res.marca, autor);
    await expect(contenidos.publicar([guardado], '', autor)).rejects.toMatchObject({ estado: 422, problemas: expect.arrayContaining([expect.objectContaining({ mensaje: expect.stringContaining('falta aprobarla') })]) });

    const conFicticia = await contenidos.guardar(asesor.id, { ...asesor.datos, imagen: { recurso: res.datos.imagen.recurso } }, asesor.marca, autor);
    await expect(contenidos.publicar([conFicticia], '', autor)).rejects.toMatchObject({ problemas: [expect.objectContaining({ mensaje: expect.stringContaining('Usa una foto real') })] });
  } finally { (s.configuracion as { ENTORNO: string }).ENTORNO = 'pruebas'; }
});
