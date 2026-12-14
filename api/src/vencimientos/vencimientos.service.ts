import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, DataSource, LessThan, Repository } from 'typeorm';
import { Asignacion } from '../consumos/consumo.entity.js';
import { ConsumosService } from '../consumos/consumos.service.js';
import { Cuenta, TipoCuenta } from '../cuentas/cuenta.entity.js';
import { fechaEnPeriodo, sumarMeses } from '../dominio/periodo.js';
import { repartir } from '../dominio/reparto.js';
import { Persona } from '../personas/persona.entity.js';
import { EstadoVencimiento, Recurrencia, Vencimiento } from './vencimiento.entity.js';

/** Fecha de hoy (AAAA-MM-DD) en la zona horaria del usuario. */
export function hoy(zona = process.env.TZ_USUARIO ?? 'America/Argentina/Buenos_Aires'): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zona }).format(new Date());
}

export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

@Injectable()
export class VencimientosService {
  constructor(
    @InjectRepository(Vencimiento) private readonly vencimientos: Repository<Vencimiento>,
    @InjectRepository(Recurrencia) private readonly recurrencias: Repository<Recurrencia>,
    @InjectRepository(Cuenta) private readonly cuentas: Repository<Cuenta>,
    private readonly consumos: ConsumosService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Arma los vencimientos de un mes: uno por cada recurrencia activa y uno por
   * cada tarjeta con el total de sus cuotas. Se puede correr varias veces.
   */
  async generarPeriodo(periodo: string): Promise<Vencimiento[]> {
    const creados: Vencimiento[] = [];

    for (const r of await this.recurrencias.find({ where: { activa: true } })) {
      if (periodo < r.desde) continue;
      const mesesDesde = this.mesesEntre(r.desde, periodo);
      if (mesesDesde % r.cadaMeses !== 0) continue;
      const existe = await this.vencimientos.exists({ where: { recurrencia: { id: r.id }, periodo } });
      if (existe) continue;
      creados.push(
        await this.vencimientos.save(
          this.vencimientos.create({
            cuenta: r.cuenta,
            recurrencia: r,
            concepto: r.concepto,
            periodo,
            fechaVencimiento: fechaEnPeriodo(periodo, r.dia),
            montoEstimadoCentavos: r.montoEstimadoCentavos,
            reparto: r.reparto,
            avisarDiasAntes: r.avisarDiasAntes,
          }),
        ),
      );
    }

    const totales = await this.consumos.totalPorCuenta(periodo);
    for (const { cuentaId, totalCentavos } of totales) {
      const cuenta = await this.cuentas.findOneBy({ id: cuentaId });
      if (!cuenta || cuenta.tipo !== TipoCuenta.Tarjeta) continue;
      const actual = await this.vencimientos.findOne({ where: { cuenta: { id: cuentaId }, periodo, esResumen: true } });
      if (actual) {
        if (actual.estado === EstadoVencimiento.Pendiente) {
          actual.montoEstimadoCentavos = totalCentavos;
          await this.vencimientos.save(actual);
        }
        continue;
      }
      creados.push(
        await this.vencimientos.save(
          this.vencimientos.create({
            cuenta,
            esResumen: true,
            concepto: `Resumen ${cuenta.nombre}`,
            periodo,
            fechaVencimiento: fechaEnPeriodo(periodo, cuenta.diaVencimiento ?? 10),
            montoEstimadoCentavos: totalCentavos,
          }),
        ),
      );
    }
    return creados;
  }

  /** Pendientes que vencen entre hoy y dentro de `dias`, más los ya vencidos. */
  async proximos(dias = 30) {
    const desde = hoy();
    const [vencidos, proximos] = await Promise.all([
      this.vencimientos.find({
        where: { estado: EstadoVencimiento.Pendiente, fechaVencimiento: LessThan(desde) },
        order: { fechaVencimiento: 'ASC' },
      }),
      this.vencimientos.find({
        where: { estado: EstadoVencimiento.Pendiente, fechaVencimiento: Between(desde, sumarDias(desde, dias)) },
        order: { fechaVencimiento: 'ASC' },
      }),
    ]);
    return { vencidos, proximos };
  }

  delPeriodo(periodo: string) {
    return this.vencimientos.find({ where: { periodo }, order: { fechaVencimiento: 'ASC' } });
  }

  crear(datos: Partial<Vencimiento> & { cuentaId?: string }) {
    const { cuentaId, ...resto } = datos;
    return this.vencimientos.save(
      this.vencimientos.create({ ...resto, cuenta: cuentaId ? ({ id: cuentaId } as Cuenta) : null }),
    );
  }

  crearRecurrencia(datos: Partial<Recurrencia> & { cuentaId?: string }) {
    const { cuentaId, ...resto } = datos;
    return this.recurrencias.save(
      this.recurrencias.create({ ...resto, cuenta: cuentaId ? ({ id: cuentaId } as Cuenta) : null }),
    );
  }

  listarRecurrencias() {
    return this.recurrencias.find({ order: { concepto: 'ASC' } });
  }

  /** Marca pagado y, si el vencimiento se reparte, genera lo que le toca a cada persona. */
  async marcarPagado(id: string, montoPagadoCentavos: number, fechaPago = hoy()) {
    return this.dataSource.transaction(async (tx) => {
      const v = await tx.findOne(Vencimiento, { where: { id } });
      if (!v) throw new NotFoundException('Vencimiento no encontrado');
      v.estado = EstadoVencimiento.Pagado;
      v.montoPagadoCentavos = montoPagadoCentavos;
      v.fechaPago = fechaPago;
      await tx.save(v);
      await tx.delete(Asignacion, { vencimiento: { id } });
      if (v.reparto) {
        const partes = repartir(montoPagadoCentavos, v.reparto);
        await tx.save(
          partes.map((p) =>
            tx.create(Asignacion, {
              vencimiento: v,
              cuota: null,
              persona: { id: p.personaId } as Persona,
              periodo: v.periodo,
              montoCentavos: -p.montoCentavos,
            }),
          ),
        );
      }
      return v;
    });
  }

  async desmarcarPagado(id: string) {
    await this.vencimientos.update({ id }, { estado: EstadoVencimiento.Pendiente, montoPagadoCentavos: null, fechaPago: null });
    await this.dataSource.getRepository(Asignacion).delete({ vencimiento: { id } });
  }

  /** Vencimientos pendientes que ya entran en su ventana de aviso y no se avisaron hoy. */
  async paraAvisar(fecha = hoy()): Promise<Vencimiento[]> {
    const candidatos = await this.vencimientos.find({
      where: { estado: EstadoVencimiento.Pendiente, fechaVencimiento: LessThan(sumarDias(fecha, 31)) },
      order: { fechaVencimiento: 'ASC' },
    });
    return candidatos.filter((v) => {
      if (v.ultimoAviso === fecha) return false;
      const limite = sumarDias(fecha, v.avisarDiasAntes);
      // Avisa al entrar en la ventana, el día del vencimiento y mientras esté vencido.
      return v.fechaVencimiento === limite || v.fechaVencimiento <= fecha;
    });
  }

  marcarAvisado(ids: string[], fecha = hoy()) {
    return ids.length ? this.vencimientos.update(ids, { ultimoAviso: fecha }) : Promise.resolve();
  }

  private mesesEntre(desde: string, hasta: string): number {
    let n = 0;
    let p = desde;
    while (p < hasta) {
      p = sumarMeses(p, 1);
      n++;
    }
    return n;
  }
}
