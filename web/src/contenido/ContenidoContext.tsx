import type { Animal, Contenido } from '@pecuario/contratos/src/contenido';
import { createContext, use, type ReactNode } from 'react';

export interface DatosDePagina {
  contenido: Contenido;
  /** Página de una sola línea, como /productos/res */
  categoria?: Animal;
  /** Se antepone a los archivos propios: vacío al abrir dist/ con doble clic, «/» en el servidor */
  raiz: string;
  /** Hay una API que cuenta los pedidos */
  conectada?: boolean;
}

const Contexto = createContext<DatosDePagina | null>(null);
export function ContenidoProvider({ datos, children }: { datos: DatosDePagina; children: ReactNode }) {
  return <Contexto value={datos}>{children}</Contexto>;
}
export function useDatosDePagina() {
  const datos = use(Contexto);
  if (!datos) throw new Error('Falta ContenidoProvider');
  return datos;
}
export const useContenido = () => useDatosDePagina().contenido;

/** Las secciones se enlazan con #; desde la página de una línea hay que volver antes al inicio. */
export function useEnlaceDeSeccion() {
  const { categoria } = useDatosDePagina();
  return (id: string) => `${categoria ? '/' : ''}#${id}`;
}
