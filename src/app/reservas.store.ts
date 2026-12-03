import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { API } from './core/config';
import { Espacio, NuevaSolicitud, Solicitud } from './models';

/** Se llena al iniciar la app con GET /espacios: el servidor es la fuente de las tarifas. */
export const ESPACIOS: Espacio[] = [];
export const espacioDe = (id: string) => ESPACIOS.find(e => e.id === id)!;

const aSolicitud = (s: any): Solicitud => ({
  ...s,
  items: s.items.map((i: any) => ({
    ...i,
    inicio: new Date(i.inicio),
    fin: new Date(i.fin),
    motivoRechazo: i.motivoRechazo ?? undefined,
    reagendada: i.reagendada ? { inicio: new Date(i.reagendada.inicio), fin: new Date(i.reagendada.fin) } : undefined,
  })),
});

const mensaje = (e: unknown) =>
  e instanceof HttpErrorResponse
    ? (e.error?.error ?? (e.status === 0 ? 'No hay conexión con el servidor.' : 'Error inesperado.'))
    : 'Error inesperado.';

@Injectable({ providedIn: 'root' })
export class ReservasStore {
  private http = inject(HttpClient);
  readonly solicitudes = signal<Solicitud[]>([]);

  async cargarEspacios() {
    try {
      ESPACIOS.splice(0, ESPACIOS.length, ...(await firstValueFrom(this.http.get<Espacio[]>(`${API}/espacios`))));
    } catch (e) {
      console.error('No se pudieron cargar los espacios', e);
    }
  }

  /** Devuelve un mensaje de error, o null si salió bien. */
  async cargar(): Promise<string | null> {
    try {
      const r = await firstValueFrom(this.http.get<any[]>(`${API}/admin/solicitudes`));
      this.solicitudes.set(r.map(aSolicitud));
      return null;
    } catch (e) {
      return mensaje(e);
    }
  }

  private async enviar(peticion: Observable<any>, reemplazar = false): Promise<string | null> {
    try {
      const r = await firstValueFrom(peticion);
      if (reemplazar) {
        const n = aSolicitud(r);
        this.solicitudes.update(l => l.map(x => (x.id === n.id ? n : x)));
      }
      return null;
    } catch (e) {
      return mensaje(e);
    }
  }

  /** Pública: crea la solicitud. Los precios se recalculan en el servidor. */
  crear(d: NuevaSolicitud, carne: File | null) {
    const fd = new FormData();
    fd.append('datos', JSON.stringify(d));
    if (carne) fd.append('carne', carne);
    return this.enviar(this.http.post(`${API}/solicitudes`, fd));
  }

  aprobarItem(itemId: number) {
    return this.enviar(this.http.post(`${API}/admin/items/${itemId}/aprobar`, {}), true);
  }
  rechazarItem(itemId: number, motivo: string) {
    return this.enviar(this.http.post(`${API}/admin/items/${itemId}/rechazar`, { motivo }), true);
  }
  reagendarItem(itemId: number, inicio: Date, fin: Date) {
    return this.enviar(
      this.http.post(`${API}/admin/items/${itemId}/reagendar`, { inicio: inicio.toISOString(), fin: fin.toISOString() }), true);
  }
  setCarne(solId: number, verificado: boolean) {
    return this.enviar(this.http.patch(`${API}/admin/solicitudes/${solId}/carne`, { verificado }), true);
  }

  async sincronizarItem(itemId: number) {
    const err = await this.enviar(this.http.post(`${API}/admin/items/${itemId}/sincronizar`, {}));
    return err ?? (await this.cargar());
  }

  async urlGoogle() {
    return (await firstValueFrom(this.http.get<{ url: string }>(`${API}/admin/google/url`))).url;
  }

  /** El archivo requiere el token, así que se descarga y se abre desde el navegador. */
  async verCarne(solId: number) {
    const w = window.open('', '_blank'); // se abre antes del await para que no lo bloquee el navegador
    try {
      const b = await firstValueFrom(this.http.get(`${API}/admin/solicitudes/${solId}/carne`, { responseType: 'blob' }));
      if (w) w.location.href = URL.createObjectURL(b);
    } catch {
      w?.close();
    }
  }
}