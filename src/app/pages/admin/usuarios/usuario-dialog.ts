import { Component, OnInit, inject, signal } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { finalize } from 'rxjs';
import { Cobertura } from '../../../core/models/cobertura.model';
import { Especialidad } from '../../../core/models/especialidad.model';
import { ROL_LABEL, Rol } from '../../../core/models/rol.model';
import { Sede } from '../../../core/models/sede.model';
import {
  Usuario,
  UsuarioActualizarRequest,
  UsuarioCrearRequest,
} from '../../../core/models/usuario.model';
import { CoberturaService } from '../../../core/services/cobertura.service';
import { EspecialidadService } from '../../../core/services/especialidad.service';
import { SedeService } from '../../../core/services/sede.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { aFechaIso, parsearFechaIso } from '../../../core/utils/fecha';
import { mensajeDeError } from '../../../core/utils/http-error';
import {
  PATRON_DNI,
  PATRON_SOLO_LETRAS,
  PATRON_TELEFONO_BD,
  alMenosUnaEspecialidad,
  fechaNacimientoValida,
  passwordOpcionalMinLength,
  textoRequerido,
} from '../../../core/validators/usuario.validators';

@Component({
  selector: 'app-usuario-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatButtonModule,
    MatProgressBarModule,
    MatChipsModule,
    MatIconModule,
  ],
  templateUrl: './usuario-dialog.html',
  styleUrl: './usuario-dialog.scss',
})
export class UsuarioDialog implements OnInit {
  readonly dialogRef = inject(MatDialogRef<UsuarioDialog>);
  readonly usuario = inject<Usuario | null>(MAT_DIALOG_DATA);

  private readonly fb = inject(FormBuilder);
  private readonly usuarioService = inject(UsuarioService);
  private readonly sedeService = inject(SedeService);
  private readonly especialidadService = inject(EspecialidadService);
  private readonly coberturaService = inject(CoberturaService);

  protected readonly ROL_LABEL = ROL_LABEL;
  protected readonly sedes = signal<Sede[]>([]);
  protected readonly especialidades = signal<Especialidad[]>([]);
  protected readonly coberturas = signal<Cobertura[]>([]);

  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly maxFechaNacimiento = new Date();

  protected readonly rolesDisponibles: { valor: Rol; label: string }[] = [
    { valor: 'operador', label: 'Operador' },
    { valor: 'medico', label: 'Médico' },
    { valor: 'admin', label: 'Administrador' },
  ];

  protected form!: FormGroup;

  ngOnInit(): void {
    this.cargarCatalogos();
    this.inicializarFormulario();
  }

  get esEdicion(): boolean {
    return !!this.usuario;
  }

  private inicializarFormulario(): void {
    const u = this.usuario;
    const fechaNac = u?.fecha_nacimiento ? parsearFechaIso(u.fecha_nacimiento) : null;
    const idsEspecialidades = u?.especialidades?.map((e) => e.id) ?? [];

    this.form = this.fb.group({
      nombre: [
        u?.nombre ?? '',
        [textoRequerido, Validators.maxLength(30), Validators.pattern(PATRON_SOLO_LETRAS)],
      ],
      apellido: [
        u?.apellido ?? '',
        [textoRequerido, Validators.maxLength(30), Validators.pattern(PATRON_SOLO_LETRAS)],
      ],
      dni: [
        u?.dni ?? '',
        [Validators.required, Validators.pattern(PATRON_DNI)],
      ],
      email: [
        u?.email ?? '',
        [Validators.required, Validators.email, Validators.maxLength(30)],
      ],
      password: [
        '',
        this.esEdicion ? [passwordOpcionalMinLength] : [Validators.required, Validators.minLength(6)],
      ],
      fechaNacimiento: [fechaNac, [Validators.required, fechaNacimientoValida]],
      telefono: [
        u?.telefono ?? '',
        [Validators.required, Validators.pattern(PATRON_TELEFONO_BD)],
      ],
      rol: [{ value: u?.rol ?? 'operador', disabled: this.esEdicion }, Validators.required],
      id_sede: [u?.id_sede ?? null],
      id_cobertura: [u?.id_cobertura ?? null],
      especialidades: [idsEspecialidades],
    });

    this.actualizarValidadoresDinamicos(this.usuario?.rol ?? 'operador');

    if (!this.esEdicion) {
      this.form.get('rol')?.valueChanges.subscribe((rol: Rol) => {
        this.actualizarValidadoresDinamicos(rol);
      });
    }
  }

  private actualizarValidadoresDinamicos(rol: Rol): void {
    const sedeControl = this.form.get('id_sede');
    const espControl = this.form.get('especialidades');
    const cobControl = this.form.get('id_cobertura');

    sedeControl?.clearValidators();
    espControl?.clearValidators();
    cobControl?.clearValidators();

    if (rol === 'operador') {
      sedeControl?.setValidators([Validators.required]);
      sedeControl?.enable();
      espControl?.disable();
      espControl?.setValue([]);
      cobControl?.disable();
      cobControl?.setValue(null);
    } else if (rol === 'medico') {
      sedeControl?.setValidators([Validators.required]);
      sedeControl?.enable();
      espControl?.setValidators([Validators.required, alMenosUnaEspecialidad]);
      espControl?.enable();
      cobControl?.disable();
      cobControl?.setValue(null);
    } else if (rol === 'admin') {
      sedeControl?.disable();
      sedeControl?.setValue(null);
      espControl?.disable();
      espControl?.setValue([]);
      cobControl?.disable();
      cobControl?.setValue(null);
    } else if (rol === 'paciente') {
      sedeControl?.disable();
      sedeControl?.setValue(null);
      espControl?.disable();
      espControl?.setValue([]);
      cobControl?.setValidators([Validators.required]);
      cobControl?.enable();
    }

    sedeControl?.updateValueAndValidity();
    espControl?.updateValueAndValidity();
    cobControl?.updateValueAndValidity();
  }

  private cargarCatalogos(): void {
    this.sedeService.listar().subscribe({
      next: (sedes) => this.sedes.set(sedes),
    });
    this.especialidadService.listar().subscribe({
      next: (esp) => this.especialidades.set(esp),
    });
    this.coberturaService.listar().subscribe({
      next: (cobs) => this.coberturas.set(cobs),
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const val = this.form.getRawValue();
    const fechaNac = aFechaIso(val.fechaNacimiento);
    const telefono = val.telefono ? val.telefono.trim() : '';

    this.guardando.set(true);
    this.error.set(null);

    if (this.esEdicion && this.usuario) {
      const datos: UsuarioActualizarRequest = {
        nombre: val.nombre.trim(),
        apellido: val.apellido.trim(),
        dni: val.dni.trim(),
        email: val.email.trim(),
        fecha_nacimiento: fechaNac,
        telefono,
      };

      if (val.password && val.password.trim().length >= 6) {
        datos.password = val.password.trim();
      }

      if (this.usuario.rol === 'operador') {
        datos.id_sede = Number(val.id_sede);
      } else if (this.usuario.rol === 'medico') {
        datos.id_sede = Number(val.id_sede);
        datos.especialidades = Array.from(new Set((val.especialidades ?? []).map(Number)));
      } else if (this.usuario.rol === 'paciente') {
        datos.id_cobertura = Number(val.id_cobertura);
      }

      this.usuarioService
        .actualizar(this.usuario.id, datos)
        .pipe(finalize(() => this.guardando.set(false)))
        .subscribe({
          next: () => this.dialogRef.close(true),
          error: (err) => {
            const msj = mensajeDeError(err, 'No se pudo actualizar el usuario.');
            this.error.set(msj);
            this.marcarCamposDuplicados(msj);
          },
        });
    } else {
      const datos: UsuarioCrearRequest = {
        nombre: val.nombre.trim(),
        apellido: val.apellido.trim(),
        dni: val.dni.trim(),
        email: val.email.trim(),
        password: val.password.trim(),
        fecha_nacimiento: fechaNac,
        telefono,
        rol: val.rol,
      };

      if (val.rol === 'operador') {
        datos.id_sede = Number(val.id_sede);
      } else if (val.rol === 'medico') {
        datos.id_sede = Number(val.id_sede);
        datos.especialidades = Array.from(new Set((val.especialidades ?? []).map(Number)));
      } else if (val.rol === 'admin') {
        datos.id_sede = null;
      }

      this.usuarioService
        .crear(datos)
        .pipe(finalize(() => this.guardando.set(false)))
        .subscribe({
          next: () => this.dialogRef.close(true),
          error: (err) => {
            const msj = mensajeDeError(err, 'No se pudo crear el usuario.');
            this.error.set(msj);
            this.marcarCamposDuplicados(msj);
          },
        });
    }
  }

  private marcarCamposDuplicados(mensaje: string): void {
    if (!/registrad/i.test(mensaje) && !/duplicad/i.test(mensaje)) return;
    if (/DNI/i.test(mensaje)) {
      this.form.get('dni')?.setErrors({ duplicado: true });
      this.form.get('dni')?.markAsTouched();
    }
    if (/email/i.test(mensaje)) {
      this.form.get('email')?.setErrors({ duplicado: true });
      this.form.get('email')?.markAsTouched();
    }
  }
}
