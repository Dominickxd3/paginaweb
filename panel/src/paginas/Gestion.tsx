import { nombresDeRol, roles, type Problema, type Rol } from '@pecuario/contratos';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Button } from 'primereact/button';
import { Column } from 'primereact/column';
import { DataTable } from 'primereact/datatable';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputSwitch } from 'primereact/inputswitch';
import { InputText } from 'primereact/inputtext';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { cuando, ErrorApi, leer, pedir, refrescar, type Lista } from '../api';
import { Biblioteca } from '../componentes/Biblioteca';
import { avisarError, Carga, confirmar, Encabezado, useAccion, usePuede, useSesion } from '../componentes/avisos';
import { Marco } from '../componentes/Formulario';

export function Multimedia() {
  const [consulta] = useSearchParams();
  return <><Encabezado titulo="Imágenes" texto="Reemplazar una imagen prepara borradores: la web cambia cuando los publicas." /><Biblioteca filtroInicial={consulta.get('filtro') === 'por-revisar' ? 'por-revisar' : 'todas'} /></>;
}

interface PedidoFila { id: string; codigo: string; origen: string; negocio: string | null; ubicacion: string | null; producto: string | null; asesor: string | null; estado: string; creadoEn: string }
interface Conteo { nombre: string; cantidad: number }
interface ResumenDePedidos { porDia: { dia: string; cantidad: number }[]; origen: Conteo[]; producto: Conteo[]; negocio: Conteo[]; estado: Conteo[] }
const origenes: Record<string, string> = { pedido: 'Hacer pedido', corte: 'Botón de un corte', asesor: 'Escribir a un asesor', provincia: 'Provincia' };
const estados = [{ label: 'Sin confirmar', value: 'iniciado' }, { label: 'Vendido', value: 'vendido' }, { label: 'No se vendió', value: 'no_vendido' }];
const periodos = [{ label: 'Últimos 7 días', value: 7 }, { label: 'Últimos 30 días', value: 30 }, { label: 'Últimos 90 días', value: 90 }];

function Ranking({ titulo, datos, nombres = {} }: { titulo: string; datos: Conteo[]; nombres?: Record<string, string> }) {
  const mayor = Math.max(1, ...datos.map((d) => d.cantidad));
  return (
    <section>
      <h2>{titulo}</h2>
      {datos.length === 0 ? <p>Sin datos en este periodo.</p> : <ul className="ranking">{datos.map((d) => <li key={d.nombre}><span>{nombres[d.nombre] ?? d.nombre}</span><strong>{d.cantidad}</strong><i style={{ width: `${(d.cantidad / mayor) * 100}%` }} /></li>)}</ul>}
    </section>
  );
}

export function Pedidos() {
  const puede = usePuede();
  const { hacer } = useAccion();
  const [dias, setDias] = useState(30);
  const [buscar, setBuscar] = useState('');
  const [pagina, setPagina] = useState(1);
  const resumen = useQuery({ ...leer<ResumenDePedidos>(`/pedidos/resumen?dias=${dias}`), placeholderData: keepPreviousData });
  const { data, error } = useQuery({ ...leer<Lista<PedidoFila>>(`/pedidos?${new URLSearchParams({ pagina: String(pagina), buscar })}`), placeholderData: keepPreviousData });
  const total = resumen.data?.porDia.reduce((s, d) => s + d.cantidad, 0) ?? 0;
  const vendidos = resumen.data?.estado.find((e) => e.nombre === 'vendido')?.cantidad ?? 0;
  return (
    <>
      <Encabezado titulo="Pedidos" texto="Cada vez que alguien abre WhatsApp desde la web. No prueba una venta: eso lo confirma el área comercial.">
        <Dropdown value={dias} options={periodos} aria-label="Periodo" onChange={(e) => setDias(e.value as number)} />
      </Encabezado>
      {resumen.data && (
        <div className="resumen">
          <p className="resumen__total"><strong>{total}</strong> {total === 1 ? 'pedido iniciado' : 'pedidos iniciados'}{vendidos > 0 && `, ${vendidos} con venta confirmada`}</p>
          {total > 0 && <div className="resumen__listas"><Ranking titulo="Qué piden" datos={resumen.data.producto} /><Ranking titulo="Tipo de negocio" datos={resumen.data.negocio} /><Ranking titulo="Desde dónde" datos={resumen.data.origen} nombres={origenes} /></div>}
        </div>
      )}
      <div className="barra"><span className="campo"><label htmlFor="buscar-pedido">Buscar código o producto</label><InputText id="buscar-pedido" type="search" value={buscar} onChange={(e) => { setBuscar(e.target.value); setPagina(1); }} /></span></div>
      {!data ? <Carga error={error} que="los pedidos" /> : (
        <DataTable value={data.filas} lazy paginator={data.total > 20} rows={20} first={(pagina - 1) * 20} totalRecords={data.total} onPage={(e) => setPagina((e.page ?? 0) + 1)} dataKey="id" emptyMessage={buscar ? 'Ningún pedido coincide.' : 'Todavía no hay pedidos. Aparecerán cuando alguien abra WhatsApp desde la web.'}>
          <Column header="Producto" body={(p: PedidoFila) => p.producto ?? 'Consulta directa'} />
          <Column header="Negocio" body={(p: PedidoFila) => [p.negocio, p.ubicacion && `en ${p.ubicacion}`].filter(Boolean).join(' ') || origenes[p.origen]} />
          <Column header="Asesor" body={(p: PedidoFila) => p.asesor ?? 'WhatsApp general'} />
          <Column header="Fecha" body={(p: PedidoFila) => cuando(p.creadoEn)} />
          <Column header="Código" field="codigo" />
          <Column header="Resultado" body={(p: PedidoFila) => <Dropdown value={p.estado} options={estados} disabled={!puede('pedidos.confirmar')} aria-label={`Resultado del pedido ${p.codigo}`} onChange={async (e) => { await hacer(() => pedir('PATCH', `/pedidos/${p.id}`, { estado: e.value }), 'Pedido actualizado'); await refrescar(); }} />} />
        </DataTable>
      )}
    </>
  );
}

interface UsuarioFila { id: string; correo: string; nombre: string; rol: Rol; activo: boolean; totpActivo: boolean; ultimoAccesoEn: string | null }
const opcionesDeRol = nombresDeRol.map((r) => ({ label: roles[r].nombre, value: r }));

export function Usuarios() {
  const { data, error } = useQuery(leer<UsuarioFila[]>('/usuarios'));
  const { data: sesion } = useSesion();
  const { ocupado, hacer } = useAccion();
  const [ficha, setFicha] = useState<(Partial<UsuarioFila> & { correo: string; nombre: string; rol: Rol; activo: boolean }) | null>(null);
  const [problemas, setProblemas] = useState<Problema[]>([]);
  const [temporal, setTemporal] = useState<{ nombre: string; clave: string } | null>(null);
  const falla = (r: string) => problemas.find((p) => p.ruta === r)?.mensaje;
  const abrir = (u: typeof ficha) => { setProblemas([]); setFicha(u); };
  if (!data) return <Carga error={error} que="los usuarios" />;
  return (
    <>
      <Encabezado titulo="Usuarios" texto="Quién entra al panel y qué puede hacer."><Button label="Agregar usuario" onClick={() => abrir({ correo: '', nombre: '', rol: 'editor', activo: true })} /></Encabezado>
      <DataTable value={data} dataKey="id">
        <Column header="Nombre" body={(u: UsuarioFila) => <><strong>{u.nombre}</strong>{!u.activo && ' (desactivado)'}<br />{u.correo}</>} />
        <Column header="Rol" body={(u: UsuarioFila) => roles[u.rol].nombre} />
        <Column header="Último acceso" body={(u: UsuarioFila) => cuando(u.ultimoAccesoEn)} />
        <Column body={(u: UsuarioFila) => <Button text size="small" label="Editar" aria-label={`Editar a ${u.nombre}`} onClick={() => abrir(u)} />} />
      </DataTable>
      <Dialog visible={!!ficha} onHide={() => setFicha(null)} header={ficha?.id ? 'Editar usuario' : 'Agregar usuario'} className="ventana-media" draggable={false}>
        {ficha && (
          <form className="ficha" onSubmit={async (e) => {
            e.preventDefault();
            try {
              if (ficha.id) await pedir('PATCH', `/usuarios/${ficha.id}`, { nombre: ficha.nombre, rol: ficha.rol, activo: ficha.activo });
              else setTemporal({ nombre: ficha.nombre, clave: (await pedir<{ claveTemporal: string }>('POST', '/usuarios', { correo: ficha.correo, nombre: ficha.nombre, rol: ficha.rol })).claveTemporal });
              setFicha(null);
              await refrescar();
            } catch (x) { setProblemas(x instanceof ErrorApi ? x.problemas : []); avisarError(x); }
          }}>
            <Marco id="u-nombre" etiqueta="Nombre" error={falla('nombre')}><InputText id="u-nombre" value={ficha.nombre} onChange={(e) => setFicha({ ...ficha, nombre: e.target.value })} /></Marco>
            {!ficha.id && <Marco id="u-correo" etiqueta="Correo" error={falla('correo')}><InputText id="u-correo" type="email" value={ficha.correo} onChange={(e) => setFicha({ ...ficha, correo: e.target.value })} /></Marco>}
            <Marco id="u-rol" etiqueta="Rol" ayuda={roles[ficha.rol].permisos.length ? `Puede: ${{ administrador: 'todo', publicador: 'editar, publicar y aprobar imágenes', editor: 'preparar borradores', comercial: 'ver pedidos y confirmar ventas', analista: 'ver contenido y pedidos' }[ficha.rol]}.` : undefined}><Dropdown inputId="u-rol" value={ficha.rol} options={opcionesDeRol} disabled={ficha.id === sesion?.usuario.id} onChange={(e) => setFicha({ ...ficha, rol: e.value as Rol })} /></Marco>
            {ficha.id && ficha.id !== sesion?.usuario.id && <div className="campo campo--interruptor"><InputSwitch inputId="u-activo" checked={ficha.activo} onChange={(e) => setFicha({ ...ficha, activo: e.value })} /><label htmlFor="u-activo">Puede entrar al panel</label></div>}
            <Button type="submit" label={ficha.id ? 'Guardar usuario' : 'Crear usuario'} />
            {ficha.id && ficha.id !== sesion?.usuario.id && <Button type="button" outlined label="Restablecer acceso" loading={ocupado} onClick={async () => {
              if (!(await confirmar('Restablecer acceso', `${ficha.nombre} sale del panel y deberá entrar con una clave temporal y configurar de nuevo su teléfono.`, 'Restablecer'))) return;
              await hacer(async () => { setTemporal({ nombre: ficha.nombre, clave: (await pedir<{ claveTemporal: string }>('POST', `/usuarios/${ficha.id}/restablecer`)).claveTemporal }); setFicha(null); });
            }} />}
          </form>
        )}
      </Dialog>
      <Dialog visible={!!temporal} onHide={() => setTemporal(null)} header="Clave temporal" className="ventana-media" draggable={false} footer={<Button label="Ya la copié" onClick={() => setTemporal(null)} />}>
        <p>Entrégasela a {temporal?.nombre} en persona o por un canal seguro. Al entrar tendrá que cambiarla. No se vuelve a mostrar.</p>
        <p className="codigos"><code>{temporal?.clave}</code></p>
      </Dialog>
    </>
  );
}

interface Suceso { id: string; momento: string; usuario: string | null; resumen: string; antes: string | null; despues: string | null }
const bonito = (json: string) => JSON.stringify(JSON.parse(json), null, 2);
export function Auditoria() {
  const [buscar, setBuscar] = useState('');
  const [pagina, setPagina] = useState(1);
  const [detalle, setDetalle] = useState<Suceso | null>(null);
  const { data, error } = useQuery({ ...leer<Lista<Suceso>>(`/auditoria?${new URLSearchParams({ pagina: String(pagina), buscar })}`), placeholderData: keepPreviousData });
  return (
    <>
      <Encabezado titulo="Auditoría" texto="Quién hizo qué y cuándo. Este registro no se puede modificar ni borrar." />
      <div className="barra"><span className="campo"><label htmlFor="buscar-suceso">Buscar persona o acción</label><InputText id="buscar-suceso" type="search" value={buscar} onChange={(e) => { setBuscar(e.target.value); setPagina(1); }} /></span></div>
      {!data ? <Carga error={error} que="el registro" /> : (
        <DataTable value={data.filas} lazy paginator={data.total > 20} rows={20} first={(pagina - 1) * 20} totalRecords={data.total} onPage={(e) => setPagina((e.page ?? 0) + 1)} dataKey="id" emptyMessage="Nada coincide con la búsqueda.">
          <Column header="Qué pasó" field="resumen" />
          <Column header="Persona" body={(s: Suceso) => s.usuario ?? 'Sistema'} />
          <Column header="Cuándo" body={(s: Suceso) => cuando(s.momento)} />
          <Column body={(s: Suceso) => (s.antes || s.despues) && <Button text size="small" label="Detalle" aria-label={`Detalle: ${s.resumen}`} onClick={() => setDetalle(s)} />} />
        </DataTable>
      )}
      <Dialog visible={!!detalle} onHide={() => setDetalle(null)} header={detalle?.resumen} className="ventana-amplia" draggable={false}>
        <div className="comparar">{detalle?.antes && <section><h3>Antes</h3><pre>{bonito(detalle.antes)}</pre></section>}{detalle?.despues && <section><h3>Después</h3><pre>{bonito(detalle.despues)}</pre></section>}</div>
      </Dialog>
    </>
  );
}
