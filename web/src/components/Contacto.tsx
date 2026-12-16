import { useContenido } from '../contenido/ContenidoContext';
import { enlaceWhatsApp, primerNombre } from '../pedido/pedido';
import { usePedido } from '../pedido/PedidoContext';
import { Foto } from './Foto';
import { Icono } from './Icono';
import { Revelar } from './Revelar';

export function Contacto() {
  const { asesores, pagina } = useContenido();
  const { registrar } = usePedido();
  return (
    <section className="contacto" id="contacto">
      <div className="ancho">
        <h2>{pagina.contacto.titulo}</h2>
        <ul className="asesores">
          {asesores.map((asesor) => (
            <Revelar como="li" key={asesor.clave}>
              <div className="asesores__retrato"><Foto imagen={asesor.imagen} sizes="20rem" alt="" /></div>
              <h3>{asesor.nombre}</h3>
              <p>{asesor.area}</p>
              <a className="boton boton--claro" href={enlaceWhatsApp(asesor.whatsapp)} target="_blank" rel="noopener" aria-label={`Escribir a ${asesor.nombre} por WhatsApp`} onClick={() => registrar({ origen: 'asesor', asesor: asesor.clave })}><Icono nombre="whatsapp" /><span>Escribir a <span>{primerNombre(asesor)}</span></span></a>
            </Revelar>
          ))}
        </ul>
      </div>
    </section>
  );
}
