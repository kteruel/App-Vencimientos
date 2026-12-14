export type ReglaReparto =
  | { tipo: 'partes'; personas: { personaId: string; partes: number }[] }
  | { tipo: 'porcentaje'; personas: { personaId: string; porcentaje: number }[] };

export interface ParteAsignada {
  personaId: string;
  montoCentavos: number;
}

/**
 * Reparte un monto entre personas. Garantiza que la suma de las partes sea
 * exactamente el monto: los centavos que sobran por redondeo van a las
 * primeras personas de la lista.
 */
export function repartir(montoCentavos: number, regla: ReglaReparto): ParteAsignada[] {
  const pesos =
    regla.tipo === 'partes'
      ? regla.personas.map((p) => p.partes)
      : regla.personas.map((p) => p.porcentaje);
  const totalPeso = pesos.reduce((a, b) => a + b, 0);
  if (regla.personas.length === 0 || totalPeso <= 0) {
    throw new Error('El reparto necesita al menos una persona con peso positivo');
  }
  if (regla.tipo === 'porcentaje' && Math.abs(totalPeso - 100) > 1e-9) {
    throw new Error('Los porcentajes tienen que sumar 100');
  }
  const brutos = pesos.map((w) => (montoCentavos * w) / totalPeso);
  const partes = brutos.map((b) => Math.trunc(b));
  let resto = montoCentavos - partes.reduce((a, b) => a + b, 0);
  const paso = Math.sign(resto);
  for (let i = 0; resto !== 0; i = (i + 1) % partes.length) {
    partes[i] += paso;
    resto -= paso;
  }
  return regla.personas.map((p, i) => ({ personaId: p.personaId, montoCentavos: partes[i] }));
}
