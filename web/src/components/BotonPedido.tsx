import { usePedido } from '../pedido/PedidoContext';

export function BotonPedido({ id, className = 'boton boton--grande' }: { id?: string; className?: string }) {
  const { abrirPedido } = usePedido();
  return <button type="button" id={id} className={className} aria-haspopup="dialog" onClick={() => abrirPedido()}>Hacer pedido</button>;
}
