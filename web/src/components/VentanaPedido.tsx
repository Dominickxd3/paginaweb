import { Dialog } from 'primereact/dialog';
import { useContenido } from '../contenido/ContenidoContext';
import { asesorDe, claveDeAsesor, enlaceDePedido, lugares } from '../pedido/pedido';
import { usePedido } from '../pedido/PedidoContext';
import { Foto } from './Foto';
import { Selector } from './Selector';

/** El pedido no ocupa lugar en la página: se abre desde los botones "Hacer pedido" y desde los productos especiales. */
export function VentanaPedido() {
  const contenido = useContenido();
  const { pedido, abierto, codigo, cambiar, cerrarPedido, registrar } = usePedido();
  const clave = claveDeAsesor(contenido, pedido);
  const asesor = asesorDe(contenido, clave);
  const negocios = contenido.pedido.negocios.map((n) => n.nombre);
  const productos = contenido.pedido.productos.map((p) => p.nombre);

  return (
    <Dialog visible={abierto} onHide={cerrarPedido} header="Tu pedido" className="pedido" maskClassName="pedido__velo" modal dismissableMask draggable={false} resizable={false} ariaCloseIconLabel="Cerrar">
      <div className="pedido__frase">
        Tengo <Selector id="pedido-negocio" etiqueta="Tipo de negocio" valor={pedido.negocio} opciones={negocios} alCambiar={(negocio) => cambiar({ negocio })} />{' '}
        en <Selector id="pedido-lugar" etiqueta="Ubicación" valor={pedido.lugar} opciones={lugares} alCambiar={(lugar) => cambiar({ lugar })} />{' '}
        y necesito <Selector id="pedido-producto" etiqueta="Producto" valor={pedido.producto} opciones={productos} alCambiar={(producto) => cambiar({ producto })} />
      </div>
      <div className="pedido__asesor" key={clave} aria-live="polite">
        <Foto imagen={asesor.imagen} sizes="56px" alt="" />
        <p>Te atiende <strong>{asesor.nombre}</strong><br />{asesor.area}</p>
      </div>
      <a className="boton boton--grande" href={enlaceDePedido(contenido, pedido, codigo)} target="_blank" rel="noopener" onClick={() => registrar({ origen: 'pedido', negocio: pedido.negocio, ubicacion: pedido.lugar, producto: pedido.producto, asesor: clave })}>Pedir por WhatsApp</a>
    </Dialog>
  );
}
