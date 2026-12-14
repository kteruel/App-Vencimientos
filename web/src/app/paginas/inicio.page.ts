import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  AlertController, IonBadge, IonButton, IonContent, IonHeader, IonItem, IonLabel, IonList,
  IonListHeader, IonNote, IonRefresher, IonRefresherContent, IonTitle, IonToolbar,
} from '@ionic/angular';
import { aCentavos, Api, Vencimiento } from '../core/api';
import { PesosPipe } from '../core/pesos.pipe';

@Component({
  selector: 'app-inicio',
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonListHeader, IonItem, IonLabel, IonNote, IonBadge, IonButton, IonRefresher, IonRefresherContent, PesosPipe, DatePipe],
  template: `
    <ion-header><ion-toolbar><ion-title>Vencimientos</ion-title></ion-toolbar></ion-header>
    <ion-content>
      <ion-refresher slot="fixed" (ionRefresh)="cargar($event)"><ion-refresher-content /></ion-refresher>
      @if (vencidos().length) {
        <ion-list>
          <ion-list-header><ion-label color="danger">Vencidos</ion-label></ion-list-header>
          @for (v of vencidos(); track v.id) {
            <ion-item>
              <ion-label>
                <h2>{{ v.concepto }}</h2>
                <p>Venció el {{ v.fechaVencimiento | date: 'dd/MM' }}</p>
              </ion-label>
              <ion-note slot="end">{{ v.montoEstimadoCentavos | pesos }}</ion-note>
              <ion-button slot="end" fill="clear" (click)="pagar(v)">Pagado</ion-button>
            </ion-item>
          }
        </ion-list>
      }
      <ion-list>
        <ion-list-header><ion-label>Próximos 30 días</ion-label></ion-list-header>
        @for (v of proximos(); track v.id) {
          <ion-item>
            <ion-label>
              <h2>{{ v.concepto }} @if (v.esResumen) { <ion-badge color="medium">tarjeta</ion-badge> }</h2>
              <p>Vence el {{ v.fechaVencimiento | date: 'dd/MM' }}</p>
            </ion-label>
            <ion-note slot="end">{{ v.montoEstimadoCentavos | pesos }}</ion-note>
            <ion-button slot="end" fill="clear" (click)="pagar(v)">Pagado</ion-button>
          </ion-item>
        } @empty {
          <ion-item><ion-label>No hay vencimientos en los próximos 30 días.</ion-label></ion-item>
        }
      </ion-list>
    </ion-content>
  `,
})
export class InicioPage {
  private readonly api = inject(Api);
  private readonly alertas = inject(AlertController);
  readonly vencidos = signal<Vencimiento[]>([]);
  readonly proximos = signal<Vencimiento[]>([]);

  ionViewWillEnter() {
    this.cargar();
  }

  cargar(evento?: CustomEvent) {
    this.api.proximos().subscribe((r) => {
      this.vencidos.set(r.vencidos);
      this.proximos.set(r.proximos);
      (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
    });
  }

  async pagar(v: Vencimiento) {
    const alerta = await this.alertas.create({
      header: `Pagar ${v.concepto}`,
      inputs: [{ name: 'monto', type: 'text', placeholder: 'Monto pagado', value: v.montoEstimadoCentavos != null ? (v.montoEstimadoCentavos / 100).toFixed(2) : '' }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Guardar', handler: ({ monto }) => this.api.pagar(v.id, aCentavos(monto)).subscribe(() => this.cargar()) },
      ],
    });
    await alerta.present();
  }
}
