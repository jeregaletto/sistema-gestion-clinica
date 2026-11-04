import { Especialidad } from './especialidad.model';
import { Rol } from './rol.model';

/** Datos del usuario que devuelve POST /auth/login y se guardan en la sesión. */
export interface UsuarioSesion {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  rol: Rol;
  id_sede: number | null;
}

export interface LoginRequest {
  dni: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  usuario: UsuarioSesion;
}

export interface RegistroRequest {
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  password: string;
  fecha_nacimiento: string; // YYYY-MM-DD
  telefono?: string | null;
  id_cobertura: number;
}

export interface UsuarioRegistrado {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  rol: Rol;
}

/** Respuesta de GET /auth/perfil. */
export interface Perfil {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  fecha_nacimiento: string | null;
  telefono: string | null;
  rol: Rol;
  id_sede: number | null;
  id_cobertura: number | null;
  cobertura_nombre: string | null;
}

/** Usuario obtenido desde GET /usuarios y GET /usuarios/:id. */
export interface Usuario {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  telefono: string | null;
  fecha_nacimiento: string | null;
  rol: Rol;
  id_sede: number | null;
  sede_nombre?: string | null;
  id_cobertura?: number | null;
  cobertura_nombre?: string | null;
  especialidades?: Especialidad[];
}

export interface UsuarioFiltros {
  page?: number;
  limit?: number;
  nombre?: string;
  apellido?: string;
  rol?: Rol | '';
  id_sede?: number | '';
}

export interface UsuarioCrearRequest {
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  password: string;
  fecha_nacimiento: string;
  telefono: string | null;
  rol: 'admin' | 'operador' | 'medico';
  id_sede?: number | null;
  especialidades?: number[];
}

export interface UsuarioActualizarRequest {
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  password?: string;
  fecha_nacimiento: string;
  telefono: string | null;
  id_sede?: number | null;
  id_cobertura?: number | null;
  especialidades?: number[];
}

/** Datos que el paciente puede modificar (PUT /auth/perfil). */
export interface PerfilActualizarRequest {
  email: string;
  telefono: string;
  id_cobertura: number;
  password?: string;
}
