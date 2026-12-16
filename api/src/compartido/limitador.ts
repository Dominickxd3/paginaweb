import { ErrorDeNegocio } from './errores';

/** Límite de uso en memoria. Con varias copias de la API, cada una cuenta por separado. */
export class Limitador {
  private readonly usos = new Map<string, { cantidad: number; vence: number }>();
  constructor(private readonly maximo: number, private readonly ventanaMs: number) {}

  contar(clave: string) {
    const ahora = Date.now();
    if (this.usos.size > 10_000) for (const [k, v] of this.usos) if (v.vence < ahora) this.usos.delete(k);
    const uso = this.usos.get(clave);
    if (!uso || uso.vence < ahora) { this.usos.set(clave, { cantidad: 1, vence: ahora + this.ventanaMs }); return; }
    if (++uso.cantidad > this.maximo) throw new ErrorDeNegocio(429, 'Demasiados intentos. Espera unos minutos.');
  }
}
