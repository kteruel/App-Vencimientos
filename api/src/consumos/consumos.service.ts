import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cuenta } from '../cuentas/cuenta.entity.js';
import { generarCuotas } from '../dominio/cuotas.js';
import { esPeriodo } from '../dominio/periodo.js';
import { ReglaReparto, repartir } from '../dominio/reparto.js';
import { Persona } from '../personas/persona.entity.js';
import { Asignacion, Consumo, Cuota } from './consumo.entity.js';

export interface NuevoConsumo {
  cuentaId: string;
  concepto: string;
  fecha: string;
  montoTotalCentavos: number;
  cuotasTotal: number;
  cuotaInicial?: number;
  primerPeriodo: string;
  reparto: ReglaReparto;
}

@Injectable()
export class ConsumosService {
  constructor(
    @InjectRepository(Consumo) private readonly consumos: Repository<Consumo>,
    @InjectRepository(Cuota) private readonly cuotas: Repository<Cuota>,
  ) {}

  /** Crea el consumo con todas sus cuotas y el reparto de cada cuota entre personas. */
  async crear(datos: NuevoConsumo): Promise<Consumo> {
    if (!esPeriodo(datos.primerPeriodo)) throw new BadRequestException('primerPeriodo debe ser AAAA-MM');
    let cuotasCalculadas;
    try {
      cuotasCalculadas = generarCuotas(
        datos.montoTotalCentavos,
        datos.cuotasTotal,
        datos.primerPeriodo,
        datos.cuotaInicial ?? 1,
      );
    } catch (e) {
      throw new BadRequestException((e as Error).message);
    }
    const consumo = this.consumos.create({
      ...datos,
      cuotaInicial: datos.cuotaInicial ?? 1,
      cuenta: { id: datos.cuentaId } as Cuenta,
      cuotas: cuotasCalculadas.map((c) =>
        this.cuotas.create({
          ...c,
          asignaciones: repartir(c.montoCentavos, datos.reparto).map((p) => ({
            persona: { id: p.personaId } as Persona,
            periodo: c.periodo,
            // Negativo: es plata que esa persona debe (como en la planilla).
            montoCentavos: -p.montoCentavos,
          })) as Asignacion[],
        }),
      ),
    });
    return this.consumos.save(consumo);
  }

  /** Cuotas que caen en un periodo, agrupables por tarjeta: es el "resumen" del mes. */
  cuotasDelPeriodo(periodo: string) {
    return this.cuotas.find({
      where: { periodo },
      relations: { consumo: true, asignaciones: true },
      order: { consumo: { concepto: 'ASC' } },
    });
  }

  async totalPorCuenta(periodo: string): Promise<{ cuentaId: string; totalCentavos: number }[]> {
    const filas = await this.cuotas
      .createQueryBuilder('c')
      .innerJoin('c.consumo', 'co')
      .select('co.cuentaId', 'cuentaId')
      .addSelect('SUM(c.montoCentavos)', 'total')
      .where('c.periodo = :periodo', { periodo })
      .groupBy('co.cuentaId')
      .getRawMany<{ cuentaId: string; total: string }>();
    return filas.map((f) => ({ cuentaId: f.cuentaId, totalCentavos: Number(f.total) }));
  }

  eliminar(id: string) {
    return this.consumos.delete({ id });
  }
}
