import { Periodo, sumarMeses } from './periodo.js';

export interface CuotaCalculada {
  numero: number;
  periodo: Periodo;
  montoCentavos: number;
}

/**
 * Divide un consumo en N cuotas mensuales. El redondeo se lo lleva la primera
 * cuota, así la suma de las cuotas da exactamente el total.
 * `cuotaInicial` permite cargar un consumo que ya va por la cuota 3 de 9 (como en la planilla).
 */
export function generarCuotas(
  montoTotalCentavos: number,
  cuotasTotal: number,
  primerPeriodo: Periodo,
  cuotaInicial = 1,
): CuotaCalculada[] {
  if (!Number.isInteger(cuotasTotal) || cuotasTotal < 1) {
    throw new Error('cuotasTotal debe ser un entero mayor a 0');
  }
  if (cuotaInicial < 1 || cuotaInicial > cuotasTotal) {
    throw new Error('cuotaInicial fuera de rango');
  }
  const base = Math.trunc(montoTotalCentavos / cuotasTotal);
  const resto = montoTotalCentavos - base * cuotasTotal;
  const cuotas: CuotaCalculada[] = [];
  for (let numero = cuotaInicial; numero <= cuotasTotal; numero++) {
    cuotas.push({
      numero,
      periodo: sumarMeses(primerPeriodo, numero - cuotaInicial),
      montoCentavos: numero === 1 ? base + resto : base,
    });
  }
  return cuotas;
}

/** Lee "S26 Ultra (9/15)" y devuelve { concepto: "S26 Ultra", cuota: 9, total: 15 }. */
export function parsearCuotaEnNombre(nombre: string): {
  concepto: string;
  cuota: number | null;
  total: number | null;
} {
  const m = /^(.*?)\s*\((\d+)\s*\/\s*(\d+)\)\s*$/.exec(nombre.trim());
  if (!m) return { concepto: nombre.trim(), cuota: null, total: null };
  return { concepto: m[1].trim(), cuota: Number(m[2]), total: Number(m[3]) };
}
