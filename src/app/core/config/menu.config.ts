import { Rol } from '../models/rol.model';

export interface MenuItem {
  label: string;
  icon: string;
  /** Ruta relativa dentro de la sección del rol (/<rol>/<path>). */
  path: string;
}

/**
 * Opciones del menú de cada rol. A partir de esta configuración se generan
 * tanto el menú lateral como las rutas de cada sección (ver app.routes.ts).
 */
export const MENU_POR_ROL: Record<Rol, MenuItem[]> = {
  paciente: [
    { label: 'Solicitar turno', icon: 'event_available', path: 'solicitar-turno' },
    { label: 'Mis turnos', icon: 'event_note', path: 'mis-turnos' },
    { label: 'Mis datos', icon: 'badge', path: 'mis-datos' },
  ],
  medico: [
    { label: 'Mi agenda', icon: 'calendar_month', path: 'agenda' },
    { label: 'Turnos del día', icon: 'today', path: 'turnos' },
    { label: 'Historias clínicas', icon: 'folder_shared', path: 'historias-clinicas' },
  ],
  operador: [
    { label: 'Agenda y turnos', icon: 'calendar_month', path: 'agendas' },
    { label: 'Asignar turno', icon: 'event_available', path: 'asignar-turno' },
    { label: 'Alta de paciente', icon: 'person_add', path: 'pacientes' },
  ],
  admin: [
    { label: 'Sedes', icon: 'apartment', path: 'sedes' },
    { label: 'Especialidades', icon: 'medical_services', path: 'especialidades' },
    { label: 'Coberturas', icon: 'health_and_safety', path: 'coberturas' },
    { label: 'Usuarios', icon: 'manage_accounts', path: 'usuarios' },
    { label: 'Auditoría', icon: 'policy', path: 'auditoria' },
    { label: 'Reportes', icon: 'bar_chart', path: 'reportes' },
  ],
};
