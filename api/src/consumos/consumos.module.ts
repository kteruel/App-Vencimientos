import { Body, Controller, Delete, Get, Module, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Min, MinLength, ValidateNested, IsArray, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';
import { Asignacion, Consumo, Cuota } from './consumo.entity.js';
import { ConsumosService } from './consumos.service.js';

class PesoPersonaDto {
  @IsUUID() personaId: string;
  @IsOptional() @IsNumber() partes?: number;
  @IsOptional() @IsNumber() porcentaje?: number;
}

class RepartoDto {
  @IsIn(['partes', 'porcentaje']) tipo: 'partes' | 'porcentaje';
  @IsArray() @ValidateNested({ each: true }) @Type(() => PesoPersonaDto) personas: PesoPersonaDto[];
}

class ConsumoDto {
  @IsUUID() cuentaId: string;
  @IsString() @MinLength(1) concepto: string;
  @IsDateString() fecha: string;
  @IsInt() montoTotalCentavos: number;
  @IsInt() @Min(1) cuotasTotal: number;
  @IsOptional() @IsInt() @Min(1) cuotaInicial?: number;
  @Matches(/^\d{4}-\d{2}$/) primerPeriodo: string;
  @ValidateNested() @Type(() => RepartoDto) reparto: RepartoDto;
}

@Controller('consumos')
export class ConsumosController {
  constructor(private readonly consumos: ConsumosService) {}

  @Post() crear(@Body() dto: ConsumoDto) {
    const reparto =
      dto.reparto.tipo === 'partes'
        ? { tipo: 'partes' as const, personas: dto.reparto.personas.map((p) => ({ personaId: p.personaId, partes: p.partes ?? 1 })) }
        : { tipo: 'porcentaje' as const, personas: dto.reparto.personas.map((p) => ({ personaId: p.personaId, porcentaje: p.porcentaje ?? 0 })) };
    return this.consumos.crear({ ...dto, reparto });
  }

  @Get('cuotas') cuotas(@Query('periodo') periodo: string) {
    return this.consumos.cuotasDelPeriodo(periodo);
  }

  @Get('resumen') resumen(@Query('periodo') periodo: string) {
    return this.consumos.totalPorCuenta(periodo);
  }

  @Delete(':id') eliminar(@Param('id', ParseUUIDPipe) id: string) {
    return this.consumos.eliminar(id);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Consumo, Cuota, Asignacion])],
  controllers: [ConsumosController],
  providers: [ConsumosService],
  exports: [ConsumosService, TypeOrmModule],
})
export class ConsumosModule {}
