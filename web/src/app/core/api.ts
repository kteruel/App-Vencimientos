import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

export interface Persona { id: string; nombre: string; esYo: boolean; activa: boolean }
export interface Cuenta { id: string; nombre: string; tipo: 'tarjeta' | 'servicio' | 'otro'; diaVencimiento: number | null }
export interface Vencimiento {
  id: string;
  concepto: string;
  periodo: string;
  fechaVencimiento: string;
  montoEstimadoCentavos: number | null;
  montoPagadoCentavos: number | null;
  estado: 'pendiente' | 'pagado';
  esResumen: boolean;
  cuenta: Cuenta | null;
}
export interface Saldo {
  persona: Persona;
  saldoAnteriorCentavos: number;
  cargosCentavos: number;
  pagosCentavos: number;
  saldoCentavos: number;
}
export interface NuevoConsumo {
  cuentaId: string;
  concepto: string;
  fecha: string;
  montoTotalCentavos: number;
  cuotasTotal: number;
  cuotaInicial?: number;
  primerPeriodo: string;
  reparto: { tipo: 'partes'; personas: { personaId: string; partes: number }[] };
}

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl;

  personas() { return this.http.get<Persona[]>(`${this.url}/personas`); }
  cuentas() { return this.http.get<Cuenta[]>(`${this.url}/cuentas`); }
  proximos(dias = 30) {
    return this.http.get<{ vencidos: Vencimiento[]; proximos: Vencimiento[] }>(`${this.url}/vencimientos/proximos`, { params: { dias } });
  }
  vencimientosDelPeriodo(periodo: string) { return this.http.get<Vencimiento[]>(`${this.url}/vencimientos`, { params: { periodo } }); }
  generarPeriodo(periodo: string) { return this.http.post<Vencimiento[]>(`${this.url}/vencimientos/generar/${periodo}`, {}); }
  pagar(id: string, montoPagadoCentavos: number) {
    return this.http.post<Vencimiento>(`${this.url}/vencimientos/${id}/pagar`, { montoPagadoCentavos });
  }
  crearConsumo(datos: NuevoConsumo) { return this.http.post(`${this.url}/consumos`, datos); }
  saldos(periodo: string) { return this.http.get<Saldo[]>(`${this.url}/saldos`, { params: { periodo } }); }
  registrarPago(personaId: string, fecha: string, montoCentavos: number) {
    return this.http.post(`${this.url}/pagos`, { personaId, fecha, montoCentavos });
  }
}

export function periodoActual(): string {
  return new Date().toISOString().slice(0, 7);
}

export function hoyIso(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
}

/** "12.345,67" o "12345.67" -> centavos */
export function aCentavos(texto: string | number): number {
  const s = String(texto).trim();
  const normal = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s;
  return Math.round(Number(normal) * 100);
}
