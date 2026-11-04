import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { mensajeDeError } from '../../../core/utils/http-error';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { PacienteTurno, SolicitarTurno } from '../../../shared/solicitar-turno/solicitar-turno';

@Component({
  selector: 'app-solicitar-turno-paciente',
  imports: [SolicitarTurno, EstadoLista, MatButtonModule, MatIconModule],
  template: `
    <div class="contenedor-pagina">
      <header class="encabezado-pagina">
        <div>
          <h1 class="titulo-pagina">Solicitar turno</h1>
          <p class="subtitulo-pagina">Elegí especialidad, sede, médico, fecha y horario</p>
        </div>
      </header>

      <app-estado-lista [cargando]="cargando()" [error]="error()" (reintentar)="cargar()">
        @if (paciente(); as p) {
          <app-solicitar-turno [paciente]="p" (turnoCreado)="irAMisTurnos()" />
        }
      </app-estado-lista>
    </div>
  `,
})
export class SolicitarTurnoPaciente implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly paciente = signal<PacienteTurno | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.cargar();
  }

  /** La cobertura no se elige: se toma la registrada por el paciente. */
  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.auth.getPerfil().subscribe({
      next: (perfil) => {
        this.paciente.set({ cobertura: perfil.cobertura_nombre });
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err, 'No se pudieron obtener tus datos.'));
        this.cargando.set(false);
      },
    });
  }

  protected irAMisTurnos(): void {
    this.router.navigate(['/paciente/mis-turnos']);
  }
}
