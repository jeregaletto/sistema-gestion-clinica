import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { AuditoriaFiltros, AuditoriaItem } from '../models/auditoria.model';
import { PaginatedResponse } from '../models/paginacion.model';

@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/auditoria`;

  listar(filtros?: AuditoriaFiltros): Observable<PaginatedResponse<AuditoriaItem>> {
    let params = new HttpParams();
    if (filtros?.page) {
      params = params.set('page', filtros.page);
    }
    if (filtros?.limit) {
      params = params.set('limit', filtros.limit);
    }
    if (filtros?.usuario !== undefined && filtros.usuario !== '') {
      params = params.set('usuario', filtros.usuario);
    }
    if (filtros?.entidad) {
      params = params.set('entidad', filtros.entidad);
    }
    if (filtros?.fecha_desde) {
      params = params.set('fecha_desde', filtros.fecha_desde);
    }
    if (filtros?.fecha_hasta) {
      params = params.set('fecha_hasta', filtros.fecha_hasta);
    }
    return this.http
      .get<ApiResponse<PaginatedResponse<AuditoriaItem>>>(this.url, { params })
      .pipe(map(({ data }) => data));
  }
}
