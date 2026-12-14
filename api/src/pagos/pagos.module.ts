import { Body, Controller, Get, Module, Post, Query } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { IsDateString, IsInt, IsOptional, IsString, IsUUID, NotEquals } from 'class-validator';
import { Repository } from 'typeorm';
import { Persona } from '../personas/persona.entity.js';
import { PagoPersona } from './pago-persona.entity.js';

class PagoDto {
  @IsUUID() personaId: string;
  @IsDateString() fecha: string;
  @IsOptional() @IsString() periodo?: string;
  /** Positivo = te pagó. Negativo = ajuste de deuda (ej. saldo inicial al migrar). */
  @IsInt() @NotEquals(0) montoCentavos: number;
  @IsOptional() @IsString() nota?: string;
}

@Controller('pagos')
export class PagosController {
  constructor(@InjectRepository(PagoPersona) private readonly repo: Repository<PagoPersona>) {}

  @Get() listar(@Query('periodo') periodo?: string) {
    return this.repo.find({ where: periodo ? { periodo } : {}, order: { fecha: 'DESC' } });
  }

  @Post() crear(@Body() { personaId, ...dto }: PagoDto) {
    return this.repo.save(
      this.repo.create({
        ...dto,
        nota: dto.nota ?? null,
        periodo: dto.periodo ?? dto.fecha.slice(0, 7),
        persona: { id: personaId } as Persona,
      }),
    );
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([PagoPersona])],
  controllers: [PagosController],
  exports: [TypeOrmModule],
})
export class PagosModule {}
