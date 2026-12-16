import { definiciones, roles, type Permiso, type Tipo } from '@pecuario/contratos';
import { useQuery } from '@tanstack/react-query';
import { Button } from 'primereact/button';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { Dialog } from 'primereact/dialog';
import { Toast } from 'primereact/toast';
import { useEffect, useState } from 'react';
import { createBrowserRouter, NavLink, Outlet, RouterProvider, useLocation } from 'react-router';
import { consultas, leer, pedir, type Resumen } from './api';
import { bandeja, Carga, usePuede, useSesion } from './componentes/avisos';
import { Acceso, CambiarClave } from './paginas/Acceso';
import { Contenido } from './paginas/Contenido';
import { Auditoria, Multimedia, Pedidos, Usuarios } from './paginas/Gestion';
import { Inicio } from './paginas/Inicio';

const deContenido = (...tipos: Tipo[]) => tipos.map((t) => ({ a: `/contenido/${t}`, texto: definiciones[t].nombre }));
const menu: { titulo: string; permiso?: Permiso; enlaces: { a: string; texto: string; permiso?: Permiso }[] }[] = [
  { titulo: 'Web', enlaces: deContenido('pagina', 'linea', 'especial', 'marca', 'campana') },
  { titulo: 'Ventas', enlaces: [...deContenido('asesor', 'pedido'), { a: '/pedidos', texto: 'Pedidos', permiso: 'pedidos.ver' }] },
  { titulo: 'Empresa', enlaces: deContenido('contacto', 'apariencia', 'seo') },
  { titulo: 'Seguridad', enlaces: [{ a: '/usuarios', texto: 'Usuarios', permiso: 'usuarios.administrar' }, { a: '/auditoria', texto: 'Auditoría', permiso: 'auditoria.ver' }] },
];

function Estructura() {
  const { data: sesion } = useSesion();
  const puede = usePuede();
  const { pathname } = useLocation();
  const [abierto, setAbierto] = useState(false);
  const [clave, setClave] = useState(false);
  const inicio = useQuery(leer<{ pendientes: Resumen[] }>('/inicio'));
  const pendientes = inicio.data?.pendientes.length ?? 0;
  useEffect(() => { setAbierto(false); document.getElementById('principal')?.focus({ preventScroll: true }); scrollTo(0, 0); }, [pathname]);

  return (
    <div className="marco">
      <a className="saltar" href="#principal">Saltar al contenido</a>
      <aside className={`lateral${abierto ? ' lateral--abierto' : ''}`}>
        <div className="lateral__cabeza">
          <img src="/img/logo.svg" width="212" height="72" alt="Grupo Pecuario" />
          <Button className="lateral__menu" outlined size="small" label="Menú" aria-expanded={abierto} aria-controls="menu" onClick={() => setAbierto(!abierto)} />
        </div>
        <nav id="menu" aria-label="Principal" onKeyDown={(e) => { if (e.key === 'Escape') setAbierto(false); }}>
          <NavLink to="/" end>Por publicar{pendientes > 0 && <span className="cuenta" aria-label={`${pendientes} pendientes`}>{pendientes}</span>}</NavLink>
          <NavLink to="/multimedia">Imágenes</NavLink>
          {menu.map(({ titulo, enlaces }) => {
            const visibles = enlaces.filter((e) => !e.permiso || puede(e.permiso));
            return visibles.length > 0 && <div key={titulo}><h2>{titulo}</h2>{visibles.map((e) => <NavLink key={e.a} to={e.a}>{e.texto}</NavLink>)}</div>;
          })}
          <div className="lateral__cuenta">
            <p><strong>{sesion?.usuario.nombre}</strong><br />{sesion && roles[sesion.usuario.rol].nombre}</p>
            <Button text size="small" label="Cambiar clave" onClick={() => setClave(true)} />
            <Button text size="small" label="Salir" onClick={async () => { await pedir('POST', '/acceso/salir').catch(() => {}); consultas.clear(); consultas.setQueryData(['sesion'], null); }} />
          </div>
        </nav>
      </aside>
      <main id="principal" tabIndex={-1}><Outlet /></main>
      <Dialog visible={clave} onHide={() => setClave(false)} header="Cambiar clave" className="ventana-media" draggable={false}><CambiarClave alTerminar={() => setClave(false)} /></Dialog>
    </div>
  );
}

const rutas = createBrowserRouter([{
  element: <Estructura />,
  children: [
    { index: true, element: <Inicio /> },
    { path: 'contenido/:tipo/:id?', element: <Contenido /> },
    { path: 'multimedia', element: <Multimedia /> },
    { path: 'pedidos', element: <Pedidos /> },
    { path: 'usuarios', element: <Usuarios /> },
    { path: 'auditoria', element: <Auditoria /> },
    { path: '*', element: <p className="vacio">Esta página no existe. Elige una opción del menú.</p> },
  ],
}]);

export function Panel() {
  const { data: sesion, error, isPending } = useSesion();
  return (
    <>
      <Toast ref={bandeja} position="bottom-right" />
      <ConfirmDialog />
      {isPending || error ? <Carga error={error} que="el panel" /> : !sesion ? <Acceso /> : sesion.usuario.debeCambiarClave ? <CambiarClave obligatorio /> : <RouterProvider router={rutas} />}
    </>
  );
}
