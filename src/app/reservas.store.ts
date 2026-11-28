import { Injectable, signal } from '@angular/core';
import { Espacio, EstadoItem, ItemReserva, NuevaSolicitud, Solicitud } from './models';
import { calcularPrecio } from './pricing';

export const ESPACIOS: Espacio[] = [
  { id: 'coworking', nombre: 'Zona coworking', tarifaSemana: 2000, tarifaFinDeSemana: 2500,
    tarifaEstudianteSemana: 1000, tarifaEstudianteFinDeSemana: 1500, exclusivo: false, todoElLocal: false },
  { id: 'sala', nombre: 'Sala de reuniones', tarifaSemana: 10000, tarifaFinDeSemana: 12500,
    exclusivo: true, todoElLocal: false },
  // TODO: precio real. Estos valores son de ejemplo.
  { id: 'local', nombre: 'Todo el local', tarifaSemana: 40000, tarifaFinDeSemana: 55000,
    exclusivo: true, todoElLocal: true },
];

export const espacioDe = (id: string) => ESPACIOS.find(e => e.id === id)!;

type It = [espacioId: string, dia: number, h1: number, h2: number, estado: EstadoItem];

function mock(id: number, nombre: string, est: boolean, items: It[]): Solicitud {
  return {
    id, nombre, correo: `${nombre.split(' ')[0].toLowerCase()}@ejemplo.com`, telefono: '5555 5555',
    esEstudiante: est, carneVerificado: false,
    items: items.map(([espacioId, dia, h1, h2, estado], n) => {
      const inicio = new Date(2026, 10, dia, h1), fin = new Date(2026, 10, dia, h2);
      const p = calcularPrecio([espacioDe(espacioId)], inicio, fin, est)!;
      return { id: id * 10 + n, espacioId, inicio, fin, subtotal: p.subtotal, descuento: p.descuento, total: p.total, estado };
    }),
  };
}

/** Datos en memoria para el prototipo. Reemplázalo por llamadas HTTP a tu backend. */
@Injectable({ providedIn: 'root' })
export class ReservasStore {
  readonly solicitudes = signal<Solicitud[]>([
  mock(1, 'Ana López', true, [['coworking', 14, 10, 13, 'PENDIENTE'], ['sala', 14, 15, 17, 'PENDIENTE']]),
  mock(2, 'Grupo Impulsa', false, [['local', 20, 14, 20, 'PENDIENTE']]),
  mock(3, 'Carlos Méndez', false, [['coworking', 10, 8, 12, 'APROBADA']]),
  mock(4, 'Sofía Ruiz', false, [['sala', 15, 9, 11, 'RECHAZADA'], ['coworking', 16, 9, 11, 'APROBADA']]),
]);

  setCarne(id: number, ok: boolean) {
    this.solicitudes.update(l => l.map(s => (s.id === id ? { ...s, carneVerificado: ok } : s)));
  }

  crear(d: NuevaSolicitud) {
  const id = Date.now();
  this.solicitudes.update(l => [{
    ...d, id, carneVerificado: false,
    items: d.items.map((it, n) => ({ ...it, id: id + n, estado: 'PENDIENTE' as const })),
  }, ...l]);
}

/** Todo el local choca con todo. Un espacio exclusivo choca con el mismo espacio. La zona compartida no choca consigo misma. */
hayChoque(it: ItemReserva) {
  const e = espacioDe(it.espacioId);
  return this.solicitudes().some(s => s.items.some(o =>
    o.id !== it.id && o.estado === 'APROBADA' && o.inicio < it.fin && o.fin > it.inicio &&
    (e.todoElLocal || espacioDe(o.espacioId).todoElLocal || (e.exclusivo && o.espacioId === it.espacioId))));
}

private editarItem(solId: number, itemId: number, cambios: Partial<ItemReserva>) {
  this.solicitudes.update(l => l.map(s => s.id !== solId ? s :
    { ...s, items: s.items.map(i => (i.id === itemId ? { ...i, ...cambios } : i)) }));
}

/** Devuelve un mensaje de error, o null si se aprobó. */
aprobarItem(solId: number, itemId: number): string | null {
  const s = this.solicitudes().find(x => x.id === solId);
  const it = s?.items.find(i => i.id === itemId);
  if (!s || !it) return 'Reserva no encontrada.';
  if (this.hayChoque(it)) return 'Ese horario ya está ocupado por otra reserva aprobada.';
  const sinDescuento = s.esEstudiante && !s.carneVerificado; // sin carné verificado se quita el descuento
  this.editarItem(solId, itemId, { estado: 'APROBADA', ...(sinDescuento ? { descuento: 0, total: it.subtotal } : {}) });
  // TODO: POST /api/items/:id/aprobar -> crea el evento en Google Calendar
  return null;
}

rechazarItem(solId: number, itemId: number, motivo: string) {
  this.editarItem(solId, itemId, { estado: 'RECHAZADA', motivoRechazo: motivo });
}

/** Cambia el horario, recalcula el precio y deja el item aprobado. */
reagendarItem(solId: number, itemId: number, inicio: Date, fin: Date): string | null {
  const s = this.solicitudes().find(x => x.id === solId);
  const it = s?.items.find(i => i.id === itemId);
  if (!s || !it) return 'Reserva no encontrada.';
  if (!(inicio > new Date())) return 'Elige una fecha y hora futuras.';
  const p = calcularPrecio([espacioDe(it.espacioId)], inicio, fin, s.esEstudiante && s.carneVerificado);
  if (!p) return 'Elige un horario válido (horas completas).';
  if (this.hayChoque({ ...it, inicio, fin })) return 'Ese horario ya está ocupado por otra reserva aprobada.';
  this.editarItem(solId, itemId, {
    inicio, fin, subtotal: p.subtotal, descuento: p.descuento, total: p.total,
    estado: 'APROBADA', reagendada: it.reagendada ?? { inicio: it.inicio, fin: it.fin },
  });
  return null;
}
}
