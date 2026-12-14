import { ValueTransformer } from 'typeorm';

/** Postgres devuelve bigint como string; lo pasamos a number (alcanza para montos en centavos). */
export const centavos: ValueTransformer = {
  to: (v?: number | null) => v,
  from: (v?: string | null) => (v === null || v === undefined ? v : Number(v)),
};
