import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API } from './config';

const CLAVE = 'token';
const leer = () => (typeof localStorage !== 'undefined' ? localStorage.getItem(CLAVE) : null);

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private _token = signal<string | null>(leer());
  readonly token = this._token.asReadonly();
  readonly autenticado = computed(() => !!this._token());

  async login(correo: string, password: string) {
    const r = await firstValueFrom(this.http.post<{ token: string }>(`${API}/auth/login`, { correo, password }));
    localStorage.setItem(CLAVE, r.token);
    this._token.set(r.token);
  }

  salir() {
    localStorage.removeItem(CLAVE);
    this._token.set(null);
  }
}