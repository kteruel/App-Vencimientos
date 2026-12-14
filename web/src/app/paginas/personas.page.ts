import { Component, inject, signal } from '@angular/core';
import {
  AlertController, IonButton, IonContent, IonHeader, IonItem, IonLabel, IonList, IonNote, IonTitle, IonToolbar,
} from '@ionic/angular';
import { aCentavos, Api, hoyIso, periodoActual, Saldo } from '../core/api';
import { PesosPipe } from '../core/pesos.pipe';

@Component({
  selector: 'app-personas',
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel, IonNote, IonButton, PesosPipe],
  template: `
    <ion-header><ion-toolbar><ion-title>Quién me debe</ion-title></ion-toolbar></ion-header>
    <ion-content>
      <ion-list>
        @for (s of saldos(); track s.persona.id) {
          <ion-item>
            <ion-label>
              <h2>{{ s.persona.nombre }}</h2>
              <p>Anterior {{ s.saldoAnteriorCentavos | pesos }} · Mes {{ s.cargosCentavos | pesos }} · Pagó {{ s.pagosCentavos | pesos }}</p>
            </ion-label>
            <ion-note slot="end" [color]="s.saldoCentavos < 0 ? 'danger' : 'success'">{{ s.saldoCentavos | pesos }}</ion-note>
            <ion-button slot="end" fill="clear" (click)="registrarPago(s)">Pago</ion-button>
          </ion-item>
        }
      </ion-list>
    </ion-content>
  `,
})
export class PersonasPage {
  private readonly api = inject(Api);
  private readonly alertas = inject(AlertController);
  readonly saldos = signal<Saldo[]>([]);

  ionViewWillEnter() {
    this.cargar();
  }

  private cargar() {
    this.api.saldos(periodoActual()).subscribe((s) => this.saldos.set(s));
  }

  async registrarPago(s: Saldo) {
    const alerta = await this.alertas.create({
      header: `Pago de ${s.persona.nombre}`,
      inputs: [{ name: 'monto', type: 'text', placeholder: 'Monto' }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Guardar', handler: ({ monto }) => this.api.registrarPago(s.persona.id, hoyIso(), aCentavos(monto)).subscribe(() => this.cargar()) },
      ],
    });
    await alerta.present();
  }
}
