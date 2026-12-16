import { armarContenido, definicionDe, revisar, type ElementoArmable, type Imagen, type Problema, type Tipo } from '@pecuario/contratos';
import { useQuery } from '@tanstack/react-query';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router';
import { consultas, cuando, ErrorApi, leer, pedir, refrescar, type Resumen } from '../api';
import { avisar, avisarError, Carga, confirmar, Encabezado, Estado, useAccion, usePuede } from '../componentes/avisos';
import { Imagenes } from '../componentes/CampoImagen';
import { Formulario } from '../componentes/Formulario';
import { huella, poner, vacio } from '../datos';

type Datos = Record<string, unknown>;
interface Detalle extends Resumen { datos: Datos; numero: number }
interface Previa { elementos: (ElementoArmable & { id: string })[]; imagenes: Record<string, Imagen> }
interface VersionAntigua { versionId: string; numero: number; estado: string; modificadoEn: string; autor: string | null }

/** Sección de la web que muestra cada tipo de contenido */
const lugar: Partial<Record<Tipo, string>> = { pagina: 'inicio', linea: 'productos', especial: 'productos', asesor: 'contacto', marca: 'marcas', contacto: 'pie', apariencia: 'inicio' };

export function Editor({ tipo, id }: { tipo: Tipo; id: string }) {
  const nuevo = id === 'nuevo';
  const detalle = useQuery({ ...leer<Detalle>(`/contenidos/${id}`), enabled: !nuevo, refetchOnWindowFocus: false });
  const previa = useQuery({ ...leer<Previa>('/vista-previa'), refetchOnWindowFocus: false });
  if ((!nuevo && !detalle.data) || !previa.data) return <Carga error={detalle.error ?? previa.error} que="el editor" />;
  // Al guardar cambia la marca y el formulario vuelve a empezar desde lo guardado
  return <Hoja key={detalle.data?.marca ?? 'nuevo'} tipo={tipo} detalle={detalle.data ?? null} previa={previa.data} />;
}

function Hoja({ tipo, detalle, previa }: { tipo: Tipo; detalle: Detalle | null; previa: Previa }) {
  const d = definicionDe(tipo);
  const puede = usePuede();
  const navegar = useNavigate();
  const { ocupado, hacer } = useAccion();
  const original = useMemo(() => detalle?.datos ?? vacio(d.campos), [detalle, d]);
  const [datos, setDatos] = useState<Datos>(original);
  const [problemas, setProblemas] = useState<Problema[]>([]);
  const [imagenes, setImagenes] = useState(previa.imagenes);
  const [historial, setHistorial] = useState(false);
  const cambiado = huella(datos) !== huella(original);
  const salirLibre = useRef(false);
  const bloqueado = !puede('contenido.editar');

  const freno = useBlocker(({ currentLocation, nextLocation }) => cambiado && !salirLibre.current && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (freno.state !== 'blocked') return;
    void confirmar('Hay cambios sin guardar', 'Si sales ahora se pierden.', 'Salir sin guardar').then((si) => (si ? freno.proceed() : freno.reset()));
  }, [freno]);
  useEffect(() => {
    if (!cambiado) return;
    const frenar = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', frenar);
    return () => removeEventListener('beforeunload', frenar);
  }, [cambiado]);

  const cambiar = (ruta: string, valor: unknown) => {
    setDatos((previos) => poner(previos, ruta, valor));
    setProblemas((p) => p.filter((x) => x.ruta !== ruta && !x.ruta.startsWith(`${ruta}.`)));
  };

  const guardar = async () => {
    const revision = revisar(tipo, datos);
    if (revision.problemas.length) {
      setProblemas(revision.problemas);
      avisarError(new ErrorApi(422, 'Revisa los campos marcados.', []));
      setTimeout(() => document.querySelector('.campo__error')?.scrollIntoView({ block: 'center' }), 50);
      return;
    }
    await hacer(async () => {
      try {
        if (detalle) {
          const guardado = await pedir<Detalle>('PATCH', `/contenidos/${detalle.id}`, datos, detalle.marca);
          consultas.setQueryData(['/contenidos/' + detalle.id], guardado);
        } else {
          const { id } = await pedir<{ id: string }>('POST', '/contenidos', { tipo, datos });
          salirLibre.current = true;
          await navegar(`/contenido/${tipo}/${id}`, { replace: true });
        }
        avisar('Borrador guardado. Publícalo desde Por publicar.');
        await refrescar();
      } catch (e) { if (e instanceof ErrorApi) setProblemas(e.problemas); throw e; }
    });
  };
  const accion = async (ruta: string, metodo: string, listo: string, destino?: string) => {
    if (!detalle || !(await hacer(() => pedir(metodo, `/contenidos/${detalle.id}${ruta}`), listo))) return;
    salirLibre.current = true;
    if (destino) await navegar(destino);
    await refrescar();
  };

  const contenido = useMemo(() => {
    const yo = { id: detalle?.id ?? '', tipo, clave: detalle?.clave ?? 'nuevo', datos };
    const elementos = detalle ? previa.elementos.map((e) => (e.id === detalle.id ? yo : e)) : [...previa.elementos, yo];
    const listo = armarContenido(elementos, (v) => imagenes[v]);
    // Un formulario a medio llenar no debe romper la vista previa
    return listo.pedido.negocios.length && listo.pedido.productos.length && listo.lineas.every((l) => l.cortes.length) ? listo : null;
  }, [datos, detalle, previa, imagenes, tipo]);

  const borrador = detalle && detalle.estado !== 'publicado';
  const lista = d.unico || d.cerrado ? '/' : `/contenido/${tipo}`;
  return (
    <Imagenes value={{ imagenes, agregar: (v, i) => setImagenes((previas) => ({ ...previas, [v]: i })) }}>
      <Encabezado titulo={detalle ? detalle.nombre : `Agregar ${d.singular}`} texto={d.descripcion}>
        {detalle && <Estado de={detalle.estado} />}
        {detalle && <Button text label="Historial" onClick={() => setHistorial(true)} />}
        {detalle?.estado === 'borrador' && puede('contenido.editar') && <Button text label="Enviar a revisión" disabled={cambiado || ocupado} onClick={() => accion('/revision', 'POST', 'Enviado a revisión')} />}
        {detalle?.estado === 'vista_previa' && puede('contenido.publicar') && <Button text label="Pedir cambios" disabled={ocupado} onClick={() => accion('/devolver', 'POST', 'Devuelto a borrador')} />}
        {borrador && puede('contenido.editar') && <Button text severity="danger" label="Descartar borrador" disabled={ocupado} onClick={async () => { if (await confirmar('Descartar borrador', detalle.publicado ? 'Se pierde este borrador. La web sigue mostrando lo publicado.' : 'Todavía no se publicó, así que se borra por completo.', 'Descartar')) await accion('/borrador', 'DELETE', 'Borrador descartado', detalle.publicado ? undefined : lista); }} />}
        {detalle?.publicado && !d.unico && !d.cerrado && puede('contenido.publicar') && <Button text severity="danger" label="Retirar de la web" disabled={ocupado} onClick={async () => { if (await confirmar('Retirar de la web', `«${detalle.nombre}» deja de mostrarse de inmediato.`, 'Retirar')) await accion('/retirar', 'POST', 'Retirado de la web', lista); }} />}
        {!bloqueado && <Button label="Guardar borrador" disabled={!cambiado} loading={ocupado} onClick={guardar} />}
      </Encabezado>
      <div className="editor">
        <form className="editor__campos" onSubmit={(e) => { e.preventDefault(); if (cambiado) void guardar(); }}>
          <Formulario campos={d.campos} datos={datos} problemas={problemas} bloqueado={bloqueado} alCambiar={cambiar} />
          <button type="submit" hidden />
        </form>
        <VistaPrevia contenido={contenido} seccion={lugar[tipo]} categoria={tipo === 'linea' ? detalle?.clave : undefined} />
      </div>
      {detalle && <Historial visible={historial} detalle={detalle} alCerrar={() => setHistorial(false)} />}
    </Imagenes>
  );
}

const medidas = { Computadora: [1440, 1100], Celular: [390, 844] } as const;
function VistaPrevia({ contenido, seccion, categoria }: { contenido: unknown; seccion?: string; categoria?: string }) {
  const [modo, setModo] = useState<keyof typeof medidas>('Computadora');
  const [lista, setLista] = useState(false);
  const [disponible, setDisponible] = useState(600);
  const caja = useRef<HTMLDivElement>(null);
  const marco = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const oir = (e: MessageEvent) => { if (e.origin === location.origin && e.source === marco.current?.contentWindow && e.data === 'vista-lista') setLista(true); };
    addEventListener('message', oir);
    const medida = new ResizeObserver(([x]) => x && setDisponible(x.contentRect.width));
    medida.observe(caja.current!);
    return () => { removeEventListener('message', oir); medida.disconnect(); };
  }, []);
  useEffect(() => {
    if (!lista || !contenido) return;
    const espera = setTimeout(() => marco.current?.contentWindow?.postMessage({ contenido, seccion, categoria }, location.origin), 150);
    return () => clearTimeout(espera);
  }, [lista, contenido, seccion, categoria]);

  const [ancho, alto] = medidas[modo];
  const escala = Math.min(1, disponible / ancho);
  return (
    <section className="previa" aria-label="Vista previa">
      <div className="previa__modos" role="group" aria-label="Tamaño de la vista previa">
        {(Object.keys(medidas) as (keyof typeof medidas)[]).map((m) => <Button key={m} type="button" size="small" text label={m} aria-pressed={modo === m} onClick={() => setModo(m)} />)}
        <span>Así se verá al publicar</span>
      </div>
      <div className="previa__caja" ref={caja} style={{ height: alto * escala }}>
        <iframe ref={marco} src="/vista-previa.html" title="Vista previa de la web" style={{ width: ancho, height: alto, transform: `scale(${escala})`, marginLeft: Math.max(0, (disponible - ancho * escala) / 2) }} />
      </div>
    </section>
  );
}

const nombresDeEstado: Record<string, string> = { publicado: 'En la web', archivado: 'Anterior', borrador: 'Borrador', vista_previa: 'En revisión' };
function Historial({ visible, detalle, alCerrar }: { visible: boolean; detalle: Detalle; alCerrar: () => void }) {
  const puede = usePuede();
  const { ocupado, hacer } = useAccion();
  const { data, error } = useQuery({ ...leer<VersionAntigua[]>(`/contenidos/${detalle.id}/versiones`), enabled: visible });
  return (
    <Dialog visible={visible} onHide={alCerrar} header="Historial" className="ventana-media" draggable={false}>
      <p>Restaurar copia una versión anterior en un borrador. La web no cambia hasta que lo publiques.</p>
      {!data ? <Carga error={error} que="el historial" /> : (
        <ul className="filas">
          {data.map((v) => (
            <li key={v.versionId}>
              <div><strong>Versión {v.numero}</strong><span>{v.autor ?? 'Sistema'}, {cuando(v.modificadoEn)}</span></div>
              <span>{nombresDeEstado[v.estado]}</span>
              {v.estado === 'archivado' && puede('contenido.publicar') && <Button size="small" outlined label="Restaurar" aria-label={`Restaurar la versión ${v.numero}`} disabled={ocupado || detalle.estado !== 'publicado'} onClick={async () => { if (await hacer(() => pedir('POST', `/contenidos/${detalle.id}/versiones/${v.numero}/restaurar`), `Versión ${v.numero} copiada en un borrador`)) { await refrescar(); alCerrar(); } }} />}
            </li>
          ))}
        </ul>
      )}
      {detalle.estado !== 'publicado' && <p className="nota">Para restaurar, primero publica o descarta el borrador actual.</p>}
    </Dialog>
  );
}
