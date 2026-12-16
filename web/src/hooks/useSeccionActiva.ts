import { useEffect, useState } from 'react';

/** Devuelve el id de la sección que cruza el centro de la pantalla */
export function useSeccionActiva() {
  const [activa, setActiva] = useState('');
  useEffect(() => {
    const vigia = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => e.isIntersecting && setActiva(e.target.id)),
      { rootMargin: '-45% 0px -54%' },
    );
    document.querySelectorAll('main > section').forEach((s) => vigia.observe(s));
    return () => vigia.disconnect();
  }, []);
  return activa;
}
