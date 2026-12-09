export interface AgendaItem {
  id: number;
  fecha: string; // YYYY-MM-DD
  hora_entrada: string; // HH:mm
  hora_salida: string; // HH:mm
  id_medico: number;
  medico_nombre: string;
  medico_email: string;
  id_especialidad: number;
  especialidad_descripcion: string;
  id_sede: number;
  sede_nombre: string;
  sede_direccion: string;
  turnos_confirmados: number;
  turnos_total: number;
}

export interface AgendaRequest {
  hora_entrada: string;
  hora_salida: string;
  fecha: string;
  id_medico: number;
  id_especialidad: number;
  id_sede: number;
}

export interface AgendaFiltros {
  medico?: number;
  sede?: number;
  fecha?: string;
}
