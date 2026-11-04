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

/** La nueva contraseña es opcional; si se completa, debe repetirse igual. */
const passwordsIguales: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value as string;
  const confirmar = group.get('confirmarPassword');
  if (!confirmar) return null;
  const { noCoinciden, ...resto } = confirmar.errors ?? {};
  if (password && password !== confirmar.value) {
    confirmar.setErrors({ ...resto, noCoinciden: true });
  } else if (noCoinciden) {
    confirmar.setErrors(Object.keys(resto).length ? resto : null);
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
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly ocultarPassword = signal(true);
  protected readonly formatearFecha = formatearFecha;

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      email: ['', [Validators.required, Validators.email, Validators.maxLength(30)]],
      telefono: ['', [Validators.required, Validators.pattern(/^\d{6,10}$/)]],
      idCobertura: [0, [Validators.required, Validators.min(1)]],
      password: ['', [Validators.minLength(6)]],
      confirmarPassword: [''],
    },
    { validators: passwordsIguales },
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
