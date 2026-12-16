import { useEffect, type RefObject } from 'react';

/** Guarda en --avance (de 0 a 1) cuánto se ha recorrido de un bloque más alto que su contenido fijo. */
export function useAvance(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const bloque = ref.current;
    const fijo = bloque?.firstElementChild;
    if (!bloque || !fijo) return;
    let cuadro = 0;
    const medir = () => {
      cuadro = 0;
      const recorrido = bloque.offsetHeight - fijo.clientHeight;
      const avance = recorrido > 0 ? (parseFloat(getComputedStyle(fijo).top) - bloque.getBoundingClientRect().top) / recorrido : 0;
      bloque.style.setProperty('--avance', Math.min(1, Math.max(0, avance)).toFixed(4));
    };
    const pedir = () => { cuadro ||= requestAnimationFrame(medir); };
    medir();
    addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir);
    return () => {
      cancelAnimationFrame(cuadro);
      removeEventListener('scroll', pedir);
      removeEventListener('resize', pedir);
    };
  }, [ref]);
}
