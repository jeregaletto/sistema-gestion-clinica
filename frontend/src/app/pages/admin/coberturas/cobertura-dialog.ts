import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { finalize } from 'rxjs';
import { Cobertura } from '../../../core/models/cobertura.model';
import { CoberturaService } from '../../../core/services/cobertura.service';
import { mensajeDeError } from '../../../core/utils/http-error';

@Component({
  selector: 'app-cobertura-dialog',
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
    <h2 mat-dialog-title>{{ cobertura ? 'Editar cobertura' : 'Nueva cobertura' }}</h2>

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
          <input matInput formControlName="nombre" maxlength="30" required />
          @if (form.controls.nombre.hasError('required')) {
            <mat-error>El nombre es obligatorio</mat-error>
          }
          @if (form.controls.nombre.hasError('maxlength')) {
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
export class CoberturaDialog {
  readonly dialogRef = inject(MatDialogRef<CoberturaDialog>);
  readonly cobertura = inject<Cobertura | null>(MAT_DIALOG_DATA);
  private readonly coberturaService = inject(CoberturaService);
  private readonly fb = inject(FormBuilder);

  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.group({
    nombre: [this.cobertura?.nombre ?? '', [Validators.required, Validators.maxLength(30)]],
  });

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const valor = this.form.getRawValue();
    const datos = { nombre: valor.nombre!.trim() };

    this.guardando.set(true);
    this.error.set(null);

    const operacion$ = this.cobertura
      ? this.coberturaService.actualizar(this.cobertura.id, datos)
      : this.coberturaService.crear(datos);

    operacion$.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: () => this.dialogRef.close(true),
      error: (err) =>
        this.error.set(mensajeDeError(err, 'No se pudo guardar la cobertura. Verifique los datos.')),
    });
  }
}
