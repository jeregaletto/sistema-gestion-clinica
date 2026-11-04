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

/** Turno del paciente (GET /turnos/mis-turnos): mismos datos que un turno programado. */
export type MiTurno = TurnoProgramado;

export interface TurnoRequest {
  id_agenda: number;
  hora: string; // HH:mm
  nota: string; // máx 40
  id_paciente?: number; // obligatorio cuando lo asigna un operador
}

export interface TurnoCreado {
  id: number;
  fecha: string;
  hora: string;
  estado: EstadoTurno;
}

/** Horario libre de un día (GET /disponibilidad/horarios). */
export interface HorarioDisponible {
  hora: string; // HH:mm
  id_agenda: number;
}

export interface DisponibilidadHorarios {
  fecha: string;
  duracion_minutos: number;
  horarios: HorarioDisponible[];
}

export interface DisponibilidadFiltros {
  id_medico: number;
  id_especialidad: number;
  id_sede: number;
}
