import { QueryClient } from '@tanstack/react-query';
import type { Permiso, Problema, Rol } from '@pecuario/contratos';

export class ErrorApi extends Error {
  constructor(readonly estado: number, mensaje: string, readonly problemas: Problema[]) { super(mensaje); }
}
export interface Sesion { usuario: { id: string; nombre: string; correo: string; rol: Rol; debeCambiarClave: boolean }; permisos: Permiso[]; csrf: string; entorno: string }

export const consultas = new QueryClient({
  defaultOptions: { queries: { staleTime: 10_000, retry: (veces, e) => !(e instanceof ErrorApi && e.estado < 500) && veces < 2 } },
});

export async function pedir<T = void>(metodo: string, ruta: string, cuerpo?: unknown, marca?: string): Promise<T> {
  const csrf = consultas.getQueryData<Sesion | null>(['sesion'])?.csrf;
  const esArchivo = cuerpo instanceof FormData;
  let r: Response;
  try {
    r = await fetch(`/api/v1/admin${ruta}`, {
      method: metodo,
      headers: { ...(csrf && { 'x-csrf': csrf }), ...(marca && { 'if-match': marca }), ...(cuerpo !== undefined && !esArchivo && { 'content-type': 'application/json' }) },
      ...(cuerpo !== undefined && { body: esArchivo ? cuerpo : JSON.stringify(cuerpo) }),
    });
  } catch {
    throw new ErrorApi(0, 'No hay conexión con el servidor. Revisa que la API esté encendida.', []);
  }
  if (r.status === 204) return undefined as T;
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && !ruta.startsWith('/acceso')) consultas.setQueryData(['sesion'], null);
    throw new ErrorApi(r.status, datos.title ?? 'El servidor no respondió bien. Intenta de nuevo.', datos.problemas ?? []);
  }
  return datos as T;
}
export const leer = <T,>(ruta: string) => ({ queryKey: ruta.split('?'), queryFn: () => pedir<T>('GET', ruta) });
/** Tras un cambio, todo lo que muestra contenido se vuelve a pedir */
export const refrescar = () => consultas.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'sesion' });

export interface Resumen { id: string; tipo: string; clave: string; nombre: string; estado: 'borrador' | 'vista_previa' | 'publicado'; publicado: boolean; modificadoEn: string; autor: string | null; marca: string }
export interface Lista<T> { filas: T[]; total: number }

const formato = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Lima' });
export const cuando = (iso: string | null) => (iso ? formato.format(new Date(iso)) : 'Nunca');
