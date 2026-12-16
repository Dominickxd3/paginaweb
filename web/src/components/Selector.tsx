import { Dropdown } from 'primereact/dropdown';
import { useEffect, useRef, useState } from 'react';

interface Props<T extends string> {
  id: string;
  etiqueta: string;
  valor: T;
  opciones: readonly T[];
  alCambiar: (valor: T) => void;
}

/** Selector de PrimeReact que se lee como parte de una frase. El id es el del control que recibe el foco. */
export function Selector<T extends string>({ id, etiqueta, valor, opciones, alCambiar }: Props<T>) {
  const [abierto, setAbierto] = useState(false);
  const lista = useRef<Dropdown>(null);

  // PrimeReact 10 no actualiza el valor de este control ni le pone rol,
  // y un lector de pantalla seguiría anunciando la primera opción.
  useEffect(() => {
    const control = document.getElementById(id) as HTMLInputElement | null;
    if (!control) return;
    control.value = valor;
    control.setAttribute('role', 'combobox');
    control.setAttribute('aria-expanded', String(abierto));
  }, [id, valor, abierto]);

  // Con la lista abierta, Escape cierra solo la lista y no la ventana que la contiene
  useEffect(() => {
    if (!abierto) return;
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      lista.current?.hide();
    };
    window.addEventListener('keydown', alPulsar, true);
    return () => window.removeEventListener('keydown', alPulsar, true);
  }, [abierto]);

  return (
    <Dropdown
      ref={lista}
      inputId={id}
      className="selector"
      panelClassName="selector-panel"
      aria-label={etiqueta}
      value={valor}
      options={opciones.map((o) => ({ label: o, value: o }))}
      onChange={(e) => alCambiar(e.value as T)}
      onShow={() => setAbierto(true)}
      onHide={() => setAbierto(false)}
      scrollHeight="24rem"
      pt={{ trigger: { 'aria-hidden': true } }}
    />
  );
}
