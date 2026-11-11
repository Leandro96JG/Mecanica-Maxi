import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/public-landing/public-landing.component').then(
        (m) => m.PublicLandingComponent
      ),
    title: 'Mecánica Gordillo | Taller Mecánico Integral y Diagnóstico Digital (La Rioja)',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/login/login.component').then((m) => m.LoginComponent),
    title: 'Acceso Operativo · Mecánica Gordillo',
  },
  {
    path: 'orden/:hashToken',
    loadComponent: () =>
      import('./features/public-order/public-order-view.component').then(
        (m) => m.PublicOrderViewComponent
      ),
    title: 'Presupuesto Interactivo · Mecánica Gordillo',
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/admin/admin-shell.component').then(
        (m) => m.AdminShellComponent
      ),
    title: 'Panel de Taller · Mecánica Gordillo',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
