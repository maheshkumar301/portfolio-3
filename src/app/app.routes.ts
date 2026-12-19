import { Routes } from '@angular/router';
import { PortfolioHomeComponent } from './pages/portfolio-home/portfolio-home.component';

export const routes: Routes = [
  { path: '', component: PortfolioHomeComponent },
  {
    path: 'demo/:id',
    loadComponent: () =>
      import('./pages/demo-shell/demo-shell.component').then((m) => m.DemoShellComponent),
  },
  { path: '**', redirectTo: '' },
];
