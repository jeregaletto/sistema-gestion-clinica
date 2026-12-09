import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { finalize } from 'rxjs';
import { Especialidad } from '../../../core/models/especialidad.model';
import { EspecialidadService } from '../../../core/services/especialidad.service';
import { mensajeDeError } from '../../../core/utils/http-error';

@Component({
  selector: 'app-especialidad-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressBarModule,
    MatIconModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ especialidad ? 'Editar especialidad' : 'Nueva especialidad' }}</h2>

    @if (guardando()) {
      <mat-progress-bar mode="indeterminate" />
    }

    <mat-dialog-content>
      @if (error(); as msj) {
        <div class="alerta-error" role="alert">
          <mat-icon>error</mat-icon>
          <span>{{ msj }}</span>
        </div>
      }

      <form [formGroup]="form" class="form dialog-form" (ngSubmit)="guardar()">
        <mat-form-field appearance="outline">
          <mat-label>Descripción</mat-label>
          <input matInput formControlName="descripcion" maxlength="30" required />
          @if (form.controls.descripcion.hasError('required')) {
            <mat-error>La descripción es obligatoria</mat-error>
          }
          @if (form.controls.descripcion.hasError('maxlength')) {
            <mat-error>Máximo 30 caracteres</mat-error>
          }
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button type="button" [disabled]="guardando()" (click)="dialogRef.close(false)">
        Cancelar
      </button>
      <button
        mat-flat-button
        type="button"
        color="primary"
        [disabled]="form.invalid || guardando()"
        (click)="guardar()"
      >
        Guardar
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .dialog-form {
      padding-top: 8px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 320px;
    }
  `,
})
export class EspecialidadDialog {
  readonly dialogRef = inject(MatDialogRef<EspecialidadDialog>);
  readonly especialidad = inject<Especialidad | null>(MAT_DIALOG_DATA);
  private readonly especialidadService = inject(EspecialidadService);
  private readonly fb = inject(FormBuilder);

  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.group({
    descripcion: [this.especialidad?.descripcion ?? '', [Validators.required, Validators.maxLength(30)]],
  });

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const valor = this.form.getRawValue();
    const datos = { descripcion: valor.descripcion!.trim() };

    this.guardando.set(true);
    this.error.set(null);

    const operacion$ = this.especialidad
      ? this.especialidadService.actualizar(this.especialidad.id, datos)
      : this.especialidadService.crear(datos);

    operacion$.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: () => this.dialogRef.close(true),
      error: (err) =>
        this.error.set(mensajeDeError(err, 'No se pudo guardar la especialidad. Verifique los datos.')),
    });
  }
}
