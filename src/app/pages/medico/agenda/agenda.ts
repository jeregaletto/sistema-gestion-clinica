import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { finalize } from 'rxjs';
import { AgendaItem } from '../../../core/models/agenda.model';
import { Especialidad } from '../../../core/models/especialidad.model';
import { Sede } from '../../../core/models/sede.model';
import { AgendaService } from '../../../core/services/agenda.service';
import { AuthService } from '../../../core/services/auth.service';
import { MedicoService } from '../../../core/services/medico.service';
import { SedeService } from '../../../core/services/sede.service';
import { aFechaIso } from '../../../core/utils/fecha-adapter';
import { hoyIso, parsearFechaIso } from '../../../core/utils/fecha';
import { mensajeDeError } from '../../../core/utils/http-error';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { AgendaDialog } from './agenda-dialog';

@Component({
  selector: 'app-agenda',
  imports: [
    ReactiveFormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatTooltipModule,
    MatCardModule,
    EstadoLista,
  ],
  templateUrl: './agenda.html',
  styleUrl: './agenda.scss',
})
export class Agenda implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly agendaService = inject(AgendaService);
  private readonly medicoService = inject(MedicoService);
  private readonly sedeService = inject(SedeService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly usuario = this.authService.usuario;

  // Fecha seleccionada
  protected readonly fechaControl = new FormControl<Date>(parsearFechaIso(hoyIso()));

  // Datos
  protected readonly rangos = signal<AgendaItem[]>([]);
  protected readonly especialidadesMedico = signal<Especialidad[]>([]);
  protected readonly sedes = signal<Sede[]>([]);

  // Estados
  protected readonly cargando = signal(true);
  readonly isLoading = this.cargando;
  protected readonly error = signal<string | null>(null);
  protected readonly cargandoCatalogos = signal(true);

  protected readonly tieneEspecialidades = computed(() => {
    return this.especialidadesMedico().length > 0;
  });

  protected readonly columnas: string[] = [
    'horario',
    'sede',
    'especialidad',
    'turnosConfirmados',
    'acciones',
  ];

  ngOnInit(): void {
    this.cargarDatosMedico();
    this.cargarSedes();
    this.configurarCambioFecha();
    this.cargarAgenda();
  }

  private configurarCambioFecha(): void {
    this.fechaControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((fecha) => {
      if (fecha) {
        this.cargarAgenda();
      }
    });
  }

  private cargarDatosMedico(): void {
    const id = this.usuario()?.id;
    if (!id) return;

    this.medicoService.obtener(id).subscribe({
      next: (medico) => {
        this.especialidadesMedico.set(medico.especialidades ?? []);
        this.cargandoCatalogos.set(false);
      },
      error: () => this.cargandoCatalogos.set(false),
    });
  }

  private cargarSedes(): void {
    this.sedeService.listar().subscribe({
      next: (sedes) => this.sedes.set(sedes),
    });
  }

  cargarAgenda(): void {
    const idMedico = this.usuario()?.id;
    const fecha = this.fechaControl.value;
    if (!idMedico || !fecha) return;

    this.cargando.set(true);
    this.error.set(null);

    this.agendaService
      .listar({
        medico: idMedico,
        fecha: aFechaIso(fecha),
      })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (items) => this.rangos.set(items),
        error: (err) =>
          this.error.set(mensajeDeError(err, 'No se pudo cargar la agenda del día.')),
      });
  }

  abrirDialogo(rango?: AgendaItem): void {
    const idMedico = this.usuario()?.id;
    const fecha = this.fechaControl.value ?? new Date();
    if (!idMedico) return;

    const dialogRef = this.dialog.open(AgendaDialog, {
      data: {
        rango,
        fechaPredeterminada: fecha,
        idMedico,
        especialidades: this.especialidadesMedico(),
        sedes: this.sedes(),
        idSedeUsuario: this.usuario()?.id_sede ?? null,
      },
      width: '480px',
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((guardado: boolean) => {
      if (guardado) {
        this.snackBar.open(
          rango ? 'Rango horario actualizado con éxito.' : 'Rango horario creado con éxito.',
          'Cerrar',
          { duration: 4000 },
        );
        this.cargarAgenda();
      }
    });
  }

  eliminar(rango: AgendaItem): void {
    if ((Number(rango.turnos_total) || 0) > 0) {
      this.snackBar.open(
        'No se puede eliminar: el rango horario tiene turnos asociados.',
        'Cerrar',
        { duration: 4000 },
      );
      return;
    }

    const ref = this.dialog.open(ConfirmDialog, {
      data: {
        titulo: 'Eliminar rango horario',
        mensaje: `¿Está seguro de eliminar el rango horario de ${rango.hora_entrada} a ${rango.hora_salida} en la sede «${rango.sede_nombre}»?`,
        confirmar: 'Eliminar',
        cancelar: 'Cancelar',
      },
    });

    ref.afterClosed().subscribe((confirmado: boolean) => {
      if (!confirmado) return;

      this.agendaService.eliminar(rango.id).subscribe({
        next: () => {
          this.snackBar.open('Rango horario eliminado con éxito.', 'Cerrar', { duration: 4000 });
          this.cargarAgenda();
        },
        error: (err) => {
          this.snackBar.open(
            mensajeDeError(err, 'No se pudo eliminar el rango horario.'),
            'Cerrar',
            { duration: 5000 },
          );
        },
      });
    });
  }
}
