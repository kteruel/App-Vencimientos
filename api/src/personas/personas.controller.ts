import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';
import { PersonasService } from './personas.service.js';

class PersonaDto {
  @IsString() @MinLength(1) nombre: string;
  @IsOptional() @IsBoolean() esYo?: boolean;
  @IsOptional() @IsBoolean() activa?: boolean;
}

@Controller('personas')
export class PersonasController {
  constructor(private readonly personas: PersonasService) {}

  @Get() listar() {
    return this.personas.listar();
  }

  @Post() crear(@Body() dto: PersonaDto) {
    return this.personas.crear(dto);
  }

  @Patch(':id') actualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: Partial<PersonaDto>) {
    return this.personas.actualizar(id, dto);
  }
}
