import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import {
  RankingMedico,
  ReporteFiltros,
  TasaCancelacion,
  TurnosPorEspecialidad,
  TurnosPorSede,
} from '../models/reporte.model';

@Injectable({ providedIn: 'root' })
export class ReporteService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/reportes`;

  private construirParams(filtros?: ReporteFiltros): HttpParams {
    let params = new HttpParams();
    if (filtros?.fecha_desde) {
      params = params.set('fecha_desde', filtros.fecha_desde);
    }
    if (filtros?.fecha_hasta) {
      params = params.set('fecha_hasta', filtros.fecha_hasta);
    }
    return params;
  }

  turnosPorEspecialidad(filtros?: ReporteFiltros): Observable<TurnosPorEspecialidad[]> {
    return this.http
      .get<ApiResponse<TurnosPorEspecialidad[]>>(`${this.baseUrl}/turnos-por-especialidad`, {
        params: this.construirParams(filtros),
      })
      .pipe(map(({ data }) => data));
  }

  turnosPorSede(filtros?: ReporteFiltros): Observable<TurnosPorSede[]> {
    return this.http
      .get<ApiResponse<TurnosPorSede[]>>(`${this.baseUrl}/turnos-por-sede`, {
        params: this.construirParams(filtros),
      })
      .pipe(map(({ data }) => data));
  }

  rankingMedicos(filtros?: ReporteFiltros): Observable<RankingMedico[]> {
    return this.http
      .get<ApiResponse<RankingMedico[]>>(`${this.baseUrl}/ranking-medicos`, {
        params: this.construirParams(filtros),
      })
      .pipe(map(({ data }) => data));
  }

  tasaCancelacion(filtros?: ReporteFiltros): Observable<TasaCancelacion> {
    return this.http
      .get<ApiResponse<TasaCancelacion>>(`${this.baseUrl}/tasa-cancelacion`, {
        params: this.construirParams(filtros),
      })
      .pipe(map(({ data }) => data));
  }
}
