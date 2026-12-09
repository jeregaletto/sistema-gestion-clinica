import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { TurnoProgramado } from '../../../core/models/turno.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { TurnoService } from '../../../core/services/turno.service';
import { aFechaIso, calcularEdad } from '../../../core/utils/fecha';
import { mensajeDeError } from '../../../core/utils/http-error';
import { ConfirmDialog, ConfirmDialogData } from '../../../shared/confirm-dialog/confirm-dialog';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';

export interface TurnosMedicoDialogData {
  idMedico: number;
  medicoNombre: string;
  fecha: Date;
  idSede?: number;
}

/** Turnos confirmados de un médico en la sede del operador para una fecha, con la opción de cancelarlos. */
@Component({
  selector: 'app-turnos-medico-dialog',
  imports: [DatePipe, MatDialogModule, MatTableModule, MatButtonModule, MatIconModule, EstadoLista],
  template: `
    <h2 mat-dialog-title>Turnos confirmados de {{ data.medicoNombre }}</h2>
    <mat-dialog-content>
      <p class="texto-secundario">{{ data.fecha | date: 'dd/MM/yyyy' }}</p>
      <app-estado-lista
        [cargando]="cargando()"
        [error]="error()"
        [vacio]="turnos().length === 0"
        mensajeVacio="El médico no tiene turnos confirmados para esta fecha."
        iconoVacio="event_available"
        (reintentar)="cargar()"
      >
        <table mat-table [dataSource]="turnos()">
          <ng-container matColumnDef="hora">
            <th mat-header-cell *matHeaderCellDef>Hora</th>
            <td mat-cell *matCellDef="let t">{{ t.hora }} hs</td>
          </ng-container>
          <ng-container matColumnDef="paciente">
            <th mat-header-cell *matHeaderCellDef>Paciente</th>
            <td mat-cell *matCellDef="let t">{{ t.paciente }} ({{ calcularEdad(t.paciente_fecha_nacimiento) }} años)</td>
          </ng-container>
          <ng-container matColumnDef="especialidad">
            <th mat-header-cell *matHeaderCellDef>Especialidad</th>
            <td mat-cell *matCellDef="let t">{{ t.especialidad }}</td>
          </ng-container>
          <ng-container matColumnDef="nota">
            <th mat-header-cell *matHeaderCellDef>Nota</th>
            <td mat-cell *matCellDef="let t">{{ t.nota || '—' }}</td>
          </ng-container>
          <ng-container matColumnDef="acciones">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let t" class="col-acciones">
              <button mat-button (click)="cancelar(t)">
                <mat-icon>event_busy</mat-icon>
                Cancelar
              </button>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="columnas"></tr>
          <tr mat-row *matRowDef="let row; columns: columnas"></tr>
        </table>
      </app-estado-lista>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="huboCambios">Cerrar</button>
    </mat-dialog-actions>
  `,
})
export class TurnosMedicoDialog implements OnInit {
  protected readonly data = inject<TurnosMedicoDialogData>(MAT_DIALOG_DATA);
  private readonly turnoService = inject(TurnoService);
  private readonly auth = inject(AuthService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly turnos = signal<TurnoProgramado[]>([]);
  protected readonly cargando = signal(true);
  readonly isLoading = this.cargando;
  protected readonly error = signal<string | null>(null);
  protected readonly columnas = ['hora', 'paciente', 'especialidad', 'nota', 'acciones'];
  protected readonly fechaIso = aFechaIso(this.data.fecha);
  protected readonly calcularEdad = calcularEdad;
  protected huboCambios = false;

  ngOnInit(): void {
    this.cargar();
  }

  /** El backend y frontend limitan al operador a los turnos de su sede. */
  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    const sedeId = this.data.idSede ?? this.auth.usuario()?.id_sede ?? undefined;
    this.turnoService
      .listarProgramados(this.fechaIso, sedeId, this.data.idMedico)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (turnos) => this.turnos.set(turnos.filter((t) => t.estado === 'confirmado')),
        error: (err) => this.error.set(mensajeDeError(err, 'No se pudieron cargar los turnos.')),
      });
  }

  protected cancelar(turno: TurnoProgramado): void {
    // Control de seguridad estricto por sede
    const idSedeOperador = this.auth.usuario()?.id_sede;
    if (this.data.idSede && idSedeOperador && this.data.idSede !== idSedeOperador) {
      this.snackBar.open('No tenés permisos para cancelar turnos de otra sede.', 'Cerrar');
      return;
    }

    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        data: {
          titulo: 'Cancelar turno',
          mensaje: `¿Está seguro de cancelar el turno de las ${turno.hora} hs del paciente «${turno.paciente}»?`,
          confirmar: 'Cancelar turno',
          cancelar: 'Volver',
        },
      })
      .afterClosed()
      .subscribe((confirmado) => {
        if (!confirmado) return;
        this.turnoService.cancelar(turno.id).subscribe({
          next: () => {
            this.snackBar.open('Turno cancelado con éxito.', 'Cerrar');
            this.huboCambios = true;
            this.notificaciones.refrescar();
            this.cargar();
          },
          error: (err) => this.snackBar.open(mensajeDeError(err, 'No se pudo cancelar el turno.'), 'Cerrar'),
        });
      });
  }
}
