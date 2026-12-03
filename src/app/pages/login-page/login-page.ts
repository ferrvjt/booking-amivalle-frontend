import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login-page.html',
  styleUrl: './login-page.css',
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  correo = signal('');
  password = signal('');
  error = signal('');
  enviando = signal(false);

  async entrar() {
    this.enviando.set(true);
    this.error.set('');
    try {
      await this.auth.login(this.correo(), this.password());
      await this.router.navigateByUrl('/admin');
    } catch (e) {
      const s = e instanceof HttpErrorResponse ? e.status : 0;
      this.error.set(s === 401 ? 'Credenciales incorrectas.' : s === 429 ? 'Demasiados intentos. Espera unos minutos.' : 'No se pudo iniciar sesión.');
    } finally {
      this.enviando.set(false);
    }
  }
}