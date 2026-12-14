import { Pipe, PipeTransform } from '@angular/core';

const formato = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

@Pipe({ name: 'pesos' })
export class PesosPipe implements PipeTransform {
  transform(centavos: number | null | undefined): string {
    return centavos == null ? '—' : formato.format(centavos / 100);
  }
}
