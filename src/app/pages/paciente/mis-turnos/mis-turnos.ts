import { UpperCasePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { HistorialClinicoItem } from '../../../core/models/historial-clinico.model';
import { MiTurno } from '../../../core/models/turno.model';
import { HistorialClinicoService } from '../../../core/services/historial-clinico.service';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { TurnoService } from '../../../core/services/turno.service';
import { formatearFecha, hoyIso, parsearFechaIso } from '../../../core/utils/fecha';
import { mensajeDeError } from '../../../core/utils/http-error';
import { ConfirmDialog, ConfirmDialogData } from '../../../shared/confirm-dialog/confirm-dialog';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';

@Component({
  selector: 'app-mis-turnos',
  imports: [UpperCasePipe, RouterLink, MatTableModule, MatButtonModule, MatIconModule, MatChipsModule, EstadoLista],
  templateUrl: './mis-turnos.html',
})
export class MisTurnos implements OnInit {
  private readonly turnoService = inject(TurnoService);
  private readonly historialService = inject(HistorialClinicoService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly turnos = signal<MiTurno[]>([]);
  private readonly historial = signal<HistorialClinicoItem[]>([]);
  protected readonly historialPorTurno = computed(
    () => new Map(this.historial().map((h) => [h.id_turno, h])),
  );

  protected readonly filaExpandida = signal<number | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly columnas = ['fecha', 'hora', 'especialidad', 'medico', 'sede', 'estado', 'acciones'];
  protected readonly formatearFecha = formatearFecha;

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    forkJoin({
      turnos: this.turnoService.misTurnos(),
      historial: this.historialService.listarPropio(),
    }).subscribe({
      next: ({ turnos, historial }) => {
        this.turnos.set(ordenarPorProximidad(turnos));
        this.historial.set(historial);
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err, 'No se pudieron cargar tus turnos.'));
        this.cargando.set(false);
      },
    });
  }

  protected alternar(id: number, event: MouseEvent): void {
    if ((event.target as HTMLElement).closest('button')) return;
    this.filaExpandida.update((actual) => (actual === id ? null : id));
  }

  protected fechaCompleta(t: MiTurno): string {
    const dia = parsearFechaIso(t.fecha).toLocaleDateString('es-AR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, ${t.hora} hs`;
  }

  protected cancelar(turno: MiTurno): void {
    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        data: {
          titulo: 'Cancelar turno',
          mensaje: `¿Está seguro de cancelar el turno del ${formatearFecha(turno.fecha)} a las ${turno.hora} hs con ${turno.medico}?`,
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
            this.notificaciones.refrescar();
            this.cargar();
          },
          error: (err) => this.snackBar.open(mensajeDeError(err, 'No se pudo cancelar el turno.'), 'Cerrar'),
        });
      });
  }
}

/** Ordena del más próximo al menos próximo: primero los próximos (ascendente) y luego los pasados (descendente). */
function ordenarPorProximidad(turnos: MiTurno[]): MiTurno[] {
  const hoy = hoyIso();
  const clave = (t: MiTurno) => `${t.fecha} ${t.hora}`;
  const proximos = turnos.filter((t) => t.fecha >= hoy).sort((a, b) => clave(a).localeCompare(clave(b)));
  const pasados = turnos.filter((t) => t.fecha < hoy).sort((a, b) => clave(b).localeCompare(clave(a)));
  return [...proximos, ...pasados];
}
