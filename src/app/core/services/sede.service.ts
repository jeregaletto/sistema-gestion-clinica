import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { Sede, SedeRequest } from '../models/sede.model';

@Injectable({ providedIn: 'root' })
export class SedeService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/sedes`;

  listar(): Observable<Sede[]> {
    return this.http.get<ApiResponse<Sede[]>>(this.url).pipe(map(({ data }) => data));
  }

  obtener(id: number): Observable<Sede> {
    return this.http.get<ApiResponse<Sede>>(`${this.url}/${id}`).pipe(map(({ data }) => data));
  }

  crear(datos: SedeRequest): Observable<Sede> {
    return this.http.post<ApiResponse<Sede>>(this.url, datos).pipe(map(({ data }) => data));
  }

  actualizar(id: number, datos: SedeRequest): Observable<Sede> {
    return this.http.put<ApiResponse<Sede>>(`${this.url}/${id}`, datos).pipe(map(({ data }) => data));
  }

  eliminar(id: number): Observable<{ id: number }> {
    return this.http.delete<ApiResponse<{ id: number }>>(`${this.url}/${id}`).pipe(map(({ data }) => data));
  }
}
