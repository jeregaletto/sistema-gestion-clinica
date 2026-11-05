import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, output, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { Notificacion } from '../../core/models/notificacion.model';
import { ROL_LABEL } from '../../core/models/rol.model';
import { AuthService } from '../../core/services/auth.service';
import { NotificacionService } from '../../core/services/notificacion.service';
import { mensajeDeError } from '../../core/utils/http-error';
import { ConfirmDialog, ConfirmDialogData } from '../../shared/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-header',
  imports: [
    DatePipe,
    RouterLink,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatBadgeModule,
    MatMenuModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly notificaciones = inject(NotificacionService);

  readonly toggleMenu = output<void>();

  protected readonly noLeidas = this.notificaciones.noLeidas;
  protected readonly iconoTipo: Record<Notificacion['tipo'], string> = {
    turno_confirmado: 'event_available',
    turno_cancelado: 'event_busy',
    turno_atendido: 'task_alt',
  };

  constructor() {
    // Al iniciar o cerrar sesión se cargan (o limpian) las notificaciones del usuario de forma reactiva
    effect(() => {
      const user = this.auth.usuario();
      untracked(() => {
        if (user) {
          this.notificaciones.refrescar();
        } else {
          this.notificaciones.limpiar();
        }
      });
    });

    // Al navegar se vuelve a consultar, para ver las generadas por otros usuarios
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.notificaciones.refrescar());
  }

  protected marcarLeida(notificacion: Notificacion): void {
    this.notificaciones.marcarLeida(notificacion).subscribe({
      error: (err) =>
        this.snackBar.open(mensajeDeError(err, 'No se pudo marcar la notificación como leída.'), 'Cerrar'),
    });
  }

  protected readonly usuario = this.auth.usuario;
  protected readonly tipoUsuario = computed(() => {
    const rol = this.auth.rol();
    return rol ? ROL_LABEL[rol] : '';
  });

  protected cerrarSesion(): void {
    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        data: { titulo: 'Cerrar sesión', mensaje: '¿Querés cerrar tu sesión?', confirmar: 'Cerrar sesión' },
      })
      .afterClosed()
      .subscribe((confirmado) => {
        if (!confirmado) return;
        this.auth.logout();
        this.router.navigateByUrl('/');
        this.snackBar.open('Cerraste sesión correctamente.', 'Cerrar');
      });
  }
}
