import { Logger } from '@nestjs/common';
import { crearAplicacion } from './aplicacion';
import { leerConfiguracion } from './compartido/configuracion';

async function arrancar() {
  const c = leerConfiguracion();
  const app = await crearAplicacion(c);
  await app.listen(c.PUERTO, c.DIRECCION);
  new Logger('API').log(`Panel listo en ${c.ORIGEN_PANEL}`);
}
arrancar().catch((e: unknown) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
