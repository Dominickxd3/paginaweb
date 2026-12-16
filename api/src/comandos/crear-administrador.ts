import { NestFactory } from '@nestjs/core';
import { z } from 'zod';
import { ModuloPrincipal } from '../aplicacion';
import { leerConfiguracion } from '../compartido/configuracion';
import { Usuarios } from '../modulos/identidad/aplicacion/usuarios';

async function crear() {
  const [correo, ...nombre] = process.argv.slice(2);
  const datos = z.object({ correo: z.string().toLowerCase().pipe(z.email()), nombre: z.string().min(2).max(80) }).safeParse({ correo, nombre: nombre.join(' ') });
  if (!datos.success) throw new Error('Uso: npm run crear-administrador -- correo@empresa.pe "Nombre Apellido"');
  const app = await NestFactory.createApplicationContext(ModuloPrincipal.con(leerConfiguracion()), { logger: ['error'] });
  try {
    const { claveTemporal } = await app.get(Usuarios).crear({ ...datos.data, rol: 'administrador' }, { usuarioId: null });
    console.log(`\nAdministrador creado: ${datos.data.correo}\nClave temporal: ${claveTemporal}\n\nGuárdala ahora: no se vuelve a mostrar. Al entrar te pedirá cambiarla.\n`);
  } finally { await app.close(); }
}
crear().then(() => process.exit(0), (e: unknown) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
