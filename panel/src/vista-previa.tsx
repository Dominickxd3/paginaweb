import type { Animal, Contenido } from '@pecuario/contratos';
import { createRoot } from 'react-dom/client';
import { App } from '../../web/src/App';
import '../../web/src/styles/main.scss';

// Dibuja la web real con los borradores que le envía el editor, en la misma dirección del panel
const raiz = createRoot(document.getElementById('raiz')!);
let vista = '';
addEventListener('message', (e: MessageEvent<{ contenido?: Contenido; seccion?: string; categoria?: Animal }>) => {
  if (e.origin !== location.origin || !e.data.contenido) return;
  raiz.render(<App key={e.data.categoria} contenido={e.data.contenido} categoria={e.data.categoria} raiz="/" />);
  const { seccion } = e.data;
  if (seccion && seccion !== vista) {
    vista = seccion;
    // scrollIntoView movería también la página del editor
    setTimeout(() => {
      const destino = seccion === 'pie' ? document.querySelector('footer') : document.getElementById(seccion);
      if (destino) scrollTo({ top: destino.getBoundingClientRect().top + scrollY - 80, behavior: 'instant' });
    }, 300);
  }
});
parent.postMessage('vista-lista', location.origin);
