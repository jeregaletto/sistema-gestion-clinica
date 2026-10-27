import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import {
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
}
