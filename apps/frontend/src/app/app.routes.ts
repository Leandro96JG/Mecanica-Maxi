import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminRoleGuard } from './core/guards/admin-role.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/public-landing/public-landing.component').then(
        (m) => m.PublicLandingComponent
      ),
    title: 'Mecánica Gordillo | Taller Mecánico en La Rioja, Argentina',
    data: { robots: 'index, follow' },
  },
  {
    path: 'trabajos',
    loadComponent: () =>
      import('./features/public-trabajos/public-trabajos.component').then(
        (m) => m.PublicTrabajosComponent
      ),
    title: 'Trabajos Realizados · Mecánica Gordillo',
    data: { robots: 'index, follow' },
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/login/login.component').then((m) => m.LoginComponent),
    title: 'Acceso Taller · Mecánica Gordillo',
    data: { robots: 'noindex, nofollow' },
  },
  {
    path: 'orden/:hashToken',
    loadComponent: () =>
      import('./features/public-order/public-order-view.component').then(
        (m) => m.PublicOrderViewComponent
      ),
    title: 'Presupuesto · Mecánica Gordillo',
    data: { robots: 'noindex, nofollow' },
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/admin/admin-shell.component').then(
        (m) => m.AdminShellComponent
      ),
    title: 'Panel de Taller · Mecánica Gordillo',
    data: { robots: 'noindex, nofollow' },
    children: [
      { path: '', redirectTo: 'taller', pathMatch: 'full' },
      {
        path: 'taller',
        loadComponent: () =>
          import('./features/admin/admin-orders-tab.component').then(
            (m) => m.AdminOrdersTabComponent
          ),
        title: 'Taller · Mecánica Gordillo',
      },
      {
        path: 'turnos',
        loadComponent: () =>
          import('./features/admin/admin-turnos-tab.component').then(
            (m) => m.AdminTurnosTabComponent
          ),
        title: 'Turnos · Mecánica Gordillo',
      },
      {
        path: 'fichero',
        loadComponent: () =>
          import('./features/admin/admin-fichero-tab.component').then(
            (m) => m.AdminFicheroTabComponent
          ),
        title: 'Fichero · Mecánica Gordillo',
      },
      {
        path: 'trabajos',
        loadComponent: () =>
          import('./features/admin/admin-trabajos-tab.component').then(
            (m) => m.AdminTrabajosTabComponent
          ),
        title: 'Trabajos · Mecánica Gordillo',
      },
      {
        path: 'metricas',
        canActivate: [adminRoleGuard],
        loadComponent: () =>
          import('./features/admin/admin-metrics-tab.component').then(
            (m) => m.AdminMetricsTabComponent
          ),
        title: 'Números · Mecánica Gordillo',
      },
      {
        path: 'equipo',
        canActivate: [adminRoleGuard],
        loadComponent: () =>
          import('./features/admin/admin-team-tab.component').then(
            (m) => m.AdminTeamTabComponent
          ),
        title: 'Equipo · Mecánica Gordillo',
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
