import { Body, Controller, Get, Module, Post } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, Min, MinLength } from 'class-validator';
import { Repository } from 'typeorm';
import { Cuenta, TipoCuenta, Ubicacion } from './cuenta.entity.js';

class CuentaDto {
  @IsString() @MinLength(1) nombre: string;
  @IsEnum(TipoCuenta) tipo: TipoCuenta;
  @IsOptional() @IsUUID() ubicacionId?: string;
  @IsOptional() @IsInt() @Min(1) @Max(31) diaCierre?: number;
  @IsOptional() @IsInt() @Min(1) @Max(31) diaVencimiento?: number;
}

class UbicacionDto {
  @IsString() @MinLength(1) nombre: string;
}

@Controller()
export class CuentasController {
  constructor(
    @InjectRepository(Cuenta) private readonly cuentas: Repository<Cuenta>,
    @InjectRepository(Ubicacion) private readonly ubicaciones: Repository<Ubicacion>,
  ) {}

  @Get('cuentas') listar() {
    return this.cuentas.find({ order: { tipo: 'ASC', nombre: 'ASC' } });
  }

  @Post('cuentas') crear(@Body() { ubicacionId, ...dto }: CuentaDto) {
    return this.cuentas.save(
      this.cuentas.create({ ...dto, ubicacion: ubicacionId ? ({ id: ubicacionId } as Ubicacion) : null }),
    );
  }

  @Get('ubicaciones') listarUbicaciones() {
    return this.ubicaciones.find({ order: { nombre: 'ASC' } });
  }

  @Post('ubicaciones') crearUbicacion(@Body() dto: UbicacionDto) {
    return this.ubicaciones.save(this.ubicaciones.create(dto));
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Cuenta, Ubicacion])],
  controllers: [CuentasController],
  exports: [TypeOrmModule],
})
export class CuentasModule {}
