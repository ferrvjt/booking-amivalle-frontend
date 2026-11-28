import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AVISOS, EstadoSolicitud, ItemReserva, Solicitud, estadoSolicitud, totalSolicitud } from '../../models';
import { ReservasStore, espacioDe } from '../../reservas.store';
import { HORAS_DISPONIBLES, duracion, fechaISO, hhmm, q, rango } from '../../formato';

type Pestana = 'PENDIENTE' | 'RESUELTA';

@Component({
  selector: 'app-admin',
  imports: [FormsModule],
  templateUrl: './admin-page.html',
  styleUrl: './admin-page.css',
})
export class Admin {
  readonly store = inject(ReservasStore);
  readonly q = q; readonly rango = rango; readonly duracion = duracion;
  readonly horas = HORAS_DISPONIBLES;
  readonly estado = estadoSolicitud; readonly total = totalSolicitud;
  readonly filtros: Pestana[] = ['PENDIENTE', 'RESUELTA'];
  readonly tabs: Record<Pestana, string> = { PENDIENTE: 'Pendientes', RESUELTA: 'Resueltas' };
  readonly etiquetas: Record<EstadoSolicitud, string> = {
    PENDIENTE: 'Pendiente', APROBADA: 'Aprobada', RECHAZADA: 'Rechazada', PARCIAL: 'Parcial',
  };

  filtro = signal<Pestana>('PENDIENTE');
  seleccion = signal<number | null>(null);
  itemActivo = signal<number | null>(null);
  modo = signal<'rechazar' | 'reagendar' | null>(null);
  motivo = signal('');
  rFecha = signal(''); rIni = signal('10:00'); rFin = signal('11:00');
  error = signal('');

  private enPestana = (s: Solicitud, f: Pestana) => (estadoSolicitud(s) === 'PENDIENTE') === (f === 'PENDIENTE');
  lista = computed(() => this.store.solicitudes().filter(s => this.enPestana(s, this.filtro())));
  actual = computed(() => this.store.solicitudes().find(s => s.id === this.seleccion()) ?? null);
  cuenta = (f: Pestana) => this.store.solicitudes().filter(s => this.enPestana(s, f)).length;

  espacios = (s: Solicitud) => s.items.map(i => espacioDe(i.espacioId).nombre).join(' + ');
  fechas = (s: Solicitud) => (s.items.length === 1 ? rango(s.items[0].inicio, s.items[0].fin) : `${s.items.length} horarios`);
  nombreEspacio = (it: ItemReserva) => espacioDe(it.espacioId).nombre;
  aviso = (it: ItemReserva) => (espacioDe(it.espacioId).todoElLocal ? AVISOS.todoElLocal : AVISOS.normal);

  elegir(s: Solicitud) { this.seleccion.set(s.id); this.cancelar(); }

  abrir(it: ItemReserva, modo: 'rechazar' | 'reagendar') {
    this.itemActivo.set(it.id); this.modo.set(modo); this.error.set(''); this.motivo.set('');
    this.rFecha.set(fechaISO(it.inicio)); this.rIni.set(hhmm(it.inicio)); this.rFin.set(hhmm(it.fin));
  }
  cancelar() { this.itemActivo.set(null); this.modo.set(null); this.error.set(''); }

  aprobar(s: Solicitud, it: ItemReserva) { this.error.set(this.store.aprobarItem(s.id, it.id) ?? ''); }

  confirmar(s: Solicitud, it: ItemReserva) {
    if (this.modo() === 'rechazar') {
      if (!this.motivo().trim()) return this.error.set('Escribe el motivo del rechazo.');
      this.store.rechazarItem(s.id, it.id, this.motivo().trim());
    } else {
      const err = this.store.reagendarItem(s.id, it.id,
        new Date(`${this.rFecha()}T${this.rIni()}`), new Date(`${this.rFecha()}T${this.rFin()}`));
      if (err) return this.error.set(err);
    }
    this.cancelar();
  }
}
