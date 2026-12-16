import { useEffect, useRef, useState, type ElementType, type ReactNode } from 'react';

interface Props {
  como?: ElementType;
  className?: string;
  children: ReactNode;
}

/** Añade la clase "visto" la primera vez que el bloque entra en pantalla. El movimiento está en _animaciones.scss. */
export function Revelar({ como: Etiqueta = 'div', className = '', children }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [visto, setVisto] = useState(false);

  useEffect(() => {
    const bloque = ref.current;
    if (!bloque) return;
    const vigia = new IntersectionObserver(([entrada]) => {
      if (!entrada?.isIntersecting) return;
      setVisto(true);
      vigia.disconnect();
    }, { rootMargin: '0px 0px -15%' });
    vigia.observe(bloque);
    return () => vigia.disconnect();
  }, []);

  return <Etiqueta ref={ref} className={`${className}${visto ? ' visto' : ''}`.trim() || undefined}>{children}</Etiqueta>;
}
