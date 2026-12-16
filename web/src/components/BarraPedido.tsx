import { useEffect, useState } from 'react';
import { BotonPedido } from './BotonPedido';
import { ID_ACCION } from './Portada';

/** Botón fijo en celular. Se oculta mientras el botón de la portada está a la vista. */
export function BarraPedido() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const boton = document.getElementById(ID_ACCION);
    if (!boton) { setVisible(true); return; }
    const vigia = new IntersectionObserver(([entrada]) => setVisible(!entrada?.isIntersecting));
    vigia.observe(boton);
    return () => vigia.disconnect();
  }, []);
  return (
    <div className={`barra-pedido${visible ? ' barra-pedido--visible' : ''}`}>
      <BotonPedido />
    </div>
  );
}
