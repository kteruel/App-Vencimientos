import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { centavos } from '../comun/centavos.transformer.js';
import { Persona } from '../personas/persona.entity.js';

/** Lo que te paga cada persona (fila PAGO de la planilla). */
@Entity('pago_persona')
export class PagoPersona {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Persona, { eager: true, onDelete: 'CASCADE' })
  persona: Persona;

  @Column({ type: 'date' })
  fecha: string;

  /** Mes al que se imputa el pago (AAAA-MM). */
  @Column({ length: 7 })
  periodo: string;

  /** Positivo = pago recibido. Negativo = ajuste (saldo inicial, préstamo). */
  @Column({ type: 'bigint', transformer: centavos })
  montoCentavos: number;

  @Column({ type: 'varchar', nullable: true })
  nota: string | null;

  @CreateDateColumn()
  creadoEn: Date;
}
