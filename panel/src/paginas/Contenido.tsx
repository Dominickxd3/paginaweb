import { definicionDe, esTipo, type Imagen, type Tipo } from '@pecuario/contratos';
import { useQuery } from '@tanstack/react-query';
import { Button } from 'primereact/button';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { cuando, leer, type Resumen } from '../api';
import { Carga, Encabezado, Estado, usePuede } from '../componentes/avisos';
import { Editor } from './Editor';

export function Contenido() {
  const { tipo = '', id } = useParams();
  if (!esTipo(tipo)) return <Navigate to="/" replace />;
  if (id) return <Editor key={id} tipo={tipo} id={id} />;
  return <ListaDeContenido key={tipo} tipo={tipo} />;
}

function ListaDeContenido({ tipo }: { tipo: Tipo }) {
  const d = definicionDe(tipo);
  const puede = usePuede();
  const navegar = useNavigate();
  const { data, error } = useQuery(leer<(Resumen & { imagen: Imagen | null })[]>(`/contenidos?tipo=${tipo}`));
  if (!data) return <Carga error={error} que={d.nombre.toLowerCase()} />;
  if (d.unico && data[0]) return <Editor key={data[0].id} tipo={tipo} id={data[0].id} />;
  return (
    <>
      <Encabezado titulo={d.nombre} texto={d.descripcion}>
        {!d.cerrado && puede('contenido.editar') && <Button label={`Agregar ${d.singular}`} onClick={() => navegar(`/contenido/${tipo}/nuevo`)} />}
      </Encabezado>
      {data.length === 0 ? <p className="vacio">Todavía no hay ninguno.</p> : (
        <ul className="filas filas--fotos">
          {data.map((e) => (
            <li key={e.id}>
              {e.imagen && <img src={e.imagen.src} alt="" loading="lazy" />}
              <div><strong><Link to={`/contenido/${tipo}/${e.id}`}>{e.nombre}</Link></strong><span>{e.autor ?? 'Sistema'}, {cuando(e.modificadoEn)}</span></div>
              <Estado de={e.estado} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
