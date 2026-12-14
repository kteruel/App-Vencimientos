import { Controller, Get, Injectable, Module, Query } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
import { Asignacion } from '../consumos/consumo.entity.js';
import { periodoDe } from '../dominio/periodo.js';
import { calcularSaldos, MovimientoPersona } from '../dominio/saldos.js';
import { PagoPersona } from '../pagos/pago-persona.entity.js';
import { Persona } from '../personas/persona.entity.js';

@Injectable()
export class SaldosService {
  constructor(
    @InjectRepository(Asignacion) private readonly asignaciones: Repository<Asignacion>,
    @InjectRepository(PagoPersona) private readonly pagos: Repository<PagoPersona>,
    @InjectRepository(Persona) private readonly personas: Repository<Persona>,
  ) {}

  /** Cuánto te debe cada persona al cierre del periodo (reemplaza TOTAL / PAGO / mes anterior). */
  async saldos(periodo: string) {
    const [asignaciones, pagos, personas] = await Promise.all([
      this.asignaciones.find({ where: { periodo: LessThanOrEqual(periodo) } }),
      this.pagos.find({ where: { periodo: LessThanOrEqual(periodo) } }),
      this.personas.find({ where: { esYo: false } }),
    ]);
    const ids = new Set(personas.map((p) => p.id));
    const movimientos: MovimientoPersona[] = [
      ...asignaciones.map((a) => ({ personaId: a.persona.id, periodo: a.periodo, montoCentavos: a.montoCentavos })),
      ...pagos.map((p) => ({ personaId: p.persona.id, periodo: p.periodo, montoCentavos: p.montoCentavos })),
    ].filter((m) => ids.has(m.personaId));
    const saldos = calcularSaldos(movimientos, periodo);
    return personas.map((p) => ({
      persona: p,
      ...(saldos.find((s) => s.personaId === p.id) ?? {
        personaId: p.id,
        saldoAnteriorCentavos: 0,
        cargosCentavos: 0,
        pagosCentavos: 0,
        saldoCentavos: 0,
      }),
    }));
  }
}

@Controller('saldos')
export class SaldosController {
  constructor(private readonly svc: SaldosService) {}

  @Get() saldos(@Query('periodo') periodo?: string) {
    return this.svc.saldos(periodo ?? periodoDe(new Date()));
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Asignacion, PagoPersona, Persona])],
  controllers: [SaldosController],
  providers: [SaldosService],
})
export class SaldosModule {}
