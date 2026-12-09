import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { Especialidad, EspecialidadRequest } from '../models/especialidad.model';

@Injectable({ providedIn: 'root' })
export class EspecialidadService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/especialidades`;

  listar(): Observable<Especialidad[]> {
    return this.http.get<ApiResponse<Especialidad[]>>(this.url).pipe(map(({ data }) => data));
  }

  obtener(id: number): Observable<Especialidad> {
    return this.http.get<ApiResponse<Especialidad>>(`${this.url}/${id}`).pipe(map(({ data }) => data));
  }

  crear(datos: EspecialidadRequest): Observable<Especialidad> {
    return this.http.post<ApiResponse<Especialidad>>(this.url, datos).pipe(map(({ data }) => data));
  }

  actualizar(id: number, datos: EspecialidadRequest): Observable<Especialidad> {
    return this.http.put<ApiResponse<Especialidad>>(`${this.url}/${id}`, datos).pipe(map(({ data }) => data));
  }

  eliminar(id: number): Observable<{ id: number }> {
    return this.http.delete<ApiResponse<{ id: number }>>(`${this.url}/${id}`).pipe(map(({ data }) => data));
  }
}
