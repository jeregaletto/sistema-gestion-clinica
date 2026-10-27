import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { Medico, MedicoFiltros } from '../models/medico.model';

@Injectable({ providedIn: 'root' })
export class MedicoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/medicos`;

  listar(filtros?: MedicoFiltros): Observable<Medico[]> {
    let params = new HttpParams();
    if (filtros?.especialidad) {
      params = params.set('especialidad', filtros.especialidad);
    }
    if (filtros?.sede) {
      params = params.set('sede', filtros.sede);
    }
    return this.http.get<ApiResponse<Medico[]>>(this.url, { params }).pipe(map(({ data }) => data));
  }

  obtener(id: number): Observable<Medico> {
    return this.http.get<ApiResponse<Medico>>(`${this.url}/${id}`).pipe(map(({ data }) => data));
  }
}
