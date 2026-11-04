import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { finalize, forkJoin } from 'rxjs';
import { AgendaItem } from '../../../core/models/agenda.model';
import { Especialidad } from '../../../core/models/especialidad.model';
import { Sede } from '../../../core/models/sede.model';
import { AgendaService } from '../../../core/services/agenda.service';
import { MedicoService } from '../../../core/services/medico.service';
import { aFechaIso, formatearFecha } from '../../../core/utils/fecha';
import { mensajeDeError } from '../../../core/utils/http-error';
import { ConfirmDialog, ConfirmDialogData } from '../../../shared/confirm-dialog/confirm-dialog';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { AgendaDialog, AgendaDialogData } from '../../medico/agenda/agenda-dialog';

export interface AgendaMedicoDialogData {
  idMedico: number;
  medicoNombre: string;
  fecha: Date;
  sede: Sede;
}

/** Rangos horarios de un médico en la sede del operador para una fecha: alta, modificación y baja. */
@Component({
  selector: 'app-agenda-medico-dialog',
  imports: [MatDialogModule, MatTableModule, MatButtonModule, MatIconModule, MatTooltipModule, EstadoLista],
  template: `
    <h2 mat-dialog-title>Agenda de {{ data.medicoNombre }}</h2>
    <mat-dialog-content>
      <p class="texto-secundario">{{ data.sede.nombre }} — {{ formatearFecha(fechaIso) }}</p>
      <app-estado-lista
        [cargando]="cargando()"
        [error]="error()"
        [vacio]="rangos().length === 0"
        mensajeVacio="El médico no tiene rangos horarios cargados en tu sede para esta fecha."
        iconoVacio="event_busy"
        (reintentar)="cargar()"
      >
        <table mat-table [dataSource]="rangos()">
          <ng-container matColumnDef="horario">
            <th mat-header-cell *matHeaderCellDef>Horario</th>
            <td mat-cell *matCellDef="let r">{{ r.hora_entrada }} a {{ r.hora_salida }}</td>
          </ng-container>
          <ng-container matColumnDef="especialidad">
            <th mat-header-cell *matHeaderCellDef>Especialidad</th>
            <td mat-cell *matCellDef="let r">{{ r.especialidad_descripcion }}</td>
          </ng-container>
          <ng-container matColumnDef="turnos">
            <th mat-header-cell *matHeaderCellDef>Turnos confirmados</th>
            <td mat-cell *matCellDef="let r">{{ r.turnos_confirmados }}</td>
          </ng-container>
          <ng-container matColumnDef="acciones">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let r" class="col-acciones">
              <button mat-icon-button matTooltip="Modificar rango" aria-label="Modificar rango" (click)="abrir(r)">
                <mat-icon>edit</mat-icon>
              </button>
              <button mat-icon-button matTooltip="Eliminar rango" aria-label="Eliminar rango" (click)="eliminar(r)">
                <mat-icon>delete</mat-icon>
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
      <button mat-flat-button (click)="abrir()" [disabled]="especialidades().length === 0">
        <mat-icon>add</mat-icon>
        Agregar rango
      </button>
    </mat-dialog-actions>
  `,
})
export class AgendaMedicoDialog implements OnInit {
  protected readonly data = inject<AgendaMedicoDialogData>(MAT_DIALOG_DATA);
  private readonly agendaService = inject(AgendaService);
  private readonly medicoService = inject(MedicoService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly rangos = signal<AgendaItem[]>([]);
  protected readonly especialidades = signal<Especialidad[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly columnas = ['horario', 'especialidad', 'turnos', 'acciones'];
  protected readonly fechaIso = aFechaIso(this.data.fecha);
  protected readonly formatearFecha = formatearFecha;
  protected huboCambios = false;

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    forkJoin({
      rangos: this.agendaService.listar({ medico: this.data.idMedico, sede: this.data.sede.id, fecha: this.fechaIso }),
      medico: this.medicoService.obtener(this.data.idMedico),
    })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ rangos, medico }) => {
          this.rangos.set(rangos);
          this.especialidades.set(medico.especialidades);
        },
        error: (err) => this.error.set(mensajeDeError(err, 'No se pudo cargar la agenda del médico.')),
      });
  }

  protected abrir(rango?: AgendaItem): void {
    this.dialog
      .open<AgendaDialog, AgendaDialogData, boolean>(AgendaDialog, {
        data: {
          rango,
          fechaPredeterminada: this.data.fecha,
          idMedico: this.data.idMedico,
          especialidades: this.especialidades(),
          sedes: [this.data.sede],
          idSedeUsuario: this.data.sede.id,
        },
        width: '480px',
        disableClose: true,
      })
      .afterClosed()
      .subscribe((guardado) => {
        if (!guardado) return;
        this.snackBar.open(rango ? 'Rango horario actualizado con éxito.' : 'Rango horario creado con éxito.', 'Cerrar');
        this.huboCambios = true;
        this.cargar();
      });
  }

  protected eliminar(rango: AgendaItem): void {
    if (Number(rango.turnos_confirmados) > 0) {
      this.snackBar.open(
        `No se puede eliminar: el rango tiene ${rango.turnos_confirmados} turno(s) confirmado(s). Cancelalos primero.`,
        'Cerrar',
        { duration: 6000 },
      );
      return;
    }
    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        data: {
          titulo: 'Eliminar rango horario',
          mensaje: `¿Está seguro de eliminar el rango de ${rango.hora_entrada} a ${rango.hora_salida}?`,
          confirmar: 'Eliminar',
        },
      })
      .afterClosed()
      .subscribe((confirmado) => {
        if (!confirmado) return;
        this.agendaService.eliminar(rango.id).subscribe({
          next: () => {
            this.snackBar.open('Rango horario eliminado con éxito.', 'Cerrar');
            this.huboCambios = true;
            this.cargar();
          },
          error: (err) =>
            this.snackBar.open(mensajeDeError(err, 'No se pudo eliminar el rango horario.'), 'Cerrar', {
              duration: 6000,
            }),
        });
      });
  }
}
