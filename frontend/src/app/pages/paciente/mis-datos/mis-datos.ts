import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize, forkJoin } from 'rxjs';
import { Cobertura } from '../../../core/models/cobertura.model';
import { Perfil } from '../../../core/models/usuario.model';
import { AuthService } from '../../../core/services/auth.service';
import { CoberturaService } from '../../../core/services/cobertura.service';
import { formatearFecha } from '../../../core/utils/fecha';
import { mensajeDeError } from '../../../core/utils/http-error';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';

/**
 * Validador sincrónico personalizado que evalúa que la confirmación
 * de la contraseña coincida estrictamente con la contraseña antes de permitir el guardado.
 */
export const coincidirContrasenasValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value as string;
  const confirmarControl = group.get('confirmarPassword');

  if (!confirmarControl) return null;
  const confirmar = confirmarControl.value as string;

  // Si ambos campos están vacíos, no se modifica la contraseña
  if (!password && !confirmar) {
    if (confirmarControl.hasError('noCoinciden')) {
      const { noCoinciden, ...resto } = confirmarControl.errors || {};
      confirmarControl.setErrors(Object.keys(resto).length ? resto : null);
    }
    return null;
  }

  // Si alguno está incompleto o difieren, es un error
  if (password !== confirmar) {
    confirmarControl.setErrors({ ...(confirmarControl.errors || {}), noCoinciden: true });
    return { noCoinciden: true };
  }

  // Si coinciden, limpiamos el error específico del control
  if (confirmarControl.hasError('noCoinciden')) {
    const { noCoinciden, ...resto } = confirmarControl.errors || {};
    confirmarControl.setErrors(Object.keys(resto).length ? resto : null);
  }

  return null;
};

@Component({
  selector: 'app-mis-datos',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    EstadoLista,
  ],
  templateUrl: './mis-datos.html',
  styleUrl: './mis-datos.scss',
})
export class MisDatos implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly coberturaService = inject(CoberturaService);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly perfil = signal<Perfil | null>(null);
  protected readonly coberturas = signal<Cobertura[]>([]);
  protected readonly cargando = signal(true);
  readonly isLoading = this.cargando;
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly ocultarPassword = signal(true);
  protected readonly formatearFecha = formatearFecha;

  /**
   * Los datos personales no modificables (nombre, apellido, dni, fecha de nacimiento)
   * se bloquean mediante el estado disabled en el FormGroup.
   */
  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      nombre: [{ value: '', disabled: true }],
      apellido: [{ value: '', disabled: true }],
      dni: [{ value: '', disabled: true }],
      fechaNacimiento: [{ value: '', disabled: true }],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(30)]],
      telefono: ['', [Validators.required, Validators.pattern(/^\d{6,10}$/)]],
      idCobertura: [0, [Validators.required, Validators.min(1)]],
      password: ['', [Validators.minLength(6)]],
      confirmarPassword: [''],
    },
    { validators: coincidirContrasenasValidator },
  );

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    forkJoin({ perfil: this.auth.getPerfil(), coberturas: this.coberturaService.listar() })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ perfil, coberturas }) => {
          this.coberturas.set(coberturas);
          this.mostrar(perfil);
        },
        error: (err) => this.errorCarga.set(mensajeDeError(err, 'No se pudieron obtener tus datos.')),
      });
  }

  private mostrar(perfil: Perfil): void {
    this.perfil.set(perfil);
    this.form.reset({
      nombre: perfil.nombre,
      apellido: perfil.apellido,
      dni: perfil.dni,
      fechaNacimiento: formatearFecha(perfil.fecha_nacimiento),
      email: perfil.email,
      telefono: perfil.telefono ?? '',
      idCobertura: perfil.id_cobertura ?? 0,
      password: '',
      confirmarPassword: '',
    });
  }

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.guardando.set(true);
    this.error.set(null);
    this.auth
      .actualizarPerfil({
        email: v.email.trim(),
        telefono: v.telefono.trim(),
        id_cobertura: v.idCobertura,
        ...(v.password ? { password: v.password } : {}),
      })
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: (perfil) => {
          this.mostrar(perfil);
          this.snackBar.open('Tus datos se actualizaron correctamente.', 'Cerrar');
        },
        error: (err) => {
          const mensaje = mensajeDeError(err, 'No se pudieron guardar los cambios.');
          this.error.set(mensaje);
          if (/email/i.test(mensaje) && /registrad/i.test(mensaje)) {
            this.form.controls.email.setErrors({ duplicado: true });
          }
        },
      });
  }

  protected descartar(): void {
    const perfil = this.perfil();
    if (perfil) this.mostrar(perfil);
    this.error.set(null);
  }
}
