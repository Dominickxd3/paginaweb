import { useContenido } from '../contenido/ContenidoContext';
import { asesorDe, enlaceWhatsApp, primerNombre } from '../pedido/pedido';
import { usePedido } from '../pedido/PedidoContext';
import { Foto } from './Foto';
import { Revelar } from './Revelar';

export function Provincia() {
  const contenido = useContenido();
  const { registrar } = usePedido();
  const { titulo, texto } = contenido.pagina.provincia;
  const asesor = asesorDe(contenido, contenido.pedido.asesorProvincia);
  const nombre = primerNombre(asesor);
  return (
    <section className="provincia" id="provincia" aria-labelledby="provincia-titulo">
      <Revelar className="ancho provincia__fila">
        <div className="provincia__foto"><Foto imagen={asesor.imagen} sizes="20rem" alt="" /></div>
        <div className="provincia__texto">
          <h2 id="provincia-titulo">{titulo}</h2>
          <p>{texto.replaceAll('{asesor}', asesor.nombre)}</p>
        </div>
        <a className="boton boton--grande" href={enlaceWhatsApp(asesor.whatsapp, `Hola, ${nombre}. Mi negocio está en provincia. ¿Me ayudas con una cotización?`)} target="_blank" rel="noopener" onClick={() => registrar({ origen: 'provincia', ubicacion: 'provincia', asesor: asesor.clave })}>Escribir a {nombre}</a>
      </Revelar>
    </section>
  );
}
