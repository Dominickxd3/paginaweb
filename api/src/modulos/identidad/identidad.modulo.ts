import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Acceso } from './aplicacion/acceso';
import { Usuarios } from './aplicacion/usuarios';
import { Cifrado } from './infraestructura/cifrado';
import { RepositorioDeUsuarios } from './infraestructura/repositorio-de-usuarios';
import { ControladorDeAcceso, ControladorDeUsuarios } from './presentacion/controladores';
import { Guardia } from './presentacion/guardia';

@Global()
@Module({
  providers: [Acceso, Usuarios, Cifrado, RepositorioDeUsuarios, { provide: APP_GUARD, useClass: Guardia }],
  controllers: [ControladorDeAcceso, ControladorDeUsuarios],
  exports: [RepositorioDeUsuarios, Usuarios],
})
export class ModuloDeIdentidad {}
