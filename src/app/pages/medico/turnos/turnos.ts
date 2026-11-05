import { UpperCasePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { finalize } from 'rxjs';
import { Sede } from '../../../core/models/sede.model';
import { TurnoProgramado } from '../../../core/models/turno.model';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { SedeService } from '../../../core/services/sede.service';
import { TurnoService } from '../../../core/services/turno.service';
import { aFechaIso } from '../../../core/utils/fecha-adapter';
import { calcularEdad, hoyIso, parsearFechaIso } from '../../../core/utils/fecha';
import { mensajeDeError } from '../../../core/utils/http-error';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { AtenderTurnoDialog, AtenderTurnoDialogResult } from './atender-turno-dialog';

@Component({
  selector: 'app-turnos',
  imports: [
    UpperCasePipe,
    ReactiveFormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatSelectModule,
    MatChipsModule,
    MatTooltipModule,
    EstadoLista,
  ],
  templateUrl: './turnos.html',
  styleUrl: './turnos.scss',
})
export class Turnos implements OnInit {
  private readonly turnoService = inject(TurnoService);
  private readonly sedeService = inject(SedeService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly notificaciones = inject(NotificacionService);
  private readonly destroyRef = inject(DestroyRef);

  // Filtros
  protected readonly fechaControl = new FormControl<Date>(parsearFechaIso(hoyIso()));
  protected readonly filtroSede = signal<number | ''>('');

  // Datos
  protected readonly turnos = signal<TurnoProgramado[]>([]);
  protected readonly sedes = signal<Sede[]>([]);

  // Fila desplegada para ver nota/detalle
  protected readonly filaExpandida = signal<number | null>(null);

  // Estados
  protected readonly cargando = signal(true);
  readonly isLoading = this.cargando;
  protected readonly error = signal<string | null>(null);

  protected readonly columnas: string[] = [
    'hora',
    'paciente',
    'edad',
    'sede',
    'estado',
    'acciones',
  ];

  ngOnInit(): void {
    this.cargarSedes();
    this.configurarFiltros();
    this.cargar();
  }

  private configurarFiltros(): void {
    this.fechaControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((fecha) => {
      if (fecha) {
        this.cargar();
      }
    });
  }

  private cargarSedes(): void {
    this.sedeService.listar().subscribe({
      next: (sedes) => this.sedes.set(sedes),
    });
  }

  cambioSede(sedeId: number | ''): void {
    this.filtroSede.set(sedeId);
    this.cargar();
  }

  cargar(): void {
    const fecha = this.fechaControl.value;
    if (!fecha) return;

    this.cargando.set(true);
    this.error.set(null);

    const sedeId = this.filtroSede() !== '' ? (this.filtroSede() as number) : undefined;

    this.turnoService
      .listarProgramados(aFechaIso(fecha), sedeId)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (items) => {
          // Ordenar por hora ascendente garantizado
          const ordenados = [...items].sort((a, b) => a.hora.localeCompare(b.hora));
          this.turnos.set(ordenados);
        },
        error: (err) =>
          this.error.set(mensajeDeError(err, 'No se pudieron cargar los turnos programados.')),
      });
  }

  toggleExpandir(id: number, event?: MouseEvent): void {
    // Si el click fue en un botón de acción, no expandir/colapsar
    if (event && (event.target as HTMLElement).closest('button')) {
      return;
    }
    this.filaExpandida.update((actual) => (actual === id ? null : id));
  }

  obtenerEdad(fechaNac: string): string {
    const edad = calcularEdad(fechaNac);
    return `${edad} años`;
  }

  /**
   * Método único para atender un turno y cargar su historial clínico.
   * Centraliza el flujo para posterior extensión (ej. contadores).
   */
  atender(turno: TurnoProgramado, soloHistorial = false): void {
    const dialogRef = this.dialog.open(AtenderTurnoDialog, {
      data: { turno, soloHistorial },
      width: '560px',
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((res: AtenderTurnoDialogResult | boolean) => {
      if (res && typeof res === 'object') {
        if (res.exito) {
          this.snackBar.open(
            soloHistorial
              ? 'Historial clínico guardado con éxito.'
              : 'Turno atendido e historial clínico registrado con éxito.',
            'Cerrar',
            { duration: 4000 },
          );
        } else if (res.atendidoModificado) {
          this.snackBar.open(
            'El turno fue marcado como atendido. Podés cargar el historial clínico pendiente más tarde.',
            'Cerrar',
            { duration: 5000 },
          );
        }
        this.cargar();
        this.notificaciones.refrescar();
      }
    });
  }

  /**
   * Método único para cancelar un turno.
   * Centraliza la cancelación para posterior extensión (ej. contadores).
   */
  cancelar(turno: TurnoProgramado): void {
    const dialogRef = this.dialog.open(ConfirmDialog, {
      data: {
        titulo: 'Cancelar turno',
        mensaje: `¿Está seguro de cancelar el turno de las ${turno.hora} hs del paciente «${turno.paciente}»?`,
        confirmar: 'Cancelar turno',
        cancelar: 'Volver',
      },
    });

    dialogRef.afterClosed().subscribe((confirmado: boolean) => {
      if (!confirmado) return;

      this.turnoService.cancelar(turno.id).subscribe({
        next: () => {
          this.snackBar.open('Turno cancelado con éxito.', 'Cerrar', { duration: 4000 });
          this.cargar();
          this.notificaciones.refrescar();
        },
        error: (err) => {
          this.snackBar.open(
            mensajeDeError(err, 'No se pudo cancelar el turno.'),
            'Cerrar',
            { duration: 5000 },
          );
        },
      });
    });
  }
}
