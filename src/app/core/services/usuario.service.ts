import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { PaginatedResponse } from '../models/paginacion.model';
import {
  Usuario,
  UsuarioActualizarRequest,
  UsuarioCrearRequest,
  UsuarioFiltros,
} from '../models/usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/usuarios`;

  listar(filtros?: UsuarioFiltros): Observable<PaginatedResponse<Usuario>> {
    let params = new HttpParams();
    if (filtros?.page) {
      params = params.set('page', filtros.page);
    }
    if (filtros?.limit) {
      params = params.set('limit', filtros.limit);
    }
    if (filtros?.nombre?.trim()) {
      params = params.set('nombre', filtros.nombre.trim());
    }
    if (filtros?.apellido?.trim()) {
      params = params.set('apellido', filtros.apellido.trim());
    }
    if (filtros?.rol) {
      params = params.set('rol', filtros.rol);
    }
    if (filtros?.id_sede) {
      params = params.set('id_sede', filtros.id_sede);
    }
    return this.http
      .get<ApiResponse<PaginatedResponse<Usuario>>>(this.url, { params })
      .pipe(map(({ data }) => data));
  }

  obtener(id: number): Observable<Usuario> {
    return this.http.get<ApiResponse<Usuario>>(`${this.url}/${id}`).pipe(map(({ data }) => data));
  }

  crear(datos: UsuarioCrearRequest): Observable<Usuario> {
    return this.http.post<ApiResponse<Usuario>>(this.url, datos).pipe(map(({ data }) => data));
  }

  actualizar(id: number, datos: UsuarioActualizarRequest): Observable<Usuario> {
    return this.http.put<ApiResponse<Usuario>>(`${this.url}/${id}`, datos).pipe(map(({ data }) => data));
  }
}
