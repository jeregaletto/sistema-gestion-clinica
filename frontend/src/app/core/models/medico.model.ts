import { Especialidad } from './especialidad.model';

export interface Medico {
  id: number;
  nombre: string;
  apellido: string;
  id_sede: number;
  especialidades: Especialidad[];
}

export interface MedicoFiltros {
  especialidad?: number;
  sede?: number;
}
