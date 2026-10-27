export type EstadoTurno = 'confirmado' | 'cancelado' | 'atendido';

export interface TurnoProgramado {
  id: number;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:mm
  estado: EstadoTurno;
  nota: string | null;
  id_agenda: number;
  id_paciente: number;
  paciente: string; // Apellido, Nombre
  paciente_fecha_nacimiento: string; // YYYY-MM-DD
  tiene_historial: boolean;
  id_cobertura: number | null;
  cobertura: string | null;
  id_medico: number;
  medico: string;
  id_especialidad: number;
  especialidad: string;
  id_sede: number;
  sede: string;
}

export interface TurnoProgramadoFiltros {
  fecha: string;
  id_sede?: number;
}
