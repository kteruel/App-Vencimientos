import { Routes } from '@angular/router';
import { TabsPage } from './paginas/tabs.page';

export const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      { path: 'inicio', loadComponent: () => import('./paginas/inicio.page').then((m) => m.InicioPage) },
      { path: 'mes', loadComponent: () => import('./paginas/mes.page').then((m) => m.MesPage) },
      { path: 'consumo', loadComponent: () => import('./paginas/consumo.page').then((m) => m.ConsumoPage) },
      { path: 'personas', loadComponent: () => import('./paginas/personas.page').then((m) => m.PersonasPage) },
      { path: '', redirectTo: 'inicio', pathMatch: 'full' },
    ],
  },
  { path: '', redirectTo: 'tabs/inicio', pathMatch: 'full' },
];
