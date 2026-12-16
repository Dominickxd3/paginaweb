import { Button } from 'primereact/button';
import { Sidebar } from 'primereact/sidebar';
import { useState } from 'react';
import { useDatosDePagina, useEnlaceDeSeccion } from '../contenido/ContenidoContext';
import { useSeccionActiva } from '../hooks/useSeccionActiva';
import { BotonPedido } from './BotonPedido';

export function Cabecera() {
  const [abierto, setAbierto] = useState(false);
  const activa = useSeccionActiva();
  const { contenido, raiz, categoria } = useDatosDePagina();
  const enlaceA = useEnlaceDeSeccion();

  const cerrar = () => {
    setAbierto(false);
    document.querySelector<HTMLButtonElement>('.cabecera__menu')?.focus({ preventScroll: true });
  };
  const enlaces = contenido.pagina.secciones.filter((s) => s.visible && s.menu).map(({ id, menu }) => (
    <a key={id} href={enlaceA(id)} aria-current={activa === id ? 'true' : undefined} onClick={abierto ? cerrar : undefined}>{menu}</a>
  ));

  return (
    <header className="cabecera">
      <div className="ancho cabecera__fila">
        <a className="cabecera__logo" href={categoria ? '/' : '#inicio'}><img src={`${raiz}img/logo.svg`} width="212" height="72" alt="Grupo Pecuario, inicio" /></a>
        <nav className="cabecera__nav" aria-label="Principal">{enlaces}</nav>
        <BotonPedido className="boton cabecera__pedido" />
        <Button className="cabecera__menu" label="Menú" aria-haspopup="dialog" aria-expanded={abierto} onClick={() => setAbierto(true)} />
      </div>
      <Sidebar visible={abierto} onHide={cerrar} position="right" className="menu-lateral" blockScroll={false} ariaCloseLabel="Cerrar menú" aria-label="Menú">
        <nav aria-label="Principal">{enlaces}</nav>
      </Sidebar>
    </header>
  );
}
