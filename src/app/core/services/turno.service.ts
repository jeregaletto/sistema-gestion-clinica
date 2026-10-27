import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { TurnoProgramado } from '../models/turno.model';

@Injectable({ providedIn: 'root' })
export class TurnoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/turnos`;

  listarProgramados(fecha: string, idSede?: number): Observable<TurnoProgramado[]> {
    let params = new HttpParams().set('fecha', fecha);
    if (idSede) {
      params = params.set('id_sede', idSede);
    }
    return this.http
      .get<ApiResponse<TurnoProgramado[]>>(`${this.baseUrl}/programados`, { params })
      .pipe(map(({ data }) => data));
  }

  atender(id: number): Observable<{ id: number; estado: 'atendido' }> {
    return this.http
      .put<ApiResponse<{ id: number; estado: 'atendido' }>>(`${this.baseUrl}/${id}/atender`, {})
      .pipe(map(({ data }) => data));
  }

  cancelar(id: number): Observable<{ id: number; estado: 'cancelado' }> {
    return this.http
      .put<ApiResponse<{ id: number; estado: 'cancelado' }>>(`${this.baseUrl}/${id}/cancelar`, {})
      .pipe(map(({ data }) => data));
  }
}
