import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { Paciente } from '../models/paciente.model';

@Injectable({ providedIn: 'root' })
export class PacienteService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/pacientes`;

  /** Busca pacientes por DNI o apellido. */
  buscar(texto: string): Observable<Paciente[]> {
    const params = new HttpParams().set('q', texto.trim());
    return this.http.get<ApiResponse<Paciente[]>>(this.url, { params }).pipe(map(({ data }) => data));
  }
}
