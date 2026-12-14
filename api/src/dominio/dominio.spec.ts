import { fechaEnPeriodo, sumarMeses } from './periodo.js';
import { generarCuotas, parsearCuotaEnNombre } from './cuotas.js';
import { repartir } from './reparto.js';
import { calcularSaldos } from './saldos.js';

describe('periodo', () => {
  it('suma meses cruzando el año', () => {
    expect(sumarMeses('2026-11', 3)).toBe('2027-02');
    expect(sumarMeses('2026-01', -1)).toBe('2025-12');
  });
  it('ajusta el día al fin de mes', () => {
    expect(fechaEnPeriodo('2026-02', 31)).toBe('2026-02-28');
  });
});

describe('cuotas', () => {
  it('la suma de las cuotas da el total', () => {
    const cuotas = generarCuotas(100000, 3, '2026-12');
    expect(cuotas.map((c) => c.montoCentavos)).toEqual([33334, 33333, 33333]);
    expect(cuotas.map((c) => c.periodo)).toEqual(['2026-12', '2027-01', '2027-02']);
  });
  it('arranca desde una cuota intermedia', () => {
    const cuotas = generarCuotas(90000, 9, '2026-12', 3);
    expect(cuotas).toHaveLength(7);
    expect(cuotas[0]).toEqual({ numero: 3, periodo: '2026-12', montoCentavos: 10000 });
  });
  it('lee la cuota del nombre como en la planilla', () => {
    expect(parsearCuotaEnNombre('S26 Ultra (9/15)')).toEqual({ concepto: 'S26 Ultra', cuota: 9, total: 15 });
    expect(parsearCuotaEnNombre('Spotify')).toEqual({ concepto: 'Spotify', cuota: null, total: null });
  });
});

describe('reparto', () => {
  it('partes iguales sin perder centavos', () => {
    const r = repartir(-786379, {
      tipo: 'partes',
      personas: ['a', 'b', 'c', 'd'].map((personaId) => ({ personaId, partes: 1 })),
    });
    expect(r.reduce((s, p) => s + p.montoCentavos, 0)).toBe(-786379);
  });
  it('porcentaje 25/75', () => {
    const r = repartir(-1000, {
      tipo: 'porcentaje',
      personas: [
        { personaId: 'yo', porcentaje: 25 },
        { personaId: 'otro', porcentaje: 75 },
      ],
    });
    expect(r).toEqual([
      { personaId: 'yo', montoCentavos: -250 },
      { personaId: 'otro', montoCentavos: -750 },
    ]);
  });
});

describe('saldos', () => {
  it('arrastra el saldo anterior y separa cargos de pagos', () => {
    const saldos = calcularSaldos(
      [
        { personaId: 'fete', periodo: '2026-11', montoCentavos: -50000 },
        { personaId: 'fete', periodo: '2026-12', montoCentavos: -20000 },
        { personaId: 'fete', periodo: '2026-12', montoCentavos: 30000 },
        { personaId: 'fete', periodo: '2027-01', montoCentavos: -99999 },
      ],
      '2026-12',
    );
    expect(saldos).toEqual([
      {
        personaId: 'fete',
        saldoAnteriorCentavos: -50000,
        cargosCentavos: -20000,
        pagosCentavos: 30000,
        saldoCentavos: -40000,
      },
    ]);
  });
});
