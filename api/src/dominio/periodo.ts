/** Periodo mensual en formato AAAA-MM (ej. "2026-12"). */
export type Periodo = string;

const RE_PERIODO = /^(\d{4})-(0[1-9]|1[0-2])$/;

export function esPeriodo(valor: string): valor is Periodo {
  return RE_PERIODO.test(valor);
}

export function periodoDe(fecha: Date): Periodo {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}`;
}

export function sumarMeses(periodo: Periodo, meses: number): Periodo {
  const m = RE_PERIODO.exec(periodo);
  if (!m) throw new Error(`Periodo inválido: ${periodo}`);
  const total = Number(m[1]) * 12 + (Number(m[2]) - 1) + meses;
  const anio = Math.floor(total / 12);
  const mes = (total % 12) + 1;
  return `${anio}-${String(mes).padStart(2, '0')}`;
}

/** Fecha (AAAA-MM-DD) del día indicado dentro del periodo, ajustada al último día del mes. */
export function fechaEnPeriodo(periodo: Periodo, dia: number): string {
  const [anio, mes] = periodo.split('-').map(Number);
  const ultimo = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const d = Math.min(Math.max(dia, 1), ultimo);
  return `${periodo}-${String(d).padStart(2, '0')}`;
}
