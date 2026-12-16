import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useDatosDePagina } from '../contenido/ContenidoContext';
import { nuevoCodigo, pedidoInicial, type Pedido } from './pedido';

interface Intencion { origen: 'pedido' | 'corte' | 'asesor' | 'provincia'; negocio?: string; ubicacion?: string; producto?: string; asesor?: string }

interface ValorPedido {
  pedido: Pedido;
  abierto: boolean;
  /** Solo si el panel pide añadirlo al mensaje */
  codigo?: string;
  cambiar: (cambio: Partial<Pedido>) => void;
  /** Abre la ventana del pedido; puede llevar ya elegido el producto */
  abrirPedido: (cambio?: Partial<Pedido>) => void;
  cerrarPedido: () => void;
  /** Cuenta que se abrió WhatsApp, sin datos de la persona. Si falla, el pedido sigue igual. */
  registrar: (intencion: Intencion) => void;
}

const Contexto = createContext<ValorPedido | null>(null);

export function PedidoProvider({ children }: { children: ReactNode }) {
  const { contenido, conectada } = useDatosDePagina();
  const [pedido, setPedido] = useState(() => pedidoInicial(contenido));
  const [abierto, setAbierto] = useState(false);
  const [codigo, setCodigo] = useState('');
  useEffect(() => setCodigo(nuevoCodigo()), []);

  const cambiar = useCallback((cambio: Partial<Pedido>) => setPedido((previo) => ({ ...previo, ...cambio })), []);
  const abrirPedido = useCallback((cambio?: Partial<Pedido>) => {
    if (cambio) cambiar(cambio);
    setAbierto(true);
  }, [cambiar]);
  const cerrarPedido = useCallback(() => setAbierto(false), []);
  const registrar = useCallback((intencion: Intencion) => {
    if (!conectada || !codigo) return;
    void fetch('/api/v1/publico/pedidos', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codigo, ...intencion }) }).catch(() => {});
    // El enlace se abre con el código actual; el siguiente pedido lleva otro
    setTimeout(() => setCodigo(nuevoCodigo()), 500);
  }, [conectada, codigo]);

  const visible = contenido.pedido.codigoEnMensaje && conectada && codigo ? codigo : undefined;
  const valor = useMemo(() => ({ pedido, abierto, codigo: visible, cambiar, abrirPedido, cerrarPedido, registrar }), [pedido, abierto, visible, cambiar, abrirPedido, cerrarPedido, registrar]);
  return <Contexto value={valor}>{children}</Contexto>;
}

export function usePedido() {
  const valor = use(Contexto);
  if (!valor) throw new Error('usePedido necesita estar dentro de PedidoProvider');
  return valor;
}
