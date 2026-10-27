/**
 * Utilidades de manipulación y formateo de fechas.
 * Todas las fechas del backend se manejan como fecha local sin corrimiento de zona horaria.
 */

export { aFechaIso } from './fecha-adapter';

/** Parsea una cadena 'YYYY-MM-DD' a un objeto Date local. */
export function parsearFechaIso(fechaIso: string): Date {
  const [año, mes, dia] = fechaIso.split('-').map(Number);
  return new Date(año, mes - 1, dia);
}

/** Devuelve la fecha de hoy en formato 'YYYY-MM-DD' local. */
export function hoyIso(): string {
  const hoy = new Date();
  const mm = String(hoy.getMonth() + 1).padStart(2, '0');
  const dd = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mm}-${dd}`;
}

/** Calcula la edad en años a partir de una fecha de nacimiento 'YYYY-MM-DD'. */
export function calcularEdad(fechaNacimiento: string | null | undefined): number {
  if (!fechaNacimiento) return 0;
  const [año, mes, dia] = fechaNacimiento.split('-').map(Number);
  const hoy = new Date();
  let edad = hoy.getFullYear() - año;
  const mesActual = hoy.getMonth() + 1;
  const diaActual = hoy.getDate();
  if (mesActual < mes || (mesActual === mes && diaActual < dia)) {
    edad--;
  }
  return edad;
}

/**
 * Formatea una fecha 'YYYY-MM-DD HH:mm:ss' a 'dd/MM/yyyy HH:mm'
 * sin conversión de huso horario.
 */
export function formatearFechaHora(fechaHora: string | null | undefined): string {
  if (!fechaHora) return '';
  const partes = fechaHora.trim().split(' ');
  const fechaPart = partes[0];
  const horaPart = partes[1] || '';

  const fechaFormateada = formatearFecha(fechaPart);
  if (!horaPart) return fechaFormateada;

  const [hh, mm] = horaPart.split(':');
  return `${fechaFormateada} ${hh ?? '00'}:${mm ?? '00'}`;
}

/** Formatea una fecha 'YYYY-MM-DD' a 'dd/MM/yyyy'. */
export function formatearFecha(fechaIso: string | null | undefined): string {
  if (!fechaIso) return '';
  const partes = fechaIso.split('-');
  if (partes.length !== 3) return fechaIso;
  const [año, mes, dia] = partes;
  return `${dia.padStart(2, '0')}/${mes.padStart(2, '0')}/${año}`;
}
