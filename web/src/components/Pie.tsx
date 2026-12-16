import { useEffect, useState } from 'react';
import { useDatosDePagina } from '../contenido/ContenidoContext';
import { enlaceWhatsApp } from '../pedido/pedido';
import { Icono } from './Icono';

/** 51970630528 → +51 970 630 528 */
const legible = (numero: string) => `+${numero.slice(0, 2)} ${numero.slice(2).replace(/(\d{3})(?=\d)/g, '$1 ')}`.replaceAll(' ', '\u00a0');

const nombres = { facebook: 'Facebook', tiktok: 'TikTok', instagram: 'Instagram' };

export function Pie() {
  const { contenido: { empresa }, raiz } = useDatosDePagina();
  const lugar = encodeURIComponent(empresa.busquedaEnMapa);
  const redes = (['facebook', 'tiktok', 'instagram'] as const).filter((r) => empresa[r]);
  // El HTML se genera al compilar: el año se corrige al abrir la página
  const [anio, setAnio] = useState(2026);
  useEffect(() => setAnio(new Date().getFullYear()), []);

  return (
    <footer className="pie">
      <div className="ancho pie__fila">
        <address className="pie__datos">
          <img src={`${raiz}img/logo.svg`} width="212" height="72" loading="lazy" alt="Grupo Pecuario" />
          <div>
            <h2>Escríbenos</h2>
            <a href={enlaceWhatsApp(empresa.whatsapp)} target="_blank" rel="noopener"><Icono nombre="whatsapp" /><span>WhatsApp {legible(empresa.whatsapp)}</span></a>
            <a href={`mailto:${empresa.correo}`}><Icono nombre="correo" /><span>{empresa.correo}</span></a>
          </div>
          {redes.length > 0 && (
            <div>
              <h2>Síguenos</h2>
              <ul>
                {redes.map((red) => <li key={red}><a href={empresa[red]} target="_blank" rel="noopener"><Icono nombre={red} /><span>{nombres[red]}</span></a></li>)}
              </ul>
            </div>
          )}
          <div>
            <h2>Visítanos</h2>
            <p>{empresa.razonSocial}<br />{empresa.direccion}, {empresa.distrito}</p>
            <a className="boton pie__llegar" href={`https://www.google.com/maps/dir/?api=1&destination=${lugar}`} target="_blank" rel="noopener"><Icono nombre="ubicacion" />Cómo llegar</a>
          </div>
        </address>
        <iframe className="pie__mapa" src={`https://www.google.com/maps?q=${lugar}&z=16&hl=es&output=embed`} title={`Mapa de Grupo Pecuario en ${empresa.direccion}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
      </div>
      <div className="pie__derechos">
        <p className="ancho">© {anio} {empresa.razonSocial} Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}
