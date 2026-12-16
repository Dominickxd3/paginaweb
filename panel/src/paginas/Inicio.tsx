import { definicionDe, type Tipo } from '@pecuario/contratos';
import { useQuery } from '@tanstack/react-query';
import { Button } from 'primereact/button';
import { Checkbox } from 'primereact/checkbox';
import { InputText } from 'primereact/inputtext';
import { useState } from 'react';
import { Link } from 'react-router';
import { cuando, leer, pedir, refrescar, type Resumen } from '../api';
import { Carga, Encabezado, Estado, useAccion, usePuede } from '../componentes/avisos';

interface DatosDeInicio { pendientes: Resumen[]; imagenesPorRevisar: number; publicaciones: { id: string; nota: string; autor: string | null; publicadoEn: string; cambios: number }[] }

export function Inicio() {
  const { data, error } = useQuery(leer<DatosDeInicio>('/inicio'));
  const puede = usePuede();
  const { ocupado, hacer } = useAccion();
  const [fuera, setFuera] = useState<string[]>([]);
  const [nota, setNota] = useState('');
  if (!data) return <Carga error={error} que="los pendientes" />;
  const elegidos = data.pendientes.filter((p) => !fuera.includes(p.id));

  return (
    <>
      <Encabezado titulo="Por publicar" texto={data.pendientes.length ? 'Estos cambios todavía no se ven en la web.' : undefined} />
      {data.pendientes.length === 0
        ? <p className="vacio">La web está al día. Cuando guardes un cambio, aparecerá aquí para publicarlo.</p>
        : (
          <section className="bloque">
            <ul className="filas">
              {data.pendientes.map((p) => (
                <li key={p.id}>
                  {puede('contenido.publicar') && <Checkbox inputId={p.id} checked={!fuera.includes(p.id)} onChange={(e) => setFuera(e.checked ? fuera.filter((x) => x !== p.id) : [...fuera, p.id])} />}
                  <label htmlFor={p.id}><strong>{p.nombre}</strong><span>{definicionDe(p.tipo as Tipo).nombre}. {p.autor ?? 'Sistema'}, {cuando(p.modificadoEn)}</span></label>
                  <Estado de={p.estado} />
                  <Link to={`/contenido/${p.tipo}/${p.id}`}>{puede('contenido.editar') ? 'Revisar' : 'Ver'}</Link>
                </li>
              ))}
            </ul>
            {puede('contenido.publicar') ? (
              <form className="publicar" onSubmit={async (e) => {
                e.preventDefault();
                if (await hacer(() => pedir('POST', '/publicaciones', { elementos: elegidos.map(({ id, marca }) => ({ id, marca })), nota }), 'Publicado. La web se actualiza en menos de dos minutos.')) setNota('');
                await refrescar();
              }}>
                <span className="campo"><label htmlFor="nota">Nota <span>(opcional)</span></label><InputText id="nota" value={nota} maxLength={200} placeholder="Qué cambió" onChange={(e) => setNota(e.target.value)} /></span>
                <Button type="submit" label={elegidos.length === 1 ? 'Publicar 1 cambio' : `Publicar ${elegidos.length} cambios`} disabled={!elegidos.length} loading={ocupado} />
              </form>
            ) : <p className="nota">Tu rol no publica. Pide a un publicador que los apruebe.</p>}
          </section>
        )}

      {data.imagenesPorRevisar > 0 && (
        <section className="bloque">
          <h2>Imágenes provisionales</h2>
          <p>{data.imagenesPorRevisar === 1 ? 'Hay 1 imagen de ejemplo' : `Hay ${data.imagenesPorRevisar} imágenes de ejemplo`} sin aprobar. Cambia cada una por una foto real o apruébala antes de lanzar la web.</p>
          <Link to="/multimedia?filtro=por-revisar">Ver imágenes provisionales</Link>
        </section>
      )}

      <section className="bloque">
        <h2>Últimas publicaciones</h2>
        <ul className="filas">
          {data.publicaciones.map((p) => <li key={p.id}><div><strong>{p.nota || (p.cambios === 1 ? '1 cambio' : `${p.cambios} cambios`)}</strong><span>{p.autor ?? 'Sistema'}, {cuando(p.publicadoEn)}</span></div></li>)}
        </ul>
      </section>
    </>
  );
}
