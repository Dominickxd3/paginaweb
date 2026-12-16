import { Global, Module } from '@nestjs/common';
import { Biblioteca } from './aplicacion/biblioteca';
import { Almacen } from './dominio/almacen';
import { AlmacenEnDisco } from './infraestructura/almacen-en-disco';
import { RepositorioDeRecursos } from './infraestructura/repositorio-de-recursos';
import { ControladorDeArchivos, ControladorDeRecursos } from './presentacion/controladores';

@Global()
@Module({
  providers: [Biblioteca, RepositorioDeRecursos, { provide: Almacen, useClass: AlmacenEnDisco }],
  controllers: [ControladorDeRecursos, ControladorDeArchivos],
  exports: [RepositorioDeRecursos, Biblioteca],
})
export class ModuloDeMultimedia {}
