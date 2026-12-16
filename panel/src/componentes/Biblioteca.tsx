import { nombresDeProcedencia, procedencias, type Procedencia } from '@pecuario/contratos';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { Paginator } from 'primereact/paginator';
import { useState, type FormEvent } from 'react';
import { ErrorApi, leer, pedir, refrescar, type Lista } from '../api';
import { avisar, avisarError, Carga, confirmar, useAccion, usePuede } from './avisos';
import { Marco } from './Formulario';

export interface Recurso {
  id: string; versionId: string; nombre: string; textoAlternativo: string; procedencia: Procedencia; licencia: string; ancho: number; alto: number; bytes: number;
  numero: number; miniatura: number; revisadoEn: string | null; eliminadoEn: string | null; visible: boolean; enUso: boolean;
}
const TAMANO = 24;
const filtros = [{ label: 'Todas', value: 'todas' }, { label: 'Provisionales sin aprobar', value: 'por-revisar' }, { label: 'Papelera', value: 'papelera' }];
const origenes = nombresDeProcedencia.map((p) => ({ label: procedencias[p].nombre, value: p }));
const porRevisar = (r: Recurso) => procedencias[r.procedencia].provisional && !r.revisadoEn;

/** Con `alElegir` sirve para escoger una imagen; sin él, para administrarlas. */
export function Biblioteca({ alElegir, filtroInicial = 'todas' }: { alElegir?: (r: Recurso) => void; filtroInicial?: string }) {
  const puede = usePuede();
  const [buscar, setBuscar] = useState('');
  const [filtro, setFiltro] = useState(filtroInicial);
  const [pagina, setPagina] = useState(1);
  const [abierto, setAbierto] = useState<Recurso | 'nuevo' | null>(null);
  const { data, error } = useQuery({ ...leer<Lista<Recurso>>(`/recursos?${new URLSearchParams({ pagina: String(pagina), tamano: String(TAMANO), buscar, filtro })}`), placeholderData: keepPreviousData });

  return (
    <div className="biblioteca">
      <div className="barra">
        <span className="campo"><label htmlFor="buscar-imagen">Buscar</label><InputText id="buscar-imagen" type="search" value={buscar} onChange={(e) => { setBuscar(e.target.value); setPagina(1); }} /></span>
        {!alElegir && <span className="campo"><label htmlFor="filtro-imagen">Mostrar</label><Dropdown inputId="filtro-imagen" value={filtro} options={filtros} onChange={(e) => { setFiltro(e.value as string); setPagina(1); }} /></span>}
        {puede('contenido.editar') && <Button type="button" label="Subir imagen" onClick={() => setAbierto('nuevo')} />}
      </div>
      {!data ? <Carga error={error} que="imágenes" /> : data.filas.length === 0 ? <p className="vacio">{filtro === 'por-revisar' ? 'No hay imágenes pendientes de aprobar.' : filtro === 'papelera' ? 'La papelera está vacía.' : buscar ? `Ninguna imagen coincide con «${buscar}».` : 'Todavía no hay imágenes. Sube la primera.'}</p> : (
        <ul className="fotos">
          {data.filas.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => (alElegir ? alElegir(r) : setAbierto(r))}>
                <img src={`/recursos/${r.versionId}/${r.miniatura}.webp`} alt="" loading="lazy" />
                <strong>{r.nombre}</strong>
                <span>{r.ancho} × {r.alto} px</span>
                {porRevisar(r) && <span className="provisional">Provisional, falta aprobarla</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {data && data.total > TAMANO && <Paginator first={(pagina - 1) * TAMANO} rows={TAMANO} totalRecords={data.total} onPageChange={(e) => setPagina(e.page + 1)} />}
      {abierto && <Ficha key={abierto === 'nuevo' ? 'nuevo' : abierto.id} recurso={abierto === 'nuevo' ? null : abierto} alCerrar={() => setAbierto(null)} />}
    </div>
  );
}

function Ficha({ recurso, alCerrar }: { recurso: Recurso | null; alCerrar: () => void }) {
  const puede = usePuede();
  const { ocupado, hacer } = useAccion();
  const [ficha, setFicha] = useState({ nombre: recurso?.nombre ?? '', textoAlternativo: recurso?.textoAlternativo ?? '', procedencia: recurso?.procedencia ?? ('corporativa' as Procedencia), licencia: recurso?.licencia ?? '' });
  const [archivo, setArchivo] = useState<File | null>(null);
  const [problemas, setProblemas] = useState<{ ruta: string; mensaje: string }[]>([]);
  const error = (ruta: string) => problemas.find((p) => p.ruta === ruta)?.mensaje;
  const bloqueado = !puede('contenido.editar') || !!recurso?.eliminadoEn;
  const provisional = procedencias[ficha.procedencia].provisional;

  const accion = async (tarea: () => Promise<unknown>, listo: string) => { if (await hacer(tarea, listo)) { await refrescar(); alCerrar(); } };
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (!recurso && !archivo) { setProblemas([{ ruta: 'archivo', mensaje: 'Elige una imagen' }]); return; }
    try {
      if (recurso) await pedir('PATCH', `/recursos/${recurso.id}`, ficha);
      else {
        const cuerpo = new FormData();
        for (const [k, v] of Object.entries(ficha)) cuerpo.set(k, v);
        cuerpo.set('archivo', archivo!);
        await pedir('POST', '/recursos', cuerpo);
      }
      avisar(recurso ? 'Datos guardados' : 'Imagen subida');
      await refrescar();
      alCerrar();
    } catch (x) { setProblemas(x instanceof ErrorApi ? x.problemas : []); avisarError(x); }
  };
  const reemplazar = async (nuevo: File) => {
    if (!recurso) return;
    const cuerpo = new FormData();
    cuerpo.set('archivo', nuevo);
    await accion(async () => {
      const { cambiados } = await pedir<{ cambiados: string[] }>('POST', `/recursos/${recurso.id}/versiones`, cuerpo);
      if (cambiados.length) avisar(`Se prepararon borradores: ${cambiados.join(', ')}. Publícalos para verlos en la web.`);
    }, 'Imagen reemplazada');
  };

  return (
    <Dialog visible onHide={alCerrar} header={recurso ? recurso.nombre : 'Subir imagen'} className="ventana-media" draggable={false}>
      <form className="ficha" onSubmit={guardar}>
        {recurso && <img className="ficha__foto" src={`/recursos/${recurso.versionId}/${recurso.ancho}.webp`} alt={recurso.textoAlternativo} />}
        {!recurso && <Marco id="ficha-archivo" etiqueta="Archivo" ayuda="JPG, PNG, WebP o AVIF, hasta 15 MB." error={error('archivo')}><input id="ficha-archivo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => { const f = e.target.files?.[0] ?? null; setArchivo(f); if (f && !ficha.nombre) setFicha({ ...ficha, nombre: f.name.replace(/\.\w+$/, '') }); }} /></Marco>}
        <Marco id="ficha-nombre" etiqueta="Nombre" error={error('nombre')}><InputText id="ficha-nombre" value={ficha.nombre} disabled={bloqueado} onChange={(e) => setFicha({ ...ficha, nombre: e.target.value })} /></Marco>
        <Marco id="ficha-alt" etiqueta="Qué se ve en la foto" ayuda="Lo leen Google y las personas que no pueden ver la imagen. Déjalo vacío solo si es un adorno." error={error('textoAlternativo')}><InputText id="ficha-alt" value={ficha.textoAlternativo} disabled={bloqueado} onChange={(e) => setFicha({ ...ficha, textoAlternativo: e.target.value })} /></Marco>
        <Marco id="ficha-origen" etiqueta="De dónde viene" error={error('procedencia')}><Dropdown inputId="ficha-origen" value={ficha.procedencia} options={origenes} disabled={bloqueado} onChange={(e) => setFicha({ ...ficha, procedencia: e.value as Procedencia })} /></Marco>
        {(provisional || ficha.licencia) && <Marco id="ficha-licencia" etiqueta="Permiso de uso" ayuda="Quién la hizo, dónde se consiguió o qué licencia tiene. Hace falta para aprobarla." error={error('licencia')}><InputText id="ficha-licencia" value={ficha.licencia} disabled={bloqueado} onChange={(e) => setFicha({ ...ficha, licencia: e.target.value })} /></Marco>}
        {!bloqueado && <Button type="submit" label={recurso ? 'Guardar datos' : 'Subir imagen'} loading={ocupado} />}
      </form>
      {recurso && (
        <div className="ficha__mas">
          {recurso.eliminadoEn ? <Button type="button" label="Recuperar" disabled={!puede('contenido.editar')} onClick={() => accion(() => pedir('POST', `/recursos/${recurso.id}/recuperar`), 'Imagen recuperada')} /> : <>
            {porRevisar(recurso) && puede('multimedia.revisar') && <Button type="button" outlined label="Aprobar para la web" disabled={!recurso.licencia} tooltip={recurso.licencia ? undefined : 'Primero guarda el permiso de uso'} tooltipOptions={{ showOnDisabled: true }} onClick={() => accion(() => pedir('POST', `/recursos/${recurso.id}/aprobar`), 'Imagen aprobada')} />}
            {puede('contenido.editar') && <label className="p-button p-button-outlined ficha__reemplazar">Reemplazar archivo<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={ocupado} onChange={(e) => { const f = e.target.files?.[0]; if (f) void reemplazar(f); }} /></label>}
            {puede('contenido.editar') && <Button type="button" text severity="danger" label="Enviar a la papelera" disabled={recurso.visible} tooltip={recurso.visible ? 'Está en uso en la web o en un borrador' : undefined} tooltipOptions={{ showOnDisabled: true }} onClick={async () => { if (await confirmar('Enviar a la papelera', `«${recurso.nombre}» se borrará en 30 días si nadie la recupera.`, 'Enviar')) await accion(() => pedir('DELETE', `/recursos/${recurso.id}`), 'Imagen en la papelera'); }} />}
          </>}
        </div>
      )}
    </Dialog>
  );
}
