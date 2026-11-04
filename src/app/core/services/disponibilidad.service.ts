import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { DisponibilidadFiltros, DisponibilidadHorarios } from '../models/turno.model';

@Injectable({ providedIn: 'root' })
export class DisponibilidadService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/disponibilidad`;

  /** Fechas (YYYY-MM-DD) en que el médico tiene agenda con horarios libres. */
  fechas(filtros: DisponibilidadFiltros): Observable<string[]> {
    return this.http
      .get<ApiResponse<string[]>>(`${this.url}/fechas`, { params: this.params(filtros) })
      .pipe(map(({ data }) => data));
  }

  /** Horarios libres del médico para una fecha. */
  horarios(filtros: DisponibilidadFiltros, fecha: string): Observable<DisponibilidadHorarios> {
    return this.http
      .get<ApiResponse<DisponibilidadHorarios>>(`${this.url}/horarios`, {
        params: this.params(filtros).set('fecha', fecha),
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
