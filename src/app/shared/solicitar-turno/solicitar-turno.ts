import { Component, OnInit, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { Observable, finalize } from 'rxjs';
import { Especialidad } from '../../core/models/especialidad.model';
import { Medico } from '../../core/models/medico.model';
import { Sede } from '../../core/models/sede.model';
import { DisponibilidadFiltros, HorarioDisponible, TurnoCreado } from '../../core/models/turno.model';
import { DisponibilidadService } from '../../core/services/disponibilidad.service';
import { EspecialidadService } from '../../core/services/especialidad.service';
import { MedicoService } from '../../core/services/medico.service';
import { NotificacionService } from '../../core/services/notificacion.service';
import { SedeService } from '../../core/services/sede.service';
import { TurnoService } from '../../core/services/turno.service';
import { formatearFecha, parsearFechaIso } from '../../core/utils/fecha';
import { mensajeDeError } from '../../core/utils/http-error';

/** Paciente para el que se solicita el turno. `id` solo se envía cuando lo asigna un operador. */
export interface PacienteTurno {
  id?: number;
  nombreCompleto?: string;
  cobertura: string | null;
}

const PASO_HORARIO = 4;

/**
 * Solicitud de turno paso a paso: especialidad → sede → médico → fecha → horario → nota y confirmación.
 * La usan el paciente ("Solicitar turno") y el operador ("Asignar turno", con la sede fija en la suya).
 */
@Component({
  selector: 'app-solicitar-turno',
  imports: [
    ReactiveFormsModule,
    MatStepperModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressBarModule,
  ],
  templateUrl: './solicitar-turno.html',
  styleUrl: './solicitar-turno.scss',
})
export class SolicitarTurno implements OnInit {
  private readonly especialidadService = inject(EspecialidadService);
  private readonly sedeService = inject(SedeService);
  private readonly medicoService = inject(MedicoService);
  private readonly disponibilidadService = inject(DisponibilidadService);
  private readonly turnoService = inject(TurnoService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly snackBar = inject(MatSnackBar);

  readonly paciente = input.required<PacienteTurno>();
  /** Si se indica, la sede queda fija y no se puede elegir otra. */
  readonly sedeFija = input<number | null>(null);
  readonly turnoCreado = output<TurnoCreado>();

  private readonly stepper = viewChild.required(MatStepper);

  protected readonly form = new FormGroup({
    especialidad: new FormControl<number | null>(null, Validators.required),
    sede: new FormControl<number | null>(null, Validators.required),
    medico: new FormControl<number | null>(null, Validators.required),
    fecha: new FormControl<string | null>(null, Validators.required),
    horario: new FormControl<HorarioDisponible | null>(null, Validators.required),
    nota: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(40)],
    }),
  });
  protected readonly c = this.form.controls;

  // Catálogos y opciones de cada paso
  protected readonly especialidades = signal<Especialidad[]>([]);
  protected readonly sedes = signal<Sede[]>([]);
  protected readonly medicos = signal<Medico[]>([]);
  protected readonly fechas = signal<string[]>([]);
  protected readonly horarios = signal<HorarioDisponible[]>([]);

  // Estados
  protected readonly cargandoCatalogos = signal(true);
  protected readonly cargandoOpciones = signal(false);
  protected readonly errorCatalogos = signal<string | null>(null);
  protected readonly errorOpciones = signal<string | null>(null);
  protected readonly errorConfirmacion = signal<string | null>(null);
  protected readonly enviando = signal(false);

  private readonly valores = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  protected readonly resumen = computed(() => {
    const v = this.valores();
    return {
      especialidad: this.especialidades().find((e) => e.id === v.especialidad)?.descripcion ?? '',
      sede: this.sedes().find((s) => s.id === v.sede)?.nombre ?? '',
      medico: this.nombreMedico(this.medicos().find((m) => m.id === v.medico)),
      fecha: this.fechaLarga(v.fecha ?? null),
      hora: v.horario?.hora ?? '',
    };
  });

  protected readonly formatearFecha = formatearFecha;

  constructor() {
    effect(() => {
      const sede = this.sedeFija();
      if (sede) {
        this.c.sede.setValue(sede, { emitEvent: false });
      }
    });
  }

  ngOnInit(): void {
    this.cargarCatalogos();
    this.encadenarPasos();
  }

  protected cargarCatalogos(): void {
    this.cargandoCatalogos.set(true);
    this.errorCatalogos.set(null);
    let pendientes = 2;
    const terminar = () => {
      pendientes--;
      if (pendientes === 0) this.cargandoCatalogos.set(false);
    };
    const onError = (err: unknown) =>
      this.errorCatalogos.set(mensajeDeError(err, 'No se pudieron cargar las especialidades y sedes.'));

    this.especialidadService
      .listar()
      .pipe(finalize(terminar))
      .subscribe({ next: (e) => this.especialidades.set(e), error: onError });
    this.sedeService
      .listar()
      .pipe(finalize(terminar))
      .subscribe({ next: (s) => this.sedes.set(s), error: onError });
  }

  /** Cada paso filtra las opciones del siguiente: al cambiar un valor se limpian los pasos posteriores. */
  private encadenarPasos(): void {
    this.c.especialidad.valueChanges.subscribe(() => this.cargarMedicos());
    this.c.sede.valueChanges.subscribe(() => this.cargarMedicos());
    this.c.medico.valueChanges.subscribe(() => this.cargarFechas());
    this.c.fecha.valueChanges.subscribe(() => this.cargarHorarios());
  }

  private filtros(): DisponibilidadFiltros | null {
    const { especialidad, sede, medico } = this.form.getRawValue();
    return especialidad && sede && medico
      ? { id_especialidad: especialidad, id_sede: sede, id_medico: medico }
      : null;
  }

  private cargarMedicos(): void {
    this.c.medico.reset(null, { emitEvent: false });
    this.limpiarFechas();
    this.medicos.set([]);
    const { especialidad, sede } = this.form.getRawValue();
    if (!especialidad || !sede) return;
    this.consultar(this.medicoService.listar({ especialidad, sede }), (m) => this.medicos.set(m));
  }

  private cargarFechas(): void {
    this.limpiarFechas();
    const filtros = this.filtros();
    if (!filtros) return;
    this.consultar(this.disponibilidadService.fechas(filtros), (f) => this.fechas.set(f));
  }

  private cargarHorarios(): void {
    this.c.horario.reset(null, { emitEvent: false });
    this.horarios.set([]);
    const filtros = this.filtros();
    const fecha = this.c.fecha.value;
    if (!filtros || !fecha) return;
    this.consultar(this.disponibilidadService.horarios(filtros, fecha), (d) => this.horarios.set(d.horarios));
  }

  private limpiarFechas(): void {
    this.c.fecha.reset(null, { emitEvent: false });
    this.c.horario.reset(null, { emitEvent: false });
    this.fechas.set([]);
    this.horarios.set([]);
  }

  private consultar<T>(obs: Observable<T>, next: (v: T) => void): void {
    this.cargandoOpciones.set(true);
    this.errorOpciones.set(null);
    obs.pipe(finalize(() => this.cargandoOpciones.set(false))).subscribe({
      next,
      error: (err) => this.errorOpciones.set(mensajeDeError(err, 'No se pudieron cargar las opciones.')),
    });
  }

  protected confirmar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.enviando.set(true);
    this.errorConfirmacion.set(null);

    this.turnoService
      .crear({
        id_agenda: v.horario!.id_agenda,
        hora: v.horario!.hora,
        nota: v.nota.trim(),
        id_paciente: this.paciente().id,
      })
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: (turno) => {
          this.snackBar.open(
            `Turno confirmado para el ${formatearFecha(turno.fecha)} a las ${turno.hora} hs.`,
            'Cerrar',
            { duration: 6000 },
          );
          this.notificaciones.refrescar();
          this.turnoCreado.emit(turno);
          this.reiniciar();
        },
        error: (err) => {
          // Ej.: el horario se ocupó mientras tanto. Se recargan los horarios y se vuelve a ese paso.
          this.errorConfirmacion.set(mensajeDeError(err, 'No se pudo confirmar el turno.'));
          this.cargarHorarios();
          this.stepper().selectedIndex = PASO_HORARIO;
        },
      });
  }

  protected reiniciar(): void {
    this.stepper().reset();
    this.form.reset({ sede: this.sedeFija() }, { emitEvent: false });
    this.medicos.set([]);
    this.fechas.set([]);
    this.horarios.set([]);
    this.errorConfirmacion.set(null);
  }

  protected nombreMedico(m: Medico | undefined): string {
    return m ? `${m.apellido}, ${m.nombre}` : '';
  }

  protected fechaLarga(fechaIso: string | null): string {
    if (!fechaIso) return '';
    const texto = parsearFechaIso(fechaIso).toLocaleDateString('es-AR', { weekday: 'long' });
    return `${texto.charAt(0).toUpperCase()}${texto.slice(1)} ${formatearFecha(fechaIso)}`;
  }

  protected nombreSedeFija(): string {
    return this.sedes().find((s) => s.id === this.sedeFija())?.nombre ?? '';
  }
}
