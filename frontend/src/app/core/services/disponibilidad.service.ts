import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { DisponibilidadFiltros } from '../models/turno.model';
import { aFechaIso } from '../utils/fecha';

@Injectable({ providedIn: 'root' })
export class DisponibilidadService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/disponibilidad`;

  /** Fechas (YYYY-MM-DD) en que el médico tiene agenda con horarios libres. */
  fechas(filtros: DisponibilidadFiltros): Observable<string[]> {
    return this.http
      .get<ApiResponse<string[]>>(`${this.url}/fechas`, { params: this.params(filtros) })
      // El driver de MySQL devuelve las columnas DATE como Date/ISO con horario (p. ej.
      // '2026-11-20T03:00:00.000Z'); se normalizan a 'YYYY-MM-DD' local antes de usarlas
      // como valor de los chips y como parámetro de /disponibilidad/horarios.
      .pipe(map(({ data }) => data.map(aFechaIso)));
  }

  /** Horarios libres (HH:mm) del médico para una fecha, ya fragmentados por el backend. */
  horarios(filtros: DisponibilidadFiltros, fecha: string): Observable<string[]> {
    return this.http
      .get<ApiResponse<string[]>>(`${this.url}/horarios`, {
        params: this.params(filtros).set('fecha', aFechaIso(fecha)),
      })
      .pipe(map(({ data }) => data));
  }

  private params(filtros: DisponibilidadFiltros): HttpParams {
    return new HttpParams()
      .set('id_medico', filtros.id_medico)
      .set('id_especialidad', filtros.id_especialidad)
      .set('id_sede', filtros.id_sede);
  }
}
