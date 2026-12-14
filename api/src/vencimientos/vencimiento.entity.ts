import { Column, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { centavos } from '../comun/centavos.transformer.js';
import { Cuenta } from '../cuentas/cuenta.entity.js';
import type { ReglaReparto } from '../dominio/reparto.js';

/** Plantilla de algo que vence todos los meses (ABL, Edesur, Spotify...). */
@Entity('recurrencia')
export class Recurrencia {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Cuenta, { eager: true, nullable: true, onDelete: 'SET NULL' })
  cuenta: Cuenta | null;

  @Column()
  concepto: string;

  /** Día del mes en que vence. */
  @Column({ type: 'smallint' })
  dia: number;

  /** Cada cuántos meses (1 = mensual, 2 = bimestral). */
  @Column({ type: 'smallint', default: 1 })
  cadaMeses: number;

  /** Periodo desde el que se generan vencimientos (AAAA-MM). */
  @Column({ length: 7 })
  desde: string;

  @Column({ type: 'bigint', transformer: centavos, nullable: true })
  montoEstimadoCentavos: number | null;

  @Column({ type: 'jsonb', nullable: true })
  reparto: ReglaReparto | null;

  @Column({ type: 'smallint', default: 3 })
  avisarDiasAntes: number;

  @Column({ default: true })
  activa: boolean;
}

export enum EstadoVencimiento {
  Pendiente = 'pendiente',
  Pagado = 'pagado',
}

@Entity('vencimiento')
@Index(['recurrencia', 'periodo'], { unique: true, where: '"recurrenciaId" IS NOT NULL' })
@Index(['cuenta', 'periodo', 'esResumen'], { unique: true, where: '"esResumen" = true' })
export class Vencimiento {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Cuenta, { eager: true, nullable: true, onDelete: 'SET NULL' })
  cuenta: Cuenta | null;

  @ManyToOne(() => Recurrencia, { nullable: true, onDelete: 'SET NULL' })
  recurrencia: Recurrencia | null;

  /** true = es el total del resumen de una tarjeta, calculado desde las cuotas. */
  @Column({ default: false })
  esResumen: boolean;

  @Column()
  concepto: string;

  @Column({ length: 7 })
  periodo: string;

  @Column({ type: 'date' })
  fechaVencimiento: string;

  @Column({ type: 'bigint', transformer: centavos, nullable: true })
  montoEstimadoCentavos: number | null;

  @Column({ type: 'varchar', default: EstadoVencimiento.Pendiente })
  estado: EstadoVencimiento;

  @Column({ type: 'bigint', transformer: centavos, nullable: true })
  montoPagadoCentavos: number | null;

  @Column({ type: 'date', nullable: true })
  fechaPago: string | null;

  @Column({ type: 'jsonb', nullable: true })
  reparto: ReglaReparto | null;

  @Column({ type: 'smallint', default: 3 })
  avisarDiasAntes: number;

  /** Para no mandar el mismo aviso dos veces. */
  @Column({ type: 'date', nullable: true })
  ultimoAviso: string | null;
}
