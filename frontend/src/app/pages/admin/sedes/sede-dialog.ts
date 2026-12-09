import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { finalize } from 'rxjs';
import { Sede } from '../../../core/models/sede.model';
import { SedeService } from '../../../core/services/sede.service';
import { mensajeDeError } from '../../../core/utils/http-error';

@Component({
  selector: 'app-sede-dialog',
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
    <h2 mat-dialog-title>{{ sede ? 'Editar sede' : 'Nueva sede' }}</h2>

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
          <mat-label>Nombre</mat-label>
          <input matInput formControlName="nombre" maxlength="50" required />
          @if (form.controls.nombre.hasError('required')) {
            <mat-error>El nombre es obligatorio</mat-error>
          }
          @if (form.controls.nombre.hasError('maxlength')) {
            <mat-error>Máximo 50 caracteres</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Dirección</mat-label>
          <input matInput formControlName="direccion" maxlength="100" required />
          @if (form.controls.direccion.hasError('required')) {
            <mat-error>La dirección es obligatoria</mat-error>
          }
          @if (form.controls.direccion.hasError('maxlength')) {
            <mat-error>Máximo 100 caracteres</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Teléfono</mat-label>
          <input matInput formControlName="telefono" maxlength="15" required />
          @if (form.controls.telefono.hasError('required')) {
            <mat-error>El teléfono es obligatorio</mat-error>
          }
          @if (form.controls.telefono.hasError('maxlength')) {
            <mat-error>Máximo 15 caracteres</mat-error>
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
export class SedeDialog {
  readonly dialogRef = inject(MatDialogRef<SedeDialog>);
  readonly sede = inject<Sede | null>(MAT_DIALOG_DATA);
  private readonly sedeService = inject(SedeService);
  private readonly fb = inject(FormBuilder);

  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.group({
    nombre: [this.sede?.nombre ?? '', [Validators.required, Validators.maxLength(50)]],
    direccion: [this.sede?.direccion ?? '', [Validators.required, Validators.maxLength(100)]],
    telefono: [this.sede?.telefono ?? '', [Validators.required, Validators.maxLength(15)]],
  });

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const valor = this.form.getRawValue();
    const datos = {
      nombre: valor.nombre!.trim(),
      direccion: valor.direccion!.trim(),
      telefono: valor.telefono!.trim(),
    };

    this.guardando.set(true);
    this.error.set(null);

    const operacion$ = this.sede
      ? this.sedeService.actualizar(this.sede.id, datos)
      : this.sedeService.crear(datos);

    operacion$.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: () => this.dialogRef.close(true),
      error: (err) =>
        this.error.set(mensajeDeError(err, 'No se pudo guardar la sede. Verifique los datos.')),
    });
  }
}
