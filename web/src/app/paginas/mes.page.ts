import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonItem, IonLabel, IonList, IonNote, IonTitle, IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { chevronBack, chevronForward, refresh } from 'ionicons/icons';
import { Api, periodoActual, Vencimiento } from '../core/api';
import { PesosPipe } from '../core/pesos.pipe';

function moverMes(periodo: string, delta: number): string {
  const [a, m] = periodo.split('-').map(Number);
  const t = a * 12 + (m - 1) + delta;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}

@Component({
  selector: 'app-mes',
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonList, IonItem, IonLabel, IonNote, FormsModule, PesosPipe, DatePipe],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-button (click)="mover(-1)"><ion-icon name="chevron-back" /></ion-button></ion-buttons>
        <ion-title>{{ periodo() }}</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="generar()"><ion-icon name="refresh" /></ion-button>
          <ion-button (click)="mover(1)"><ion-icon name="chevron-forward" /></ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-list>
        @for (v of vencimientos(); track v.id) {
          <ion-item>
            <ion-label>
              <h2>{{ v.concepto }}</h2>
              <p>{{ v.fechaVencimiento | date: 'dd/MM' }} · {{ v.estado }}</p>
            </ion-label>
            <ion-note slot="end">{{ (v.montoPagadoCentavos ?? v.montoEstimadoCentavos) | pesos }}</ion-note>
          </ion-item>
        } @empty {
          <ion-item><ion-label>Sin vencimientos. Tocá actualizar para generarlos.</ion-label></ion-item>
        }
        <ion-item lines="none">
          <ion-label><strong>Total del mes</strong></ion-label>
          <ion-note slot="end">{{ total() | pesos }}</ion-note>
        </ion-item>
      </ion-list>
    </ion-content>
  `,
})
export class MesPage {
  private readonly api = inject(Api);
  readonly periodo = signal(periodoActual());
  readonly vencimientos = signal<Vencimiento[]>([]);
  readonly total = computed(() =>
    this.vencimientos().reduce((s, v) => s + (v.montoPagadoCentavos ?? v.montoEstimadoCentavos ?? 0), 0),
  );

  constructor() {
    addIcons({ chevronBack, chevronForward, refresh });
  }

  ionViewWillEnter() {
    this.cargar();
  }

  mover(delta: number) {
    this.periodo.update((p) => moverMes(p, delta));
    this.cargar();
  }

  generar() {
    this.api.generarPeriodo(this.periodo()).subscribe(() => this.cargar());
  }

  private cargar() {
    this.api.vencimientosDelPeriodo(this.periodo()).subscribe((v) => this.vencimientos.set(v));
  }
}
