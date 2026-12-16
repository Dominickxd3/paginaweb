import { useDatosDePagina } from '../contenido/ContenidoContext';
import { usePedido } from '../pedido/PedidoContext';
import { Foto } from './Foto';
import { MapaDeCortes } from './MapaDeCortes';
import { Revelar } from './Revelar';
import { tituloDeLinea } from '../contenido/titulos';

export function Productos() {
  const { contenido, categoria } = useDatosDePagina();
  const { abrirPedido } = usePedido();
  return (
    <section className="productos" id="productos">
      <div className="ancho">
        {categoria ? <h1 className="productos__titulo">{tituloDeLinea(contenido, categoria)}</h1> : <h2>{contenido.pagina.productos.titulo}</h2>}
        <MapaDeCortes />
        <div className="especiales">
          {contenido.especiales.map(({ clave, nombre, detalle, imagen, producto, accion }) => (
            <Revelar como="article" className="especial" key={clave}>
              <div className="especial__foto"><Foto imagen={imagen} sizes="(max-width: 900px) 100vw, 33vw" /></div>
              <h3>{nombre}</h3>
              <p>{detalle}</p>
              <button type="button" className="enlace" onClick={() => abrirPedido({ producto })}>{accion}</button>
            </Revelar>
          ))}
        </div>
      </div>
    </section>
  );
}
