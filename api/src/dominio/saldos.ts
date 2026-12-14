import { Periodo } from './periodo.js';

export interface MovimientoPersona {
  personaId: string;
  periodo: Periodo;
  /** Negativo = la persona te debe (gasto asignado). Positivo = la persona te pagó. */
  montoCentavos: number;
}

export interface SaldoPersona {
  personaId: string;
  saldoAnteriorCentavos: number;
  cargosCentavos: number;
  pagosCentavos: number;
  saldoCentavos: number;
}

/**
 * Reemplaza las filas TOTAL / PAGO / "mes anterior" de la planilla:
 * saldo = saldo de todo lo anterior al periodo + cargos del periodo + pagos del periodo.
 */
export function calcularSaldos(
  movimientos: MovimientoPersona[],
  periodo: Periodo,
  saldosIniciales: Record<string, number> = {},
): SaldoPersona[] {
  const porPersona = new Map<string, SaldoPersona>();
  const obtener = (personaId: string) => {
    let s = porPersona.get(personaId);
    if (!s) {
      s = {
        personaId,
        saldoAnteriorCentavos: saldosIniciales[personaId] ?? 0,
        cargosCentavos: 0,
        pagosCentavos: 0,
        saldoCentavos: 0,
      };
      porPersona.set(personaId, s);
    }
    return s;
  };
  for (const id of Object.keys(saldosIniciales)) obtener(id);
  for (const m of movimientos) {
    if (m.periodo > periodo) continue;
    const s = obtener(m.personaId);
    if (m.periodo < periodo) s.saldoAnteriorCentavos += m.montoCentavos;
    else if (m.montoCentavos < 0) s.cargosCentavos += m.montoCentavos;
    else s.pagosCentavos += m.montoCentavos;
  }
  for (const s of porPersona.values()) {
    s.saldoCentavos = s.saldoAnteriorCentavos + s.cargosCentavos + s.pagosCentavos;
  }
  return [...porPersona.values()];
}
