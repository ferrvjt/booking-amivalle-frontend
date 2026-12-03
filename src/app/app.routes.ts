import { Routes } from '@angular/router';
import {authGuard} from './core/auth.guard';

export const routes: Routes = [
  {
    path: '',
    title: 'Solicitar reserva',
    loadComponent: () => import('./pages/solicitud-page/solicitud-page').then(m => m.Solicitud)
  },
  {
    path: 'login',
    title: 'Iniciar sesión',
    loadComponent: () => import('./pages/login-page/login-page').then(m => m.Login)
  },
  {
    path: 'admin',
    title: 'Solicitudes',
    loadComponent: () => import('./pages/admin-page/admin-page').then(m => m.Admin),
    canActivate: [authGuard]
  },
  {
    path: 'admin/calendario',
    title: 'Calendario',
    loadComponent: () => import('./pages/calendario-page/calendario-page').then(m => m.Calendario)
  },
  {
    path: '**',
    redirectTo: ''
  },
];
