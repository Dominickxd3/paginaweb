import { permisos, puede, roles, type Permiso, type Rol } from '../compartido/contratos';
import { codigoEn, pasoActual } from '../modulos/identidad/dominio/totp';
import { Cliente, levantar, ORIGEN } from './ayuda';

let s: Awaited<ReturnType<typeof levantar>>;
let admin: Awaited<ReturnType<typeof s.entrar>>;
beforeAll(async () => { s = await levantar(); admin = await s.entrar('administrador'); });
afterAll(() => s.terminar());

describe('acceso', () => {
  it('sin sesión no se entra', async () => {
    expect((await new Cliente(s.app).pedir('GET', '/admin/inicio')).estado).toBe(401);
  });
  it('la clave sola no basta: falta el doble factor', async () => {
    const c = new Cliente(s.app);
    const r = await c.pedir('POST', '/admin/acceso', { correo: admin.correo, clave: admin.clave });
    expect(r.estado).toBe(200);
    expect(r.cuerpo.configurar).toBeNull();
    expect(String(r.cabeceras['set-cookie'])).toMatch(/HttpOnly.*SameSite=Strict/);
    expect((await c.pedir('GET', '/admin/inicio')).estado).toBe(401);
    expect((await c.pedir('POST', '/admin/acceso/doble-factor', { codigo: '000000' })).estado).toBe(401);
    // El código del momento ya se gastó al configurar
    expect((await c.pedir('POST', '/admin/acceso/doble-factor', { codigo: codigoEn(admin.secreto, pasoActual() - 1) })).estado).toBe(401);
  });
  it('un código de recuperación sirve una sola vez', async () => {
    const entrar = async () => {
      const c = new Cliente(s.app);
      await c.pedir('POST', '/admin/acceso', { correo: admin.correo, clave: admin.clave });
      return (await c.pedir('POST', '/admin/acceso/doble-factor', { codigo: admin.codigos[0] })).estado;
    };
    expect(await entrar()).toBe(200);
    expect(await entrar()).toBe(401);
  });
  it('con la clave temporal solo se puede cambiar la clave', async () => {
    const nuevo = (await admin.cliente.pedir('POST', '/admin/usuarios', { correo: 'nueva@prueba.pe', nombre: 'Nueva Persona', rol: 'editor' })).cuerpo;
    const c = new Cliente(s.app);
    const r = await c.pedir('POST', '/admin/acceso', { correo: 'nueva@prueba.pe', clave: nuevo.claveTemporal });
    await c.pedir('POST', '/admin/acceso/doble-factor', { codigo: codigoEn(r.cuerpo.configurar.secreto, pasoActual()) });
    expect((await c.pedir('GET', '/admin/sesion')).cuerpo.usuario.debeCambiarClave).toBe(true);
    expect((await c.pedir('GET', '/admin/inicio')).estado).toBe(403);
  });
  it('cinco claves malas bloquean la cuenta', async () => {
    const otro = await s.entrar('analista', 'bloqueo@prueba.pe');
    const c = new Cliente(s.app);
    for (let i = 0; i < 5; i++) expect((await c.pedir('POST', '/admin/acceso', { correo: otro.correo, clave: 'incorrecta' })).estado).toBe(401);
    expect((await c.pedir('POST', '/admin/acceso', { correo: otro.correo, clave: otro.clave })).estado).toBe(401);
  });
  it('rechaza solicitudes de otra página o sin token', async () => {
    const datos = { correo: 'x@prueba.pe', nombre: 'Equis', rol: 'editor' };
    expect((await admin.cliente.pedir('POST', '/admin/usuarios', datos, { origin: 'https://malo.example' })).estado).toBe(403);
    expect((await admin.cliente.pedir('POST', '/admin/usuarios', datos, { origin: ORIGEN, 'x-csrf': 'otro' })).estado).toBe(403);
  });
  it('salir cierra la sesión en el servidor', async () => {
    const u = await s.entrar('analista', 'salida@prueba.pe');
    const cookie = u.cliente.cookie;
    expect((await u.cliente.pedir('POST', '/admin/acceso/salir')).estado).toBe(204);
    u.cliente.cookie = cookie;
    expect((await u.cliente.pedir('GET', '/admin/sesion')).estado).toBe(401);
  });
});

describe('roles', () => {
  const nadie = '3f0c1f2e-6b1c-4d62-9a52-0d8d5a3c9e11';
  // Una operación por permiso. Con permiso responde cualquier cosa menos 401 o 403.
  const rutas: Record<Permiso, [string, string, unknown?][]> = {
    'contenido.ver': [['GET', '/admin/inicio'], ['GET', '/admin/contenidos?tipo=asesor'], ['GET', '/admin/recursos'], ['GET', '/admin/vista-previa']],
    'contenido.editar': [['POST', '/admin/contenidos', {}], ['PATCH', `/admin/contenidos/${nadie}`, {}], ['DELETE', `/admin/contenidos/${nadie}/borrador`], ['POST', '/admin/recursos', {}], ['POST', `/admin/recursos/${nadie}/versiones`, {}], ['DELETE', `/admin/recursos/${nadie}`]],
    'contenido.publicar': [['POST', '/admin/publicaciones', {}], ['POST', `/admin/contenidos/${nadie}/retirar`], ['POST', `/admin/contenidos/${nadie}/versiones/1/restaurar`], ['POST', `/admin/contenidos/${nadie}/devolver`]],
    'multimedia.revisar': [['POST', `/admin/recursos/${nadie}/aprobar`]],
    'pedidos.ver': [['GET', '/admin/pedidos'], ['GET', '/admin/pedidos/resumen']],
    'pedidos.confirmar': [['PATCH', `/admin/pedidos/${nadie}`, {}]],
    'usuarios.administrar': [['GET', '/admin/usuarios'], ['POST', '/admin/usuarios', {}], ['PATCH', `/admin/usuarios/${nadie}`, {}], ['POST', `/admin/usuarios/${nadie}/restablecer`]],
    'auditoria.ver': [['GET', '/admin/auditoria']],
  };
  it.each(Object.keys(roles) as Rol[])('%s no excede sus permisos', async (rol) => {
    const { cliente } = await s.entrar(rol, `rol-${rol}@prueba.pe`);
    for (const permiso of Object.keys(permisos) as Permiso[]) for (const [metodo, ruta, cuerpo] of rutas[permiso]) {
      const { estado } = await cliente.pedir(metodo as 'GET', ruta, cuerpo);
      const contexto = `${rol} ${metodo} ${ruta} → ${estado}`;
      if (puede(rol, permiso)) { expect([contexto, [401, 403].includes(estado)]).toEqual([contexto, false]); expect([contexto, estado < 500]).toEqual([contexto, true]); }
      else expect([contexto, estado]).toEqual([contexto, 403]);
    }
  });
  it('cambiar el rol cierra las sesiones de esa persona', async () => {
    const u = await s.entrar('editor', 'cambio@prueba.pe');
    expect((await admin.cliente.pedir('PATCH', `/admin/usuarios/${u.id}`, { nombre: 'Cambio', rol: 'analista', activo: true })).estado).toBe(204);
    expect((await u.cliente.pedir('GET', '/admin/sesion')).estado).toBe(401);
  });
  it('no permite quedarse sin administradores', async () => {
    const lista = (await admin.cliente.pedir('GET', '/admin/usuarios')).cuerpo as { id: string; rol: string; correo: string }[];
    for (const u of lista.filter((x) => x.rol === 'administrador' && x.id !== admin.id)) await admin.cliente.pedir('PATCH', `/admin/usuarios/${u.id}`, { nombre: 'Otro', rol: 'editor', activo: true });
    expect((await admin.cliente.pedir('PATCH', `/admin/usuarios/${admin.id}`, { nombre: 'Yo', rol: 'editor', activo: true })).estado).toBe(409);
    expect((await admin.cliente.pedir('GET', '/admin/sesion')).estado).toBe(200);
  });
});
