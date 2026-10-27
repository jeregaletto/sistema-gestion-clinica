export interface TurnosPorEspecialidad {
  id_especialidad: number;
  descripcion: string;
  cantidad_turnos: number;
}

export interface TurnosPorSede {
  id_sede: number;
  nombre: string;
  cantidad_turnos: number;
}

export interface RankingMedico {
  id_medico: number;
  nombre: string;
  apellido: string;
  cantidad_atendidos: number;
}

export interface TasaCancelacion {
  total_turnos: number;
  turnos_cancelados: number;
  tasa_cancelacion: number;
}

export interface ReporteFiltros {
  fecha_desde?: string;
  fecha_hasta?: string;
}
