import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { finalize } from 'rxjs';
import { AgendaItem, AgendaRequest } from '../../../core/models/agenda.model';
import { Especialidad } from '../../../core/models/especialidad.model';
import { Medico } from '../../../core/models/medico.model';
import { Sede } from '../../../core/models/sede.model';
import { AgendaService } from '../../../core/services/agenda.service';
import { aFechaIso, parsearFechaIso } from '../../../core/utils/fecha';
import { mensajeDeError } from '../../../core/utils/http-error';

export interface AgendaDialogData {
  rango?: AgendaItem;
  fechaPredeterminada: Date;
  /** Médico dueño de la agenda. Si no se indica, se elige de `medicos` (alta de agenda del operador). */
  idMedico?: number;
  medicos?: Medico[];
  especialidades: Especialidad[];
  sedes: Sede[];
  idSedeUsuario: number | null;
}

function horarioValido(group: AbstractControl): ValidationErrors | null {
  const entrada = group.get('hora_entrada')?.value;
  const salidaCtrl = group.get('hora_salida');
  const salida = salidaCtrl?.value;
  if (!entrada || !salida) return null;
  if (salida <= entrada) {
    if (!salidaCtrl?.hasError('noPosterior')) {
      salidaCtrl?.setErrors({ ...(salidaCtrl.errors ?? {}), noPosterior: true });
    }
    return { horarioInvalido: true };
  } else if (salidaCtrl?.hasError('noPosterior')) {
    const { noPosterior, ...resto } = salidaCtrl.errors ?? {};
    salidaCtrl.setErrors(Object.keys(resto).length ? resto : null);
  }
  return null;
}

@Component({
  selector: 'app-agenda-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatButtonModule,
    MatProgressBarModule,
    MatIconModule,
  ],
  templateUrl: './agenda-dialog.html',
  styleUrl: './agenda-dialog.scss',
})
export class AgendaDialog implements OnInit {
  readonly dialogRef = inject(MatDialogRef<AgendaDialog>);
  readonly data = inject<AgendaDialogData>(MAT_DIALOG_DATA);

  private readonly fb = inject(FormBuilder);
  private readonly agendaService = inject(AgendaService);

  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly especialidades = signal<Especialidad[]>(this.data.especialidades);

  protected form!: FormGroup;

  get esEdicion(): boolean {
    return !!this.data.rango;
  }

  /** El médico se elige en el formulario solo si no viene dado. */
  get eligeMedico(): boolean {
    return !this.data.idMedico && !!this.data.medicos;
  }

  get tieneTurnosConfirmados(): boolean {
    return (Number(this.data.rango?.turnos_confirmados) || 0) > 0;
  }

  ngOnInit(): void {
    const r = this.data.rango;
    const fecha = r ? parsearFechaIso(r.fecha) : this.data.fechaPredeterminada;
    const idSedeInicial = r?.id_sede ?? this.data.idSedeUsuario ?? (this.data.sedes[0]?.id ?? null);
    const idEspecialidadInicial = r?.id_especialidad ?? (this.data.especialidades[0]?.id ?? null);

    this.form = this.fb.group(
      {
        id_medico: [this.data.idMedico ?? null, [Validators.required]],
        fecha: [
          { value: fecha, disabled: this.tieneTurnosConfirmados },
          [Validators.required],
        ],
        hora_entrada: [r?.hora_entrada ?? '08:00', [Validators.required]],
        hora_salida: [r?.hora_salida ?? '12:00', [Validators.required]],
        id_sede: [
          { value: idSedeInicial, disabled: this.tieneTurnosConfirmados },
          [Validators.required],
        ],
        id_especialidad: [
          { value: idEspecialidadInicial, disabled: this.tieneTurnosConfirmados },
          [Validators.required],
        ],
      },
      { validators: horarioValido },
    );

    // Al elegir el médico se ofrecen solo sus especialidades
    this.form.get('id_medico')!.valueChanges.subscribe((idMedico: number | null) => {
      const especialidades = this.data.medicos?.find((m) => m.id === idMedico)?.especialidades ?? [];
      this.especialidades.set(especialidades);
      this.form.get('id_especialidad')!.setValue(especialidades[0]?.id ?? null);
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const val = this.form.getRawValue();
    const datos: AgendaRequest = {
      fecha: aFechaIso(val.fecha),
      hora_entrada: val.hora_entrada,
      hora_salida: val.hora_salida,
      id_medico: Number(val.id_medico),
      id_especialidad: Number(val.id_especialidad),
      id_sede: Number(val.id_sede),
    };

    this.guardando.set(true);
    this.error.set(null);

    const operacion$ = this.data.rango
      ? this.agendaService.actualizar(this.data.rango.id, datos)
      : this.agendaService.crear(datos);

    operacion$.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: () => this.dialogRef.close(true),
      error: (err) =>
        this.error.set(
          mensajeDeError(err, 'No se pudo guardar el rango horario. Verifique que no haya solapamientos.'),
        ),
    });
  }
}
