import { DatePipe } from '@angular/common';
import { Component, inject, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { Paciente } from '../../core/models/paciente.model';
import { PacienteService } from '../../core/services/paciente.service';
import { calcularEdad, formatearFecha } from '../../core/utils/fecha';
import { mensajeDeError } from '../../core/utils/http-error';
import { EstadoLista } from '../estado-lista/estado-lista';

/** Busca pacientes por DNI o apellido y emite el que se elige del listado. */
@Component({
  selector: 'app-buscador-pacientes',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    EstadoLista,
  ],
  template: `
    <form class="buscador" (ngSubmit)="buscar()">
      <mat-form-field class="campo">
        <mat-label>DNI o apellido del paciente</mat-label>
        <input matInput [formControl]="texto" autocomplete="off" />
        <mat-icon matSuffix>search</mat-icon>
        @if (texto.hasError('minlength') || texto.hasError('required')) {
          <mat-error>Ingresá al menos 2 caracteres.</mat-error>
        }
      </mat-form-field>
      <button mat-flat-button type="submit" [disabled]="cargando()">Buscar</button>
    </form>

    @if (buscado()) {
      <app-estado-lista
        [cargando]="cargando()"
        [error]="error()"
        [vacio]="pacientes().length === 0"
        mensajeVacio="No se encontraron pacientes con ese DNI o apellido."
        iconoVacio="person_search"
        (reintentar)="buscar()"
      >
        <div class="tabla-responsive mat-elevation-z1">
          <table mat-table [dataSource]="pacientes()">
            <ng-container matColumnDef="paciente">
              <th mat-header-cell *matHeaderCellDef>Paciente</th>
              <td mat-cell *matCellDef="let p">{{ p.apellido }}, {{ p.nombre }}</td>
            </ng-container>
            <ng-container matColumnDef="dni">
              <th mat-header-cell *matHeaderCellDef>DNI</th>
              <td mat-cell *matCellDef="let p">{{ p.dni }}</td>
            </ng-container>
            <ng-container matColumnDef="nacimiento">
              <th mat-header-cell *matHeaderCellDef>Nacimiento</th>
              <td mat-cell *matCellDef="let p">
                {{ p.fecha_nacimiento | date: 'dd/MM/yyyy' : 'UTC' }} ({{ calcularEdad(p.fecha_nacimiento) }} años)
              </td>
            </ng-container>
            <ng-container matColumnDef="cobertura">
              <th mat-header-cell *matHeaderCellDef>Cobertura</th>
              <td mat-cell *matCellDef="let p">{{ p.cobertura_nombre || 'Sin cobertura' }}</td>
            </ng-container>
            <ng-container matColumnDef="acciones">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let p" class="col-acciones">
                <button mat-stroked-button type="button" (click)="elegir(p)">
                  <mat-icon>{{ iconoAccion() }}</mat-icon>
                  {{ textoAccion() }}
                </button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columnas"></tr>
            <tr
              mat-row
              *matRowDef="let row; columns: columnas"
              [class.fila-expandida]="row.id === seleccionadoId()"
            ></tr>
          </table>
        </div>
      </app-estado-lista>
    }
  `,
  styles: `
    .buscador {
      display: flex;
      align-items: flex-start;
      gap: 12px;
    }
    .campo {
      width: 360px;
    }
    .buscador button {
      margin-top: 8px;
    }
  `,
})
export class BuscadorPacientes {
  private readonly pacienteService = inject(PacienteService);

  readonly textoAccion = input('Seleccionar');
  readonly iconoAccion = input('check');
  readonly seleccionado = output<Paciente>();

  protected readonly texto = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(2)],
  });
  protected readonly pacientes = signal<Paciente[]>([]);
  protected readonly cargando = signal(false);
  readonly isLoading = this.cargando;
  protected readonly error = signal<string | null>(null);
  protected readonly buscado = signal(false);
  protected readonly seleccionadoId = signal<number | null>(null);

  protected readonly columnas = ['paciente', 'dni', 'nacimiento', 'cobertura', 'acciones'];
  protected readonly formatearFecha = formatearFecha;
  protected readonly calcularEdad = calcularEdad;

  protected buscar(): void {
    if (this.texto.invalid) {
      this.texto.markAsTouched();
      return;
    }
    this.buscado.set(true);
    this.cargando.set(true);
    this.error.set(null);
    this.pacienteService
      .buscar(this.texto.value)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (pacientes) => this.pacientes.set(pacientes),
        error: (err) => this.error.set(mensajeDeError(err, 'No se pudo realizar la búsqueda.')),
      });
  }

  protected elegir(paciente: Paciente): void {
    this.seleccionadoId.set(paciente.id);
    this.seleccionado.emit(paciente);
  }
}
