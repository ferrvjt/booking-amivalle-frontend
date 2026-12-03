import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ESPACIOS, ReservasStore } from '../../reservas.store';
import { calcularPrecio } from '../../pricing';
import { q, rango } from '../../formato';
interface Horario { fecha: string; ini: string; fin: string; }

@Component({
  selector: 'app-solicitud',
  imports: [FormsModule],
  templateUrl: './solicitud-page.html',
  styleUrl: './solicitud-page.css',
})

export class Solicitud {
  private store = inject(ReservasStore);
  readonly espacios = ESPACIOS.filter(e => !e.todoElLocal);
  readonly local = ESPACIOS.find(e => e.todoElLocal)!;
  readonly hoy = new Date().toISOString().slice(0, 10);
  readonly horasDisponibles = Array.from({ length: 13 }, (_, i) => `${String(8 + i).padStart(2, '0')}:00`); // 08:00 a 20:00
  readonly q = q; readonly rango = rango;

  seleccion = signal<string[]>([]);
  todoElLocal = signal(false);
  horarios = signal<Record<string, Horario>>({});
  nombre = signal(''); correo = signal(''); 
  telefono = signal('');
  esEstudiante = signal(false); 
  carne = signal<File | null>(null);
  enviada = signal(false);
  enviando= signal(false);
  error = signal('');

  elegidos = computed(() =>
    this.todoElLocal() ? [this.local] : this.espacios.filter(e => this.seleccion().includes(e.id)));
  tieneTarifaEstudiante = computed(() => this.elegidos().some(e => e.tarifaEstudianteSemana != null));
  estudianteActivo = computed(() => this.esEstudiante() && this.tieneTarifaEstudiante());

  horario = (id: string): Horario => this.horarios()[id] ?? { fecha: '', ini: '10:00', fin: '11:00' };
  setHorario(id: string, campo: keyof Horario, valor: string) {
    this.horarios.update(h => ({ ...h, [id]: { ...this.horario(id), [campo]: valor } }));
  }

  lineas = computed(() => this.elegidos().map(espacio => {
    const h = this.horario(espacio.id);
    const inicio = h.fecha ? new Date(`${h.fecha}T${h.ini}`) : null;
    const fin = h.fecha ? new Date(`${h.fecha}T${h.fin}`) : null;
    const precio = inicio && fin ? calcularPrecio([espacio], inicio, fin, this.esEstudiante()) : null;
    return { espacio, inicio, fin, precio };
  }));
  total = computed(() => this.lineas().reduce((t, l) => t + (l.precio?.total ?? 0), 0));

  valido = computed(() =>
    this.lineas().length > 0 && this.lineas().every(l => !!l.precio && l.inicio! > new Date()) &&
    !!this.nombre().trim() && this.correo().includes('@') && (!this.estudianteActivo() || !!this.carne()));

  /** Al agregar un espacio, copia el horario del último para ahorrar tiempo. */
  alternar(id: string) {
    const sel = this.seleccion();
    if (sel.includes(id)) { this.seleccion.set(sel.filter(x => x !== id)); return; }
    if (sel.length) { const base = this.horario(sel[sel.length - 1]); this.horarios.update(h => ({ ...h, [id]: { ...base } })); }
    this.seleccion.set([...sel, id]);
  }

    async enviar() {
    if (!this.valido() || this.enviando()) return;
    this.enviando.set(true);
    this.error.set('');
    const err = await this.store.crear({
      nombre: this.nombre().trim(), correo: this.correo(), telefono: this.telefono(), esEstudiante: this.estudianteActivo(),
      items: this.lineas().map(l => ({
        espacioId: l.espacio.id, inicio: l.inicio!, fin: l.fin!,
        subtotal: l.precio!.subtotal, descuento: l.precio!.descuento, total: l.precio!.total,
      })),
    }, this.estudianteActivo() ? this.carne() : null);
    this.enviando.set(false);
    if (err) this.error.set(err); else this.enviada.set(true);
  }
}
