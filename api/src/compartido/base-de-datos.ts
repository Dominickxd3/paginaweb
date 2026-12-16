import { Global, Inject, Injectable, Module, type OnApplicationShutdown } from '@nestjs/common';
import { DataSource, type QueryRunner } from 'typeorm';
import { CONFIGURACION, type Configuracion } from './configuracion';
import { Inicial1765900000000 } from './migraciones/1765900000000-inicial';

export function crearFuente(c: Configuracion, base = c.BD_NOMBRE): DataSource {
  const comun = { type: 'mssql' as const, migrations: [Inicial1765900000000], migrationsTableName: 'Migracion', synchronize: false, logging: false };
  const confiar = c.BD_CONFIAR_CERTIFICADO === 'si';
  if (c.BD_USUARIO) {
    return new DataSource({ ...comun, host: c.BD_SERVIDOR, port: c.BD_PUERTO, username: c.BD_USUARIO, password: c.BD_CLAVE, database: base, options: { encrypt: true, trustServerCertificate: confiar } });
  }
  return new DataSource({
    ...comun,
    host: c.BD_SERVIDOR,
    database: base,
    driver: require('mssql/msnodesqlv8'),
    extra: { connectionString: `Driver={ODBC Driver 18 for SQL Server};Server=${c.BD_SERVIDOR};Database=${base};Trusted_Connection=yes;TrustServerCertificate=${confiar ? 'yes' : 'no'};` },
  });
}

/** Quien ejecuta consultas: la base o una transacción abierta */
export interface Consultas { consultar<T = Record<string, unknown>>(sql: string, valores?: unknown[]): Promise<T[]> }

const desde = (origen: DataSource | QueryRunner): Consultas => ({
  consultar: async (sql, valores = []) => ((await origen.query(sql, valores)) ?? []) as never,
});

@Injectable()
export class BaseDeDatos implements Consultas, OnApplicationShutdown {
  constructor(@Inject(DataSource) readonly fuente: DataSource) {}

  consultar<T = Record<string, unknown>>(sql: string, valores: unknown[] = []) {
    return desde(this.fuente).consultar<T>(sql, valores);
  }

  async transaccion<T>(tarea: (t: Consultas) => Promise<T>): Promise<T> {
    const corredor = this.fuente.createQueryRunner();
    await corredor.connect();
    try {
      await corredor.startTransaction();
      const r = await tarea(desde(corredor));
      await corredor.commitTransaction();
      return r;
    } catch (e) {
      if (corredor.isTransactionActive) await corredor.rollbackTransaction().catch(() => {});
      throw e;
    } finally {
      await corredor.release();
    }
  }

  async onApplicationShutdown() {
    if (this.fuente.isInitialized) await this.fuente.destroy();
  }
}

/** Evita que dos personas hagan a la vez algo que debe ocurrir en orden. Se libera al terminar la transacción. */
export async function bloquear(t: Consultas, nombre: string) {
  await t.consultar(`DECLARE @r int; EXEC @r = sp_getapplock @Resource = @0, @LockMode = 'Exclusive', @LockTimeout = 10000; IF @r < 0 THROW 50001, 'Ocupado', 1;`, [nombre]);
}

export const fecha = (columna: string, alias: string) => `CONVERT(varchar(23), ${columna}, 126) + 'Z' AS ${alias}`;
export const id = (columna: string, alias: string) => `LOWER(CONVERT(char(36), ${columna})) AS ${alias}`;
export const marca = (columna: string, alias: string) => `CONVERT(varchar(18), CONVERT(binary(8), ${columna}), 1) AS ${alias}`;

@Global()
@Module({
  providers: [
    { provide: DataSource, inject: [CONFIGURACION], useFactory: (c: Configuracion) => crearFuente(c).initialize() },
    BaseDeDatos,
  ],
  exports: [BaseDeDatos],
})
export class ModuloDeBaseDeDatos {}
