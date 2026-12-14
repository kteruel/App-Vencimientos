import { Column, CreateDateColumn, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { centavos } from '../comun/centavos.transformer.js';
import { Cuenta } from '../cuentas/cuenta.entity.js';
import type { ReglaReparto } from '../dominio/reparto.js';
import { Persona } from '../personas/persona.entity.js';
import { Vencimiento } from '../vencimientos/vencimiento.entity.js';

/** Un consumo de tarjeta (o gasto suelto) que puede ir en cuotas y repartirse entre personas. */
@Entity('consumo')
export class Consumo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Cuenta, { eager: true, onDelete: 'RESTRICT' })
  cuenta: Cuenta;

  @Column()
  concepto: string;

  @Column({ type: 'date' })
  fecha: string;

  @Column({ type: 'bigint', transformer: centavos })
  montoTotalCentavos: number;

  @Column({ type: 'smallint', default: 1 })
  cuotasTotal: number;

  /** Cuota con la que entra el consumo (para cargar algo que ya va por la 3/9). */
  @Column({ type: 'smallint', default: 1 })
  cuotaInicial: number;

  /** Periodo (AAAA-MM) del resumen donde cae la cuota inicial. */
  @Column({ length: 7 })
  primerPeriodo: string;

  @Column({ type: 'jsonb' })
  reparto: ReglaReparto;

  @OneToMany(() => Cuota, (c) => c.consumo, { cascade: true })
  cuotas: Cuota[];

  @CreateDateColumn()
  creadoEn: Date;
}

@Entity('cuota')
export class Cuota {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Consumo, (c) => c.cuotas, { onDelete: 'CASCADE' })
  consumo: Consumo;

  @Column({ type: 'smallint' })
  numero: number;

  @Column({ length: 7 })
  periodo: string;

  @Column({ type: 'bigint', transformer: centavos })
  montoCentavos: number;

  @OneToMany(() => Asignacion, (a) => a.cuota, { cascade: true })
  asignaciones: Asignacion[];
}

/** Qué parte de cada cuota le toca a cada persona. Es lo que alimenta los saldos. */
@Entity('asignacion')
export class Asignacion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Viene de una cuota de tarjeta... */
  @ManyToOne(() => Cuota, (c) => c.asignaciones, { nullable: true, onDelete: 'CASCADE' })
  cuota: Cuota | null;

  /** ...o de un vencimiento pagado que se reparte (ej. gastos en común 25/75). */
  @ManyToOne(() => Vencimiento, { nullable: true, onDelete: 'CASCADE' })
  vencimiento: Vencimiento | null;

  @ManyToOne(() => Persona, { eager: true, onDelete: 'CASCADE' })
  persona: Persona;

  @Column({ length: 7 })
  periodo: string;

  @Column({ type: 'bigint', transformer: centavos })
  montoCentavos: number;
}
