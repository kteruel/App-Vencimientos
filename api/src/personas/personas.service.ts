import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Persona } from './persona.entity.js';

@Injectable()
export class PersonasService {
  constructor(@InjectRepository(Persona) private readonly repo: Repository<Persona>) {}

  listar() {
    return this.repo.find({ order: { esYo: 'DESC', nombre: 'ASC' } });
  }

  crear(datos: Pick<Persona, 'nombre'> & Partial<Persona>) {
    return this.repo.save(this.repo.create(datos));
  }

  async actualizar(id: string, datos: Partial<Persona>) {
    const persona = await this.repo.findOneBy({ id });
    if (!persona) throw new NotFoundException('Persona no encontrada');
    return this.repo.save(Object.assign(persona, datos));
  }
}
