import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, finalize, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { Notificacion, NotificacionesResponse } from '../models/notificacion.model';
import { mensajeDeError } from '../utils/http-error';
import { AuthService } from './auth.service';

/**
 * Estado compartido de las notificaciones del usuario logueado.
 * El header muestra el contador; las pantallas llaman a `refrescar()` después de
 * confirmar, cancelar o atender un turno para que se actualice sin recargar.
 */
@Injectable({ providedIn: 'root' })
export class NotificacionService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${environment.apiUrl}/notificaciones`;

  private readonly _notificaciones = signal<Notificacion[]>([]);
  private readonly _noLeidas = signal(0);
  private readonly _cargando = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly notificaciones = this._notificaciones.asReadonly();
  readonly noLeidas = this._noLeidas.asReadonly();
  readonly cargando = this._cargando.asReadonly();
  readonly isLoading = this.cargando;
  readonly error = this._error.asReadonly();

  refrescar(): void {
    if (!this.auth.estaLogueado()) {
      this.limpiar();
      return;
    }
    this._cargando.set(true);
    this.http
      .get<ApiResponse<NotificacionesResponse>>(this.url)
      .pipe(finalize(() => this._cargando.set(false)))
      .subscribe({
        next: ({ data }) => {
          this._notificaciones.set(data.notificaciones);
          this._noLeidas.set(data.no_leidas);
          this._error.set(null);
        },
        error: (err) => this._error.set(mensajeDeError(err, 'No se pudieron cargar las notificaciones.')),
      });
  }

  marcarLeida(notificacion: Notificacion): Observable<void> {
    return this.http.put<ApiResponse<unknown>>(`${this.url}/${notificacion.id}/leer`, {}).pipe(
      tap(() => {
        this._notificaciones.update((lista) =>
          lista.map((n) => (n.id === notificacion.id ? { ...n, leida: 1 } : n)),
        );
        this._noLeidas.set(this._notificaciones().filter((n) => !n.leida).length);
      }),
      map(() => undefined),
    );
  }

  limpiar(): void {
    this._notificaciones.set([]);
    this._noLeidas.set(0);
    this._error.set(null);
  }
}
