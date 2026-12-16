import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { BaseDeDatos, fecha, id, marca, type Consultas } from '../../../compartido/base-de-datos';
import { imagenesDe, type Tipo } from '../../../compartido/contratos';

export type Estado = 'borrador' | 'vista_previa' | 'publicado' | 'archivado';
export interface VersionGuardada { id: string; numero: number; estado: Estado; datos: Record<string, unknown>; marca: string; modificadoEn: string; autor: string | null }
export interface ElementoGuardado { id: string; tipo: Tipo; clave: string; publicada: VersionGuardada | null; borrador: VersionGuardada | null }

type Fila = { elementoId: string; tipo: Tipo; clave: string; versionId: string; numero: number; estado: Estado; datos: string; marca: string; modificadoEn: string; autor: string | null };

@Injectable()
export class RepositorioDeContenido {
  constructor(private readonly bd: BaseDeDatos) {}

  /** Elementos vigentes, cada uno con lo publicado y su borrador si lo tiene */
  async elementos(filtro: { tipo?: Tipo; id?: string } = {}, t: Consultas = this.bd): Promise<ElementoGuardado[]> {
    const filas = await t.consultar<Fila>(
      `SELECT ${id('e.Id', 'elementoId')}, e.Tipo AS tipo, e.Clave AS clave, ${id('v.Id', 'versionId')}, v.Numero AS numero, v.Estado AS estado, v.Datos AS datos, ${marca('v.VersionFila', 'marca')}, ${fecha('v.ModificadoEn', 'modificadoEn')}, u.Nombre AS autor
       FROM contenido.Elemento e JOIN contenido.Version v ON v.ElementoId = e.Id AND v.Estado <> 'archivado' LEFT JOIN seguridad.Usuario u ON u.Id = v.CreadoPor
       WHERE e.EliminadoEn IS NULL AND (@0 IS NULL OR e.Tipo = @0) AND (@1 IS NULL OR e.Id = @1) ORDER BY e.Tipo, e.Clave`, [filtro.tipo ?? null, filtro.id ?? null]);
    const elementos = new Map<string, ElementoGuardado>();
    for (const f of filas) {
      const e = elementos.get(f.elementoId) ?? { id: f.elementoId, tipo: f.tipo, clave: f.clave, publicada: null, borrador: null };
      const version: VersionGuardada = { id: f.versionId, numero: f.numero, estado: f.estado, datos: JSON.parse(f.datos) as Record<string, unknown>, marca: f.marca, modificadoEn: f.modificadoEn, autor: f.autor };
      if (f.estado === 'publicado') e.publicada = version; else e.borrador = version;
      elementos.set(e.id, e);
    }
    return [...elementos.values()];
  }

  async crearElemento(tipo: Tipo, clave: string, t: Consultas) {
    const usadas = new Set((await t.consultar<{ clave: string }>(`SELECT Clave AS clave FROM contenido.Elemento WITH (UPDLOCK, HOLDLOCK) WHERE Tipo = @0`, [tipo])).map((f) => f.clave));
    let libre = clave;
    for (let n = 2; usadas.has(libre); n++) libre = `${clave}-${n}`;
    const nuevo = randomUUID();
    await t.consultar(`INSERT INTO contenido.Elemento (Id, Tipo, Clave) VALUES (@0, @1, @2)`, [nuevo, tipo, libre]);
    return { id: nuevo, clave: libre };
  }
  async crearBorrador(elementoId: string, tipo: Tipo, datos: unknown, autor: string | null, t: Consultas) {
    const nueva = randomUUID();
    await t.consultar(`INSERT INTO contenido.Version (Id, ElementoId, Numero, Estado, Datos, CreadoPor) SELECT @0, @1, ISNULL(MAX(Numero), 0) + 1, 'borrador', @2, @3 FROM contenido.Version WHERE ElementoId = @1`, [nueva, elementoId, JSON.stringify(datos), autor]);
    await this.anotarUsos(nueva, tipo, datos, t);
    return nueva;
  }
  async cambiarBorrador(versionId: string, tipo: Tipo, datos: unknown, autor: string | null, t: Consultas) {
    await t.consultar(`UPDATE contenido.Version SET Datos = @1, Estado = 'borrador', CreadoPor = @2, ModificadoEn = SYSUTCDATETIME() WHERE Id = @0`, [versionId, JSON.stringify(datos), autor]);
    await t.consultar(`DELETE FROM multimedia.UsoRecurso WHERE VersionId = @0`, [versionId]);
    await this.anotarUsos(versionId, tipo, datos, t);
  }
  private async anotarUsos(versionId: string, tipo: Tipo, datos: unknown, t: Consultas) {
    for (const recurso of new Set(imagenesDe(tipo, datos).map((i) => i.uso.recurso.toLowerCase()))) await t.consultar(`INSERT INTO multimedia.UsoRecurso (VersionId, VersionRecursoId) VALUES (@0, @1)`, [versionId, recurso]);
  }
  async cambiarEstado(versionId: string, estado: Estado, t: Consultas) {
    await t.consultar(`UPDATE contenido.Version SET Estado = @1, PublicadoEn = CASE WHEN @1 = 'publicado' THEN SYSUTCDATETIME() ELSE PublicadoEn END WHERE Id = @0`, [versionId, estado]);
  }
  async borrarBorrador(e: ElementoGuardado, t: Consultas) {
    await t.consultar(`DELETE FROM multimedia.UsoRecurso WHERE VersionId = @0`, [e.borrador!.id]);
    await t.consultar(`DELETE FROM contenido.Version WHERE Id = @0`, [e.borrador!.id]);
    // Se conserva si ya tuvo versiones publicadas o recibió pedidos
    await t.consultar(`DELETE FROM contenido.Elemento WHERE Id = @0 AND NOT EXISTS (SELECT 1 FROM contenido.Version WHERE ElementoId = @0)`, [e.id]);
  }
  async senalarPublicada(elementoId: string, versionId: string, t: Consultas) { await t.consultar(`UPDATE contenido.Elemento SET VersionPublicadaId = @1 WHERE Id = @0`, [elementoId, versionId]); }
  async retirarElemento(elementoId: string, t: Consultas) { await t.consultar(`UPDATE contenido.Elemento SET VersionPublicadaId = NULL, EliminadoEn = SYSUTCDATETIME() WHERE Id = @0`, [elementoId]); }

  async anotarPublicacion(nota: string, autor: string | null, detalles: { versionId: string; accion: 'publicar' | 'retirar' }[], t: Consultas) {
    const nueva = randomUUID();
    await t.consultar(`INSERT INTO contenido.Publicacion (Id, Nota, PublicadoPor) VALUES (@0, @1, @2)`, [nueva, nota, autor]);
    for (const d of detalles) await t.consultar(`INSERT INTO contenido.PublicacionDetalle (PublicacionId, VersionId, Accion) VALUES (@0, @1, @2)`, [nueva, d.versionId, d.accion]);
  }
  ultimasPublicaciones() {
    return this.bd.consultar(`SELECT TOP 8 ${id('p.Id', 'id')}, p.Nota AS nota, u.Nombre AS autor, ${fecha('p.PublicadoEn', 'publicadoEn')}, (SELECT COUNT(*) FROM contenido.PublicacionDetalle d WHERE d.PublicacionId = p.Id) AS cambios
      FROM contenido.Publicacion p LEFT JOIN seguridad.Usuario u ON u.Id = p.PublicadoPor ORDER BY p.PublicadoEn DESC`);
  }
  async versiones(elementoId: string, t: Consultas = this.bd) {
    const filas = await t.consultar<Omit<Fila, 'elementoId' | 'tipo' | 'clave' | 'marca'>>(
      `SELECT TOP 100 ${id('v.Id', 'versionId')}, v.Numero AS numero, v.Estado AS estado, v.Datos AS datos, ${fecha('COALESCE(v.PublicadoEn, v.ModificadoEn)', 'modificadoEn')}, u.Nombre AS autor
       FROM contenido.Version v LEFT JOIN seguridad.Usuario u ON u.Id = v.CreadoPor WHERE v.ElementoId = @0 ORDER BY v.Numero DESC`, [elementoId]);
    return filas.map(({ datos, ...f }) => ({ ...f, datos: JSON.parse(datos) as Record<string, unknown> }));
  }
  /** Versiones de imagen que pertenecen a un mismo archivo, de la más nueva a la más antigua */
  async versionesDeRecurso(recursoId: string, t: Consultas) {
    return (await t.consultar<{ id: string }>(`SELECT ${id('Id', 'id')} FROM multimedia.VersionRecurso WHERE RecursoId = @0 ORDER BY Numero DESC`, [recursoId])).map((f) => f.id);
  }
}
