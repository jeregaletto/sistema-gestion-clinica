import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { HistorialClinicoItem } from '../../../core/models/historial-clinico.model';
import { Paciente } from '../../../core/models/paciente.model';
import { HistorialClinicoService } from '../../../core/services/historial-clinico.service';
import { calcularEdad } from '../../../core/utils/fecha';
import { mensajeDeError } from '../../../core/utils/http-error';
import { BuscadorPacientes } from '../../../shared/buscador-pacientes/buscador-pacientes';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';

@Component({
  selector: 'app-historias-clinicas',
  imports: [DatePipe, MatCardModule, MatIconModule, BuscadorPacientes, EstadoLista],
  templateUrl: './historias-clinicas.html',
  styleUrl: './historias-clinicas.scss',
})
export class HistoriasClinicas {
  private readonly historialService = inject(HistorialClinicoService);

  protected readonly paciente = signal<Paciente | null>(null);
  protected readonly registros = signal<HistorialClinicoItem[]>([]);
  protected readonly cargando = signal(false);
  readonly isLoading = this.cargando;
  protected readonly error = signal<string | null>(null);

  protected readonly calcularEdad = calcularEdad;

  protected seleccionar(paciente: Paciente): void {
    this.paciente.set(paciente);
    this.cargar();
  }

  /**
   * Consulta el historial clínico del paciente seleccionado.
   * El backend garantiza que el médico logueado únicamente acceda a los turnos que él mismo atendió.
   */
  protected cargar(): void {
    const paciente = this.paciente();
    if (!paciente) return;
    this.cargando.set(true);
    this.error.set(null);
    this.historialService
      .listarPorPaciente(paciente.id)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (registros) => this.registros.set(registros),
        error: (err) => this.error.set(mensajeDeError(err, 'No se pudo obtener el historial clínico.')),
      });
  }
}
