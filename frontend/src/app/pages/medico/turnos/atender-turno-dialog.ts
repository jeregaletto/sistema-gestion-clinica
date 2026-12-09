import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { finalize } from 'rxjs';
import { HistorialClinicoRequest } from '../../../core/models/historial-clinico.model';
import { TurnoProgramado } from '../../../core/models/turno.model';
import { HistorialClinicoService } from '../../../core/services/historial-clinico.service';
import { TurnoService } from '../../../core/services/turno.service';
import { mensajeDeError } from '../../../core/utils/http-error';
import { textoRequerido } from '../../../core/validators/usuario.validators';

export interface AtenderTurnoDialogData {
  turno: TurnoProgramado;
  soloHistorial?: boolean;
}

export interface AtenderTurnoDialogResult {
  exito: boolean;
  atendidoModificado?: boolean;
}

@Component({
  selector: 'app-atender-turno-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressBarModule,
    MatIconModule,
  ],
  templateUrl: './atender-turno-dialog.html',
  styleUrl: './atender-turno-dialog.scss',
})
export class AtenderTurnoDialog implements OnInit {
  readonly dialogRef = inject(MatDialogRef<AtenderTurnoDialog>);
  readonly data = inject<AtenderTurnoDialogData>(MAT_DIALOG_DATA);

  private readonly fb = inject(FormBuilder);
  private readonly turnoService = inject(TurnoService);
  private readonly historialClinicoService = inject(HistorialClinicoService);

  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly advertencia = signal<string | null>(null);
  protected readonly paso1Completado = signal(false);

  protected readonly form = this.fb.group({
    diagnostico: ['', [textoRequerido, Validators.maxLength(255)]],
    tratamiento: ['', [textoRequerido, Validators.maxLength(255)]],
    observaciones: ['', [Validators.maxLength(255)]],
  });

  ngOnInit(): void {
    if (this.data.soloHistorial || this.data.turno.estado === 'atendido') {
      this.paso1Completado.set(true);
    }
  }

  get esCargaHistorialDirecta(): boolean {
    return !!this.data.soloHistorial || this.data.turno.estado === 'atendido';
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const val = this.form.getRawValue();
    const datos: HistorialClinicoRequest = {
      id_turno: this.data.turno.id,
      diagnostico: val.diagnostico!.trim(),
      tratamiento: val.tratamiento!.trim(),
      observaciones: val.observaciones?.trim() || null,
    };

    this.guardando.set(true);
    this.error.set(null);
    this.advertencia.set(null);

    if (this.paso1Completado()) {
      // Reintento o carga exclusiva del historial
      this.ejecutarPaso2(datos);
    } else {
      // Paso 1: Marcar como atendido
      this.turnoService.atender(this.data.turno.id).subscribe({
        next: () => {
          this.paso1Completado.set(true);
          this.ejecutarPaso2(datos);
        },
        error: (err) => {
          this.guardando.set(false);
          this.error.set(mensajeDeError(err, 'No se pudo marcar el turno como atendido.'));
        },
      });
    }
  }

  private ejecutarPaso2(datos: HistorialClinicoRequest): void {
    this.historialClinicoService
      .crear(datos)
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: () => {
          this.dialogRef.close({ exito: true, atendidoModificado: true });
        },
        error: (err) => {
          const msj = mensajeDeError(err, 'No se pudo guardar el historial clínico.');
          this.error.set(msj);
          this.advertencia.set(
            'El turno ya quedó registrado como ATENDIDO en el sistema, pero el historial clínico no pudo guardarse. Podés corregir los campos y reintentar guardar el historial clínico ahora.',
          );
        },
      });
  }

  cerrar(): void {
    if (this.paso1Completado() && !this.esCargaHistorialDirecta) {
      // El turno fue atendido aunque el historial no se haya guardado
      this.dialogRef.close({ exito: false, atendidoModificado: true });
    } else {
      this.dialogRef.close(false);
    }
  }
}
