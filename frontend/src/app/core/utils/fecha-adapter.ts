import { Injectable } from '@angular/core';
import { NativeDateAdapter } from '@angular/material/core';

/** Adaptador de fechas que además interpreta lo tipeado en formato dd/mm/aaaa. */
@Injectable()
export class FechaAdapter extends NativeDateAdapter {
  override parse(value: unknown, parseFormat?: unknown): Date | null {
    if (typeof value === 'string') {
      const match = value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (match) {
        const [, d, m, a] = match.map(Number);
        const fecha = new Date(a, m - 1, d);
        const valida =
          fecha.getFullYear() === a && fecha.getMonth() === m - 1 && fecha.getDate() === d;
        return valida ? fecha : this.invalid();
      }
    }
    return super.parse(value, parseFormat);
  }
}

/**
 * Convierte una fecha a 'YYYY-MM-DD' (formato que espera el backend).
 * Utiliza estrictamente las funciones de tiempo local (getFullYear, getMonth, getDate),
 * garantizando cero desfase horario frente a husos como UTC-3.
 */
export function aFechaIso(fecha: Date | string | null | undefined): string {
  if (!fecha) return '';
  if (typeof fecha === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return fecha;
    const match = fecha.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (match) {
      const [, y, m, d] = match;
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
    const d = new Date(fecha);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }
  const mm = String(fecha.getMonth() + 1).padStart(2, '0');
  const dd = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mm}-${dd}`;
}
