import type { Campo, Problema, UsoDeImagen } from '@pecuario/contratos';
import { useQuery } from '@tanstack/react-query';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { InputSwitch } from 'primereact/inputswitch';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { useEffect, useRef, type ReactNode } from 'react';
import { leer, type Resumen } from '../api';
import { mover, vacio } from '../datos';
import { CampoImagen } from './CampoImagen';

interface Props {
  campos: Campo[];
  datos: Record<string, unknown>;
  prefijo?: string;
  problemas: Problema[];
  bloqueado?: boolean;
  alCambiar: (ruta: string, valor: unknown) => void;
}

const secciones: Record<string, string> = { productos: 'Productos', cadena: 'Cómo trabajamos', provincia: 'Pedidos de provincia', nosotros: 'Nosotros', contacto: 'Contacto', marcas: 'Marcas aliadas' };

/** Se abre solo si dentro hay un error; después queda como la persona lo deje */
function Plegable({ clase, titulo, conError, children }: { clase: string; titulo: ReactNode; conError: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (conError && ref.current) ref.current.open = true; }, [conError]);
  return <details className={clase} ref={ref}><summary>{titulo}</summary>{children}</details>;
}

/** Marco común de un campo: etiqueta, ayuda y error unidos al control */
export function Marco({ id, etiqueta, ayuda, error, opcional, children }: { id: string; etiqueta: string; ayuda?: string; error?: string; opcional?: boolean; children: ReactNode }) {
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}{opcional && <span> (opcional)</span>}</label>
      {children}
      {ayuda && <small id={`${id}-ayuda`}>{ayuda}</small>}
      {error && <small id={`${id}-error`} className="campo__error" role="alert">{error}</small>}
    </div>
  );
}

function SelectorDeAsesor({ id, valor, invalido, bloqueado, alCambiar }: { id: string; valor: string; invalido: boolean; bloqueado?: boolean; alCambiar: (v: string) => void }) {
  const { data = [] } = useQuery(leer<Resumen[]>('/contenidos?tipo=asesor'));
  return <Dropdown inputId={id} value={valor || null} options={data.map((a) => ({ label: a.publicado ? a.nombre : `${a.nombre} (borrador)`, value: a.clave }))} placeholder="Elige un asesor" emptyMessage="No hay asesores" invalid={invalido} disabled={bloqueado} onChange={(e) => alCambiar(e.value as string)} />;
}

export function Formulario({ campos, datos, prefijo = '', problemas, bloqueado, alCambiar }: Props) {
  return campos.map((campo) => {
    const ruta = prefijo + campo.clave;
    const id = `campo-${ruta.replaceAll('.', '-')}`;
    const valor = datos[campo.clave];
    const error = problemas.find((p) => p.ruta === ruta || p.ruta.startsWith(`${ruta}.recurso`))?.mensaje;
    const marco = { id, etiqueta: campo.etiqueta, ayuda: campo.ayuda, error, opcional: campo.opcional };
    const control = { id, disabled: bloqueado, invalid: !!error, 'aria-describedby': [campo.ayuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(' ') || undefined };

    switch (campo.tipo) {
      case 'texto': {
        const texto = String(valor ?? '');
        const casi = texto.length > campo.max * 0.8;
        return (
          <Marco key={ruta} {...marco} ayuda={[campo.ayuda, casi && `${texto.length} de ${campo.max} caracteres.`].filter(Boolean).join(' ') || undefined}>
            {campo.largo
              ? <InputTextarea {...control} value={texto} rows={3} autoResize onChange={(e) => alCambiar(ruta, e.target.value)} />
              : <InputText {...control} value={texto} inputMode={campo.formato === 'whatsapp' ? 'tel' : campo.formato === 'correo' ? 'email' : undefined} onChange={(e) => alCambiar(ruta, e.target.value)} />}
          </Marco>
        );
      }
      case 'numero':
        return <Marco key={ruta} {...marco}><InputNumber inputId={id} value={valor as number} disabled={bloqueado} invalid={!!error} useGrouping={false} onValueChange={(e) => alCambiar(ruta, e.value)} /></Marco>;
      case 'si-no':
        return (
          <div className="campo campo--interruptor" key={ruta}>
            <InputSwitch inputId={id} checked={!!valor} disabled={bloqueado} onChange={(e) => alCambiar(ruta, e.value)} />
            <label htmlFor={id}>{campo.etiqueta}</label>
            {campo.ayuda && <small>{campo.ayuda}</small>}
          </div>
        );
      case 'color':
        return (
          <Marco key={ruta} {...marco}>
            <div className="campo__color">
              <input type="color" aria-label={`Elegir ${campo.etiqueta}`} value={/^#[0-9a-f]{6}$/i.test(String(valor)) ? String(valor) : '#000000'} disabled={bloqueado} onChange={(e) => alCambiar(ruta, e.target.value)} />
              <InputText {...control} value={String(valor ?? '')} onChange={(e) => alCambiar(ruta, e.target.value)} />
            </div>
          </Marco>
        );
      case 'fecha':
        return <Marco key={ruta} {...marco}><InputText {...control} type="date" value={String(valor ?? '')} onChange={(e) => alCambiar(ruta, e.target.value)} /></Marco>;
      case 'asesor':
        return <Marco key={ruta} {...marco}><SelectorDeAsesor id={id} valor={String(valor ?? '')} invalido={!!error} bloqueado={bloqueado} alCambiar={(v) => alCambiar(ruta, v)} /></Marco>;
      case 'fijo':
        return null;
      case 'imagen':
        return <CampoImagen key={ruta} {...marco} real={campo.real} uso={valor as UsoDeImagen | undefined} bloqueado={bloqueado} alCambiar={(v) => alCambiar(ruta, v)} />;
      case 'grupo':
        return (
          <Plegable clase="grupo" key={ruta} titulo={campo.etiqueta} conError={problemas.some((p) => p.ruta.startsWith(`${ruta}.`))}>
            <Formulario campos={campo.campos} datos={(valor ?? {}) as Record<string, unknown>} prefijo={`${ruta}.`} problemas={problemas} bloqueado={bloqueado} alCambiar={alCambiar} />
          </Plegable>
        );
      case 'lista': {
        const lista = (valor ?? []) as Record<string, unknown>[];
        const fijo = campo.campos.find((c) => c.tipo === 'fijo');
        const corta = campo.campos.filter((c) => c.tipo !== 'fijo').length <= 2 && !campo.campos.some((c) => c.tipo === 'imagen');
        const nombre = (item: Record<string, unknown>, i: number) => String((fijo?.clave === 'id' ? secciones[String(item.id)] : item.nombre || item.titulo) || `${campo.nombreItem} ${i + 1}`);
        return (
          <fieldset className="lista" key={ruta}>
            <legend>{campo.etiqueta}</legend>
            {campo.ayuda && <small>{campo.ayuda}</small>}
            {error && <small className="campo__error" role="alert">{error}</small>}
            {lista.map((item, i) => {
              const titulo = nombre(item, i);
              const botones = (
                <span className="lista__botones">
                  {campo.ordenable && <Button type="button" text size="small" label="Subir" aria-label={`Subir ${titulo}`} disabled={bloqueado || i === 0} onClick={() => alCambiar(ruta, mover(lista, i, i - 1))} />}
                  {campo.ordenable && <Button type="button" text size="small" label="Bajar" aria-label={`Bajar ${titulo}`} disabled={bloqueado || i === lista.length - 1} onClick={() => alCambiar(ruta, mover(lista, i, i + 1))} />}
                  {!campo.fija && <Button type="button" text size="small" severity="danger" label="Quitar" aria-label={`Quitar ${titulo}`} disabled={bloqueado || lista.length <= campo.min} onClick={() => alCambiar(ruta, lista.filter((_, n) => n !== i))} />}
                </span>
              );
              const cuerpo = <Formulario campos={campo.campos} datos={item} prefijo={`${ruta}.${i}.`} problemas={problemas} bloqueado={bloqueado} alCambiar={alCambiar} />;
              if (corta) return <div className="lista__item" key={i}><div className="lista__cabeza"><strong>{fijo ? titulo : `${campo.nombreItem} ${i + 1}`}</strong>{botones}</div>{cuerpo}</div>;
              return (
                <Plegable clase="lista__item" key={fijo ? String(item[fijo.clave]) : i} titulo={<>{titulo}{item.visible === false && <span> (oculto)</span>}</>} conError={problemas.some((p) => p.ruta.startsWith(`${ruta}.${i}.`))}>
                  {botones}{cuerpo}
                </Plegable>
              );
            })}
            {!campo.fija && <Button type="button" outlined size="small" label={`Agregar ${campo.nombreItem.toLowerCase()}`} disabled={bloqueado || lista.length >= campo.max} onClick={() => alCambiar(ruta, [...lista, vacio(campo.campos)])} />}
          </fieldset>
        );
      }
    }
  });
}
