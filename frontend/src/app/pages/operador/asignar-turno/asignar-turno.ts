import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { Paciente } from '../../../core/models/paciente.model';
import { AuthService } from '../../../core/services/auth.service';
import { BuscadorPacientes } from '../../../shared/buscador-pacientes/buscador-pacientes';
import { PacienteTurno, SolicitarTurno } from '../../../shared/solicitar-turno/solicitar-turno';

@Component({
  selector: 'app-asignar-turno',
  imports: [BuscadorPacientes, SolicitarTurno, MatButtonModule, MatIconModule, RouterLink],
  template: `
    <div class="contenedor-pagina">
      <header class="encabezado-pagina">
        <div>
          <h1 class="titulo-pagina">Asignar turno</h1>
          <p class="subtitulo-pagina">Buscá al paciente y asignale un turno en tu sede</p>
        </div>
        <a mat-stroked-button routerLink="/operador/pacientes">
          <mat-icon>person_add</mat-icon>
          Alta de paciente
        </a>
      </header>

      <div class="tarjeta-filtros mat-elevation-z1">
        <app-buscador-pacientes textoAccion="Asignar turno" iconoAccion="event" (seleccionado)="paciente.set($event)" />
      </div>

      @if (pacienteTurno(); as p) {
        <h2 class="titulo-seccion">
          <mat-icon>person</mat-icon>
          Turno para {{ p.nombreCompleto }}
        </h2>
        <app-solicitar-turno [paciente]="p" [sedeFija]="idSede" (turnoCreado)="paciente.set(null)" />
      }
    </div>
  `,
  styles: `
    .titulo-seccion {
      display: flex;
      align-items: center;
      gap: 8px;
      font: var(--mat-sys-title-large);
      margin: 8px 0 16px;
    }
  `,
})
export class AsignarTurno {
  protected readonly idSede = inject(AuthService).usuario()?.id_sede ?? null;
  protected readonly paciente = signal<Paciente | null>(null);

  protected readonly pacienteTurno = computed<PacienteTurno | null>(() => {
    const p = this.paciente();
    return p
      ? { id: p.id, nombreCompleto: `${p.apellido}, ${p.nombre} (DNI ${p.dni})`, cobertura: p.cobertura_nombre }
      : null;
  });
}
