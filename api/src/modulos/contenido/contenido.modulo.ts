import { Global, Module } from '@nestjs/common';
import { Contenidos } from './aplicacion/contenidos';
import { RepositorioDeContenido } from './infraestructura/repositorio-de-contenido';
import { ControladorDeContenido, ControladorPublico } from './presentacion/controladores';

@Global()
@Module({ providers: [Contenidos, RepositorioDeContenido], controllers: [ControladorDeContenido, ControladorPublico], exports: [Contenidos, RepositorioDeContenido] })
export class ModuloDeContenido {}
