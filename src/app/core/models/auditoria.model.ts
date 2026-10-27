import { Rol } from './rol.model';

export const ENTIDADES_AUDITADAS = ['usuario', 'sede', 'especialidad', 'cobertura'] as const;
export type EntidadAuditada = (typeof ENTIDADES_AUDITADAS)[number];

export interface AuditoriaItem {
  id: number;
  id_usuario: number;
  usuario_nombre_completo: string;
  usuario_nombre: string;
  usuario_apellido: string;
  usuario_email: string;
  usuario_rol: Rol;
  accion: 'ALTA' | 'BAJA' | 'MODIFICACION';
  entidad: string;
  id_entidad: number;
  detalle: string;
  fecha: string;
}

export interface AuditoriaFiltros {
  page?: number;
  limit?: number;
  usuario?: number | string;
  entidad?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
}
