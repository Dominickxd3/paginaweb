import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { BaseDeDatos, fecha, id, type Consultas } from '../../../compartido/base-de-datos';
import type { Imagen, Procedencia } from '../../../compartido/contratos';

export interface Ficha { nombre: string; textoAlternativo: string; procedencia: Procedencia; licencia: string }
export interface VersionDeRecurso { id: string; recursoId: string; ancho: number; alto: number; anchos: string; alt: string; nombre: string; procedencia: Procedencia; revisado: boolean }

const enUso = `CONVERT(bit, CASE WHEN EXISTS (SELECT 1 FROM multimedia.UsoRecurso us JOIN multimedia.VersionRecurso vr ON vr.Id = us.VersionRecursoId WHERE vr.RecursoId = r.Id) THEN 1 ELSE 0 END)`;
/** Usada en lo publicado o en un borrador, no solo en el historial */
const visible = `CONVERT(bit, CASE WHEN EXISTS (SELECT 1 FROM multimedia.UsoRecurso us JOIN multimedia.VersionRecurso vr ON vr.Id = us.VersionRecursoId JOIN contenido.Version ve ON ve.Id = us.VersionId WHERE vr.RecursoId = r.Id AND ve.Estado <> 'archivado') THEN 1 ELSE 0 END)`;

export const rutaDe = (version: string, ancho: number | string) => `/recursos/${version}/${ancho}.webp`;
export const aImagen = (v: VersionDeRecurso): Imagen => {
  const anchos = v.anchos.split(',').map(Number).sort((a, b) => a - b);
  return { src: rutaDe(v.id, v.ancho), ...(anchos.length > 1 && { srcSet: anchos.map((a) => `${rutaDe(v.id, a)} ${a}w`).join(', ') }), ancho: v.ancho, alto: v.alto, alt: v.alt };
};

@Injectable()
export class RepositorioDeRecursos {
  constructor(private readonly bd: BaseDeDatos) {}

  async versiones(ids: string[], t: Consultas = this.bd): Promise<Map<string, VersionDeRecurso>> {
    if (!ids.length) return new Map();
    const filas = await t.consultar<VersionDeRecurso>(
      `SELECT ${id('v.Id', 'id')}, ${id('v.RecursoId', 'recursoId')}, v.Ancho AS ancho, v.Alto AS alto, r.TextoAlternativo AS alt, r.Nombre AS nombre, r.Procedencia AS procedencia,
        CONVERT(bit, CASE WHEN r.RevisadoEn IS NULL THEN 0 ELSE 1 END) AS revisado,
        (SELECT STRING_AGG(CONVERT(varchar(6), a.Ancho), ',') FROM multimedia.Variante a WHERE a.VersionRecursoId = v.Id) AS anchos
       FROM multimedia.VersionRecurso v JOIN multimedia.Recurso r ON r.Id = v.RecursoId
       WHERE r.EliminadoEn IS NULL AND v.Id IN (SELECT TRY_CONVERT(uniqueidentifier, value) FROM OPENJSON(@0))`, [JSON.stringify(ids)]);
    return new Map(filas.map((f) => [f.id, f]));
  }

  async listar(f: { pagina: number; tamano: number; buscar: string; filtro: string }) {
    const donde = `FROM multimedia.Recurso r CROSS APPLY (SELECT TOP 1 * FROM multimedia.VersionRecurso x WHERE x.RecursoId = r.Id ORDER BY x.Numero DESC) v
      WHERE (@0 = '' OR r.Nombre LIKE '%' + @0 + '%' OR r.TextoAlternativo LIKE '%' + @0 + '%')
        AND ((@1 = 'papelera' AND r.EliminadoEn IS NOT NULL) OR (@1 <> 'papelera' AND r.EliminadoEn IS NULL))
        AND (@1 <> 'por-revisar' OR (r.RevisadoEn IS NULL AND r.Procedencia IN ('banco-con-licencia','generada-con-ia','marcador')))`;
    const [filas, [cuenta]] = await Promise.all([
      this.bd.consultar(`SELECT ${id('r.Id', 'id')}, ${id('v.Id', 'versionId')}, r.Nombre AS nombre, r.TextoAlternativo AS textoAlternativo, r.Procedencia AS procedencia, r.Licencia AS licencia,
        v.Ancho AS ancho, v.Alto AS alto, v.Bytes AS bytes, v.Numero AS numero, ${fecha('r.RevisadoEn', 'revisadoEn')}, ${fecha('r.EliminadoEn', 'eliminadoEn')}, ${visible} AS visible, ${enUso} AS enUso,
        (SELECT MIN(a.Ancho) FROM multimedia.Variante a WHERE a.VersionRecursoId = v.Id) AS miniatura
        ${donde} ORDER BY r.CreadoEn DESC, r.Nombre OFFSET @2 ROWS FETCH NEXT @3 ROWS ONLY`, [f.buscar, f.filtro, (f.pagina - 1) * f.tamano, f.tamano]),
      this.bd.consultar<{ total: number }>(`SELECT COUNT(*) AS total ${donde}`, [f.buscar, f.filtro]),
    ]);
    return { filas, total: cuenta!.total };
  }

  async ficha(recursoId: string, t: Consultas = this.bd) {
    return (await t.consultar<Ficha & { eliminado: boolean; enUso: boolean; visible: boolean; revisado: boolean }>(
      `SELECT r.Nombre AS nombre, r.TextoAlternativo AS textoAlternativo, r.Procedencia AS procedencia, r.Licencia AS licencia, ${enUso} AS enUso, ${visible} AS visible,
        CONVERT(bit, CASE WHEN r.EliminadoEn IS NULL THEN 0 ELSE 1 END) AS eliminado, CONVERT(bit, CASE WHEN r.RevisadoEn IS NULL THEN 0 ELSE 1 END) AS revisado FROM multimedia.Recurso r WHERE r.Id = @0`, [recursoId]))[0];
  }
  async crear(f: Ficha, t: Consultas) {
    const nuevo = randomUUID();
    await t.consultar(`INSERT INTO multimedia.Recurso (Id, Nombre, TextoAlternativo, Procedencia, Licencia) VALUES (@0, @1, @2, @3, @4)`, [nuevo, f.nombre, f.textoAlternativo, f.procedencia, f.licencia]);
    return nuevo;
  }
  async agregarVersion(v: { id: string; recursoId: string; hash: string; ancho: number; alto: number; variantes: { ancho: number; bytes: number }[]; autor: string | null }, t: Consultas) {
    await t.consultar(`INSERT INTO multimedia.VersionRecurso (Id, RecursoId, Numero, HashSha256, Ancho, Alto, Bytes, CreadoPor)
      SELECT @0, @1, ISNULL(MAX(Numero), 0) + 1, @2, @3, @4, @5, @6 FROM multimedia.VersionRecurso WITH (UPDLOCK, HOLDLOCK) WHERE RecursoId = @1`,
    [v.id, v.recursoId, v.hash, v.ancho, v.alto, v.variantes.at(-1)!.bytes, v.autor]);
    for (const a of v.variantes) await t.consultar(`INSERT INTO multimedia.Variante (VersionRecursoId, Ancho, Bytes) VALUES (@0, @1, @2)`, [v.id, a.ancho, a.bytes]);
  }
  /** Cambiar la procedencia anula la revisión anterior */
  async cambiarFicha(recursoId: string, f: Ficha, t: Consultas) {
    await t.consultar(`UPDATE multimedia.Recurso SET RevisadoPor = CASE WHEN Procedencia = @3 THEN RevisadoPor END, RevisadoEn = CASE WHEN Procedencia = @3 THEN RevisadoEn END,
      Nombre = @1, TextoAlternativo = @2, Procedencia = @3, Licencia = @4 WHERE Id = @0`, [recursoId, f.nombre, f.textoAlternativo, f.procedencia, f.licencia]);
  }
  async revisar(recursoId: string, usuarioId: string | null, t: Consultas) {
    await t.consultar(`UPDATE multimedia.Recurso SET RevisadoPor = @1, RevisadoEn = CASE WHEN @1 IS NULL THEN NULL ELSE SYSUTCDATETIME() END WHERE Id = @0`, [recursoId, usuarioId]);
  }
  async mandarAPapelera(recursoId: string, quitar: boolean, t: Consultas) {
    await t.consultar(`UPDATE multimedia.Recurso SET EliminadoEn = CASE WHEN @1 = 1 THEN SYSUTCDATETIME() END WHERE Id = @0`, [recursoId, quitar]);
  }
  /** Borra lo que lleva 30 días en la papelera y nadie usa. Devuelve las versiones cuyos archivos hay que quitar. */
  async vaciarVencidos() {
    return this.bd.transaccion(async (t) => {
      const vencidos = `SELECT r.Id FROM multimedia.Recurso r WHERE r.EliminadoEn < DATEADD(day, -30, SYSUTCDATETIME()) AND ${enUso} = 0`;
      const versiones = await t.consultar<{ id: string }>(`SELECT ${id('Id', 'id')} FROM multimedia.VersionRecurso WHERE RecursoId IN (${vencidos})`);
      await t.consultar(`DELETE FROM multimedia.VersionRecurso WHERE RecursoId IN (${vencidos}); DELETE FROM multimedia.Recurso WHERE EliminadoEn < DATEADD(day, -30, SYSUTCDATETIME()) AND NOT EXISTS (SELECT 1 FROM multimedia.VersionRecurso v WHERE v.RecursoId = multimedia.Recurso.Id)`);
      return versiones.map((v) => v.id);
    });
  }
}
