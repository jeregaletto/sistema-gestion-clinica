export interface HistorialClinicoRequest {
  id_turno: number;
  diagnostico: string; // máx 255
  tratamiento: string; // máx 255
  observaciones?: string | null; // máx 255
}

export interface HistorialClinicoResponse {
  id: number;
  id_turno: number;
  diagnostico: string;
  tratamiento: string;
  observaciones: string | null;
}

/** Registro de historial clínico (GET /historial-clinico/paciente[/:id]). */
export interface HistorialClinicoItem {
  id: number;
  id_turno: number;
  diagnostico: string;
  tratamiento: string | null;
  observaciones: string | null;
  fecha: string; // YYYY-MM-DD
  turno_fecha: string; // YYYY-MM-DD
  turno_hora: string; // HH:mm
  medico_nombre: string;
  especialidad_descripcion: string;
  sede_nombre: string;
  paciente_nombre?: string;
}
