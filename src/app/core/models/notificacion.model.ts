export interface Notificacion {
  id: number;
  id_usuario: number;
  tipo: 'turno_confirmado' | 'turno_cancelado' | 'turno_atendido';
  mensaje: string;
  fecha: string; // YYYY-MM-DD HH:mm:ss
  leida: number; // 0 | 1
}

export interface NotificacionesResponse {
  no_leidas: number;
  total: number;
  notificaciones: Notificacion[];
}
