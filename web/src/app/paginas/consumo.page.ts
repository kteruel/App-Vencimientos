import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton, IonCheckbox, IonContent, IonHeader, IonInput, IonItem, IonLabel, IonList, IonListHeader,
  IonSelect, IonSelectOption, IonTitle, IonToolbar, ToastController,
} from '@ionic/angular';
import { aCentavos, Api, Cuenta, hoyIso, periodoActual, Persona } from '../core/api';

@Component({
  selector: 'app-consumo',
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonListHeader, IonItem, IonLabel, IonInput, IonSelect, IonSelectOption, IonCheckbox, IonButton, FormsModule],
  template: `
    <ion-header><ion-toolbar><ion-title>Nuevo consumo</ion-title></ion-toolbar></ion-header>
    <ion-content>
      <ion-list>
        <ion-item>
          <ion-select label="Tarjeta" [(ngModel)]="cuentaId">
            @for (c of tarjetas(); track c.id) { <ion-select-option [value]="c.id">{{ c.nombre }}</ion-select-option> }
          </ion-select>
        </ion-item>
        <ion-item><ion-input label="Concepto" [(ngModel)]="concepto" /></ion-item>
        <ion-item><ion-input label="Monto total" inputmode="decimal" [(ngModel)]="monto" /></ion-item>
        <ion-item><ion-input label="Cuotas" type="number" [(ngModel)]="cuotas" /></ion-item>
        <ion-item><ion-input label="Va por la cuota" type="number" [(ngModel)]="cuotaInicial" /></ion-item>
        <ion-item><ion-input label="Primer resumen (AAAA-MM)" [(ngModel)]="primerPeriodo" /></ion-item>
        <ion-list-header><ion-label>¿Entre quiénes se reparte?</ion-label></ion-list-header>
        @for (p of personas(); track p.id) {
          <ion-item>
            <ion-checkbox [checked]="elegidas.has(p.id)" (ionChange)="alternar(p.id)">{{ p.nombre }}</ion-checkbox>
          </ion-item>
        }
      </ion-list>
      <ion-button expand="block" class="ion-margin" (click)="guardar()">Guardar</ion-button>
    </ion-content>
  `,
})
export class ConsumoPage {
  private readonly api = inject(Api);
  private readonly toast = inject(ToastController);
  readonly tarjetas = signal<Cuenta[]>([]);
  readonly personas = signal<Persona[]>([]);
  readonly elegidas = new Set<string>();
  cuentaId = '';
  concepto = '';
  monto = '';
  cuotas = 1;
  cuotaInicial = 1;
  primerPeriodo = periodoActual();

  ionViewWillEnter() {
    this.api.cuentas().subscribe((c) => this.tarjetas.set(c.filter((x) => x.tipo === 'tarjeta')));
    this.api.personas().subscribe((p) => {
      this.personas.set(p);
      const yo = p.find((x) => x.esYo);
      if (yo && this.elegidas.size === 0) this.elegidas.add(yo.id);
    });
  }

  alternar(id: string) {
    if (this.elegidas.has(id)) this.elegidas.delete(id);
    else this.elegidas.add(id);
  }

  guardar() {
    this.api
      .crearConsumo({
        cuentaId: this.cuentaId,
        concepto: this.concepto,
        fecha: hoyIso(),
        montoTotalCentavos: aCentavos(this.monto),
        cuotasTotal: Number(this.cuotas),
        cuotaInicial: Number(this.cuotaInicial),
        primerPeriodo: this.primerPeriodo,
        reparto: { tipo: 'partes', personas: [...this.elegidas].map((personaId) => ({ personaId, partes: 1 })) },
      })
      .subscribe(async () => {
        (await this.toast.create({ message: 'Consumo guardado', duration: 1500 })).present();
        this.concepto = '';
        this.monto = '';
      });
  }
}
