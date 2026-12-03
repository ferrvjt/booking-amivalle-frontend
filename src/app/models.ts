export type EstadoItem = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
export type EstadoSolicitud = EstadoItem | 'PARCIAL';

export interface ItemReserva {
  id: number;
  espacioId: string;
  inicio: Date;
  fin: Date;
  subtotal: number;
  descuento: number;
  total: number;
  estado: EstadoItem;
  motivoRechazo?: string;
  reagendada?: { inicio: Date; fin: Date }; // horario original que pidió el solicitante
  sincronizado?: boolean;        // ya tiene evento en Google Calendar
  errorGoogle?: string | null;   // por qué falló la sincronización
}

export interface Solicitud {
  id: number;
  nombre: string;
  correo: string;
  telefono: string;
  esEstudiante: boolean;
  tieneCarne?: boolean;
  carneVerificado: boolean;
  items: ItemReserva[];
}

export type NuevaSolicitud = Omit<Solicitud, 'id' | 'carneVerificado' | 'items'> & {
  items: Omit<ItemReserva, 'id' | 'estado'>[];
};

export function estadoSolicitud(s: Solicitud): EstadoSolicitud {
  const e = s.items.map(i => i.estado);
  if (e.includes('PENDIENTE')) return 'PENDIENTE';
  if (e.every(x => x === 'APROBADA')) return 'APROBADA';
  if (e.every(x => x === 'RECHAZADA')) return 'RECHAZADA';
  return 'PARCIAL';
}

/** El total no cuenta los items rechazados. */
export const totalSolicitud = (s: Solicitud) =>
  s.items.filter(i => i.estado !== 'RECHAZADA').reduce((t, i) => t + i.total, 0);

export interface Espacio {
  id: string;
  nombre: string;
  tarifaSemana: number;       // centavos por hora
  tarifaFinDeSemana: number;
  tarifaEstudianteSemana?: number;       // solo si el espacio tiene precio de estudiante
  tarifaEstudianteFinDeSemana?: number;
  exclusivo: boolean;         // true: una reserva a la vez. false: zona compartida
  todoElLocal: boolean;
}

/** Minutos antes del evento. Valores de ejemplo. */
export const AVISOS = {
  normal: { notificacion: 30, correo: 120 },
  todoElLocal: { notificacion: 24 * 60, correo: 3 * 24 * 60 },
};
