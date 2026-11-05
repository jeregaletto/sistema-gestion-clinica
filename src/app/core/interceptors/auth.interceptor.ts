import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

/**
 * Agrega el token JWT a las peticiones dirigidas a la API.
 * Si el backend responde 401 a una petición autenticada, la sesión venció: se cierra, limpia el storage y se va al login.
 * Si ocurre un error 500 catastrófico, brinda feedback visual al usuario.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const snackBar = inject(MatSnackBar);

  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const token = auth.getToken();
  const authReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authReq).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse) {
        if (err.status === 401) {
          auth.logout();
          snackBar.open('Tu sesión expiró. Iniciá sesión nuevamente.', 'Cerrar');
          router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
        } else if (err.status >= 500) {
          snackBar.open('Error interno del servidor. Por favor, intentá nuevamente más tarde.', 'Cerrar', {
            duration: 5000,
          });
        }
      }
      return throwError(() => err);
    }),
  );
};
