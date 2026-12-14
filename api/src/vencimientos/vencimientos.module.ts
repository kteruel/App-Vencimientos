import { Body, Controller, Delete, Get, Module, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IsDateString, IsInt, IsOptional, IsString, IsUUID, Matches, Max, Min, MinLength } from 'class-validator';
import { ConsumosModule } from '../consumos/consumos.module.js';
import { CuentasModule } from '../cuentas/cuentas.controller.js';
import { Recurrencia, Vencimiento } from './vencimiento.entity.js';
import { VencimientosService } from './vencimientos.service.js';

class VencimientoDto {
  @IsOptional() @IsUUID() cuentaId?: string;
  @IsString() @MinLength(1) concepto: string;
  @Matches(/^\d{4}-\d{2}$/) periodo: string;
  @IsDateString() fechaVencimiento: string;
  @IsOptional() @IsInt() montoEstimadoCentavos?: number;
  @IsOptional() @IsInt() @Min(0) avisarDiasAntes?: number;
}

class RecurrenciaDto {
  @IsOptional() @IsUUID() cuentaId?: string;
  @IsString() @MinLength(1) concepto: string;
  @IsInt() @Min(1) @Max(31) dia: number;
  @IsOptional() @IsInt() @Min(1) cadaMeses?: number;
  @Matches(/^\d{4}-\d{2}$/) desde: string;
  @IsOptional() @IsInt() montoEstimadoCentavos?: number;
  @IsOptional() @IsInt() @Min(0) avisarDiasAntes?: number;
}

class PagarDto {
  @IsInt() montoPagadoCentavos: number;
  @IsOptional() @IsDateString() fechaPago?: string;
}

@Controller()
export class VencimientosController {
  constructor(private readonly svc: VencimientosService) {}

  @Get('vencimientos/proximos') proximos(@Query('dias') dias?: string) {
    return this.svc.proximos(dias ? Number(dias) : 30);
  }

  @Get('vencimientos') delPeriodo(@Query('periodo') periodo: string) {
    return this.svc.delPeriodo(periodo);
  }

  @Post('vencimientos') crear(@Body() dto: VencimientoDto) {
    return this.svc.crear(dto);
  }

  @Post('vencimientos/generar/:periodo') generar(@Param('periodo') periodo: string) {
    return this.svc.generarPeriodo(periodo);
  }

  @Post('vencimientos/:id/pagar') pagar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PagarDto) {
    return this.svc.marcarPagado(id, dto.montoPagadoCentavos, dto.fechaPago);
  }

  @Delete('vencimientos/:id/pagar') despagar(@Param('id', ParseUUIDPipe) id: string) {
    return this.svc.desmarcarPagado(id);
  }

  @Get('recurrencias') recurrencias() {
    return this.svc.listarRecurrencias();
  }

  @Post('recurrencias') crearRecurrencia(@Body() dto: RecurrenciaDto) {
    return this.svc.crearRecurrencia(dto);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Vencimiento, Recurrencia]), ConsumosModule, CuentasModule],
  controllers: [VencimientosController],
  providers: [VencimientosService],
  exports: [VencimientosService],
})
export class VencimientosModule {}
