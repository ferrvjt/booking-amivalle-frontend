import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API } from './config';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const esAdmin = req.url.startsWith(`${API}/admin`);
  const token = auth.token();
  const r = esAdmin && token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(r).pipe(
    catchError((e: HttpErrorResponse) => {
      if (e.status === 401 && esAdmin) { // token vencido (dura 8 h) o inválido
        auth.salir();
        router.navigateByUrl('/login');
      }
      return throwError(() => e);
    }));
};