import { Controller, Get, Module } from '@nestjs/common';
import { BaseDeDatos } from '../../compartido/base-de-datos';
import { ErrorDeNegocio } from '../../compartido/errores';
import { Publico } from '../identidad/presentacion/permisos';

@Controller('salud')
@Publico()
export class ControladorDeSalud {
  constructor(private readonly bd: BaseDeDatos) {}
  /** El proceso funciona */
  @Get('vivo') vivo() { return { estado: 'bien' }; }
  /** Puede recibir visitas */
  @Get('listo')
  async listo() {
    await this.bd.consultar('SELECT 1 AS uno').catch(() => { throw new ErrorDeNegocio(503, 'La base de datos no responde.'); });
    return { estado: 'bien' };
  }
}

@Module({ controllers: [ControladorDeSalud] })
export class ModuloDeSalud {}
