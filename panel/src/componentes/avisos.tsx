import type { Permiso } from '@pecuario/contratos';
import { useQuery } from '@tanstack/react-query';
import { confirmDialog } from 'primereact/confirmdialog';
import type { Toast } from 'primereact/toast';
import { createRef, useState, type ReactNode } from 'react';
import { ErrorApi, pedir, type Resumen, type Sesion } from '../api';

export const bandeja = createRef<Toast>();
export const avisar = (texto: string) => bandeja.current?.show({ severity: 'success', summary: texto, life: 4000 });
export function avisarError(e: unknown) {
  const error = e instanceof ErrorApi ? e : new ErrorApi(0, 'Ocurrió un error inesperado.', []);
  bandeja.current?.show({ severity: 'error', summary: error.message, detail: error.problemas.slice(0, 4).map((p) => p.mensaje).join('\n'), life: 10_000 });
}
/** Ejecuta una acción del servidor y muestra el resultado */
export function useAccion() {
  const [ocupado, setOcupado] = useState(false);
  const hacer = async (tarea: () => Promise<unknown>, listo?: string) => {
    setOcupado(true);
    try { await tarea(); if (listo) avisar(listo); return true; } catch (e) { avisarError(e); return false; } finally { setOcupado(false); }
  };
  return { ocupado, hacer };
}
export const confirmar = (titulo: string, texto: string, accion: string) =>
  new Promise<boolean>((si) => confirmDialog({ header: titulo, message: texto, acceptLabel: accion, rejectLabel: 'Cancelar', defaultFocus: 'reject', draggable: false, accept: () => si(true), reject: () => si(false), onHide: () => si(false) }));

export const useSesion = () => useQuery<Sesion | null>({ queryKey: ['sesion'], queryFn: () => pedir<Sesion>('GET', '/sesion').catch((e: unknown) => { if (e instanceof ErrorApi && e.estado === 401) return null; throw e; }), staleTime: 60_000 });
export function usePuede() {
  const { data } = useSesion();
  return (permiso: Permiso) => data?.permisos.includes(permiso) ?? false;
}

const estados = { borrador: 'Borrador', vista_previa: 'En revisión', publicado: 'Publicado' };
export const Estado = ({ de }: { de: Resumen['estado'] }) => <span className={`estado estado--${de}`}>{estados[de]}</span>;

export function Encabezado({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return <header className="encabezado"><div><h1>{titulo}</h1>{texto && <p>{texto}</p>}</div>{children && <div className="acciones">{children}</div>}</header>;
}
export function Carga({ error, que }: { error: unknown; que: string }) {
  return error ? <p className="vacio" role="alert">{error instanceof Error ? error.message : 'No se pudo cargar.'}</p> : <p className="vacio" role="status">Cargando {que}…</p>;
}
