/** Paciente obtenido desde la búsqueda GET /pacientes?q=. */
export interface Paciente {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  telefono: string | null;
  fecha_nacimiento: string; // YYYY-MM-DD
  id_cobertura: number | null;
  cobertura_nombre: string | null;
}
