import { Component } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addCircleOutline, calendarOutline, homeOutline, peopleOutline } from 'ionicons/icons';

@Component({
  selector: 'app-tabs',
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="inicio"><ion-icon name="home-outline" /><ion-label>Inicio</ion-label></ion-tab-button>
        <ion-tab-button tab="mes"><ion-icon name="calendar-outline" /><ion-label>Mes</ion-label></ion-tab-button>
        <ion-tab-button tab="consumo"><ion-icon name="add-circle-outline" /><ion-label>Consumo</ion-label></ion-tab-button>
        <ion-tab-button tab="personas"><ion-icon name="people-outline" /><ion-label>Personas</ion-label></ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `,
})
export class TabsPage {
  constructor() {
    addIcons({ homeOutline, calendarOutline, addCircleOutline, peopleOutline });
  }
}
