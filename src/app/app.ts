import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import {AuthService} from './core/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header>
      <b>Reservas AMIVALLE</b>
      <nav>
        <a routerLink="/" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }">Solicitar</a>
        @if (auth.autenticado()){
          <a routerLink="/admin" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }">Solicitudes</a>
          <a routerLink="/admin/calendario" routerLinkActive="on">Calendario</a>
          <button (click)="salir()">Salir</button>
        }
        @else{
          <a routerLink="/login" routerLinkActive="on">Administrador</a>
        }
      </nav>
    </header>
    <router-outlet />
  `,
  styles: `
    header{display:flex;justify-content:space-between;align-items:center;padding:0 40px;height:64px;background:#fff;border-bottom:1px solid var(--line)}
    b{color:var(--acc);font-size:18px}
    nav{display:flex;gap:6px}
    a{padding:10px 14px;border-radius:8px;color:var(--ink);text-decoration:none}
    a.on{background:var(--acc-bg);font-weight:700}
    nav button { padding: 10px 14px; border: 0; background: none; font: inherit; cursor: pointer; border-radius: 8px; }
  `,
})
export class App {
  readonly auth = inject(AuthService);
  private router = inject(Router);
  salir() { this.auth.salir(); this.router.navigateByUrl('/'); }


}
