import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

export enum TipoCuenta {
  Tarjeta = 'tarjeta',
  Servicio = 'servicio',
  Otro = 'otro',
}

/** Agrupa servicios por casa: Yerbal, White, Floresta, Manzoni. */
@Entity('ubicacion')
export class Ubicacion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  nombre: string;
}

@Entity('cuenta')
export class Cuenta {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string;

  @Column({ type: 'varchar', default: TipoCuenta.Otro })
  tipo: TipoCuenta;

  @ManyToOne(() => Ubicacion, { nullable: true, eager: true, onDelete: 'SET NULL' })
  ubicacion: Ubicacion | null;

  /** Tarjetas: día de cierre del resumen. */
  @Column({ type: 'smallint', nullable: true })
  diaCierre: number | null;

  /** Tarjetas y servicios: día habitual de vencimiento. */
  @Column({ type: 'smallint', nullable: true })
  diaVencimiento: number | null;

  @Column({ default: true })
  activa: boolean;
}
