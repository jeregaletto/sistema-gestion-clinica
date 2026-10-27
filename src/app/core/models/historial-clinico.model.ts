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
