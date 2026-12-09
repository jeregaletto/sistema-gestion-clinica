import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AgendaFiltros, AgendaItem, AgendaRequest } from '../models/agenda.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({ providedIn: 'root' })
export class AgendaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/agenda`;

  listar(filtros?: AgendaFiltros): Observable<AgendaItem[]> {
    let params = new HttpParams();
    if (filtros?.medico) {
      params = params.set('medico', filtros.medico);
    }
    if (filtros?.sede) {
      params = params.set('sede', filtros.sede);
    }
    if (filtros?.fecha) {
      params = params.set('fecha', filtros.fecha);
    }
    return this.http.get<ApiResponse<AgendaItem[]>>(this.url, { params }).pipe(map(({ data }) => data));
  }

  obtener(id: number): Observable<AgendaItem> {
    return this.http.get<ApiResponse<AgendaItem>>(`${this.url}/${id}`).pipe(map(({ data }) => data));
  }

  crear(datos: AgendaRequest): Observable<AgendaItem> {
    return this.http.post<ApiResponse<AgendaItem>>(this.url, datos).pipe(map(({ data }) => data));
  }

  actualizar(id: number, datos: AgendaRequest): Observable<AgendaItem> {
    return this.http.put<ApiResponse<AgendaItem>>(`${this.url}/${id}`, datos).pipe(map(({ data }) => data));
  }

  eliminar(id: number): Observable<{ id: number }> {
    return this.http.delete<ApiResponse<{ id: number }>>(`${this.url}/${id}`).pipe(map(({ data }) => data));
  }
}
