import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { Cobertura, CoberturaRequest } from '../models/cobertura.model';

@Injectable({ providedIn: 'root' })
export class CoberturaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/coberturas`;

  listar(): Observable<Cobertura[]> {
    return this.http.get<ApiResponse<Cobertura[]>>(this.url).pipe(map(({ data }) => data));
  }

  obtener(id: number): Observable<Cobertura> {
    return this.http.get<ApiResponse<Cobertura>>(`${this.url}/${id}`).pipe(map(({ data }) => data));
  }

  crear(datos: CoberturaRequest): Observable<Cobertura> {
    return this.http.post<ApiResponse<Cobertura>>(this.url, datos).pipe(map(({ data }) => data));
  }

  actualizar(id: number, datos: CoberturaRequest): Observable<Cobertura> {
    return this.http.put<ApiResponse<Cobertura>>(`${this.url}/${id}`, datos).pipe(map(({ data }) => data));
  }

  eliminar(id: number): Observable<{ id: number }> {
    return this.http.delete<ApiResponse<{ id: number }>>(`${this.url}/${id}`).pipe(map(({ data }) => data));
  }
}
