import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import {
  HistorialClinicoItem,
  HistorialClinicoRequest,
  HistorialClinicoResponse,
} from '../models/historial-clinico.model';

@Injectable({ providedIn: 'root' })
export class HistorialClinicoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/historial-clinico`;

  crear(datos: HistorialClinicoRequest): Observable<HistorialClinicoResponse> {
    return this.http
      .post<ApiResponse<HistorialClinicoResponse>>(this.url, datos)
      .pipe(map(({ data }) => data));
  }

  /** Historial de un paciente (el médico solo recibe los turnos que atendió él mismo). */
  listarPorPaciente(idPaciente: number): Observable<HistorialClinicoItem[]> {
    return this.http
      .get<ApiResponse<HistorialClinicoItem[]>>(`${this.url}/paciente/${idPaciente}`)
      .pipe(map(({ data }) => data));
  }

  /** Historial del paciente logueado. */
  listarPropio(): Observable<HistorialClinicoItem[]> {
    return this.http
      .get<ApiResponse<HistorialClinicoItem[]>>(`${this.url}/paciente`)
      .pipe(map(({ data }) => data));
  }
}
