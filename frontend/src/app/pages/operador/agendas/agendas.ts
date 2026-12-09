import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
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
import { AgendaItem } from '../../../core/models/agenda.model';
import { Sede } from '../../../core/models/sede.model';
import { AgendaService } from '../../../core/services/agenda.service';
import { AuthService } from '../../../core/services/auth.service';
import { MedicoService } from '../../../core/services/medico.service';
import { SedeService } from '../../../core/services/sede.service';
import { aFechaIso, hoyIso, parsearFechaIso } from '../../../core/utils/fecha';
import { mensajeDeError } from '../../../core/utils/http-error';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { AgendaDialog, AgendaDialogData } from '../../medico/agenda/agenda-dialog';
import { AgendaMedicoDialog, AgendaMedicoDialogData } from './agenda-medico-dialog';
import { TurnosMedicoDialog, TurnosMedicoDialogData } from './turnos-medico-dialog';

/** Fila de la tabla: un médico con todos sus rangos horarios del día en la sede elegida. */
interface MedicoConAgenda {
  idMedico: number;
  nombre: string;
  rangos: AgendaItem[];
}

@Component({
  selector: 'app-agendas',
  imports: [
    ReactiveFormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatSelectModule,
    MatTooltipModule,
    EstadoLista,
  ],
  templateUrl: './agendas.html',
  styleUrl: './agendas.scss',
})
export class Agendas implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly agendaService = inject(AgendaService);
  private readonly medicoService = inject(MedicoService);
  private readonly sedeService = inject(SedeService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  private readonly idSedeOperador = this.auth.usuario()?.id_sede ?? null;

  protected readonly fechaControl = new FormControl<Date>(parsearFechaIso(hoyIso()), { nonNullable: true });
  protected readonly sedeControl = new FormControl<number | null>(this.idSedeOperador);

  protected readonly sedes = signal<Sede[]>([]);
  protected readonly filas = signal<MedicoConAgenda[]>([]);
  protected readonly cargando = signal(true);
  readonly isLoading = this.cargando;
  protected readonly error = signal<string | null>(null);
  private readonly sedeElegida = signal<number | null>(this.idSedeOperador);

  /**
   * Solo se puede modificar la agenda y los turnos de la sede del operador.
   * Se evalúa de forma estricta contra el id_sede del token/sesión del operador.
   */
  protected readonly esSedePropia = computed(
    () => !!this.idSedeOperador && this.sedeElegida() === this.idSedeOperador,
  );
  protected readonly sedePropia = computed(() => this.sedes().find((s) => s.id === this.idSedeOperador) ?? null);

  protected readonly columnas = ['medico', 'especialidad', 'horario', 'acciones'];

  ngOnInit(): void {
    this.sedeService.listar().subscribe({
      next: (sedes) => this.sedes.set(sedes),
      error: (err) => this.error.set(mensajeDeError(err, 'No se pudieron cargar las sedes.')),
    });

    this.fechaControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cargar());

    this.sedeControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((sede) => {
        this.sedeElegida.set(sede);
        this.cargar();
      });

    this.cargar();
  }

  protected cargar(): void {
    const fecha = this.fechaControl.value;
    const sede = this.sedeControl.value;
    if (!fecha || !sede) return;

    this.cargando.set(true);
    this.error.set(null);
    this.agendaService
      .listar({ fecha: aFechaIso(fecha), sede })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (rangos) => this.filas.set(agruparPorMedico(rangos)),
        error: (err) => this.error.set(mensajeDeError(err, 'No se pudo cargar la agenda de la sede.')),
      });
  }

  protected nuevaAgenda(): void {
    if (!this.esSedePropia()) return;
    const sede = this.sedePropia();
    if (!sede) return;
    // Se ofrecen todos los médicos, aunque todavía no tengan agenda cargada
    this.medicoService.listar().subscribe({
      next: (medicos) =>
        this.dialog
          .open<AgendaDialog, AgendaDialogData, boolean>(AgendaDialog, {
            data: {
              fechaPredeterminada: this.fechaControl.value,
              medicos,
              especialidades: [],
              sedes: [sede],
              idSedeUsuario: sede.id,
            },
            width: '480px',
            disableClose: true,
          })
          .afterClosed()
          .subscribe((guardado) => {
            if (!guardado) return;
            this.snackBar.open('Agenda cargada con éxito.', 'Cerrar');
            this.cargar();
          }),
      error: (err) => this.snackBar.open(mensajeDeError(err, 'No se pudieron cargar los médicos.'), 'Cerrar'),
    });
  }

  protected editarAgenda(fila: MedicoConAgenda): void {
    if (!this.esSedePropia()) return;
    const sede = this.sedePropia();
    if (!sede) return;
    this.dialog
      .open<AgendaMedicoDialog, AgendaMedicoDialogData, boolean>(AgendaMedicoDialog, {
        data: { idMedico: fila.idMedico, medicoNombre: fila.nombre, fecha: this.fechaControl.value, sede },
        width: '640px',
      })
      .afterClosed()
      .subscribe((huboCambios) => huboCambios && this.cargar());
  }

  protected verTurnos(fila: MedicoConAgenda): void {
    if (!this.esSedePropia()) return;
    this.dialog
      .open<TurnosMedicoDialog, TurnosMedicoDialogData, boolean>(TurnosMedicoDialog, {
        data: {
          idMedico: fila.idMedico,
          medicoNombre: fila.nombre,
          fecha: this.fechaControl.value,
          idSede: this.idSedeOperador ?? undefined,
        },
        width: '760px',
      })
      .afterClosed()
      .subscribe((huboCambios) => huboCambios && this.cargar());
  }
}

function agruparPorMedico(rangos: AgendaItem[]): MedicoConAgenda[] {
  const porMedico = new Map<number, MedicoConAgenda>();
  for (const r of rangos) {
    const fila = porMedico.get(r.id_medico) ?? { idMedico: r.id_medico, nombre: r.medico_nombre, rangos: [] };
    fila.rangos.push(r);
    porMedico.set(r.id_medico, fila);
  }
  return [...porMedico.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
}
