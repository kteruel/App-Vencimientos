import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('persona')
export class Persona {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string;

  /** La persona dueña de la app ("Yo" en la planilla). */
  @Column({ default: false })
  esYo: boolean;

  @Column({ default: true })
  activa: boolean;
}
