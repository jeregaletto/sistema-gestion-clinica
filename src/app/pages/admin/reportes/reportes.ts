import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { ChartData, ChartOptions } from 'chart.js';
import { finalize, forkJoin } from 'rxjs';
import {
  RankingMedico,
  ReporteFiltros,
  TasaCancelacion,
  TurnosPorEspecialidad,
  TurnosPorSede,
} from '../../../core/models/reporte.model';
import { ReporteService } from '../../../core/services/reporte.service';
import { aFechaIso } from '../../../core/utils/fecha-adapter';
import { mensajeDeError } from '../../../core/utils/http-error';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { Grafico } from '../../../shared/grafico/grafico';

@Component({
  selector: 'app-reportes',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatDatepickerModule,
    EstadoLista,
    Grafico,
  ],
  templateUrl: './reportes.html',
  styleUrl: './reportes.scss',
})
export class Reportes implements OnInit {
  private readonly reporteService = inject(ReporteService);
  private readonly destroyRef = inject(DestroyRef);

  // Estados globales
  protected readonly cargando = signal(true);
  readonly isLoading = this.cargando;
  protected readonly error = signal<string | null>(null);

  // Datos de los 4 indicadores
  protected readonly tasa = signal<TasaCancelacion | null>(null);
  protected readonly especialidades = signal<TurnosPorEspecialidad[]>([]);
  protected readonly sedes = signal<TurnosPorSede[]>([]);
  protected readonly ranking = signal<RankingMedico[]>([]);

  // Filtro de rango de fechas único
  protected readonly rangoFechas = new FormGroup({
    inicio: new FormControl<Date | null>(null),
    fin: new FormControl<Date | null>(null),
  });

  protected readonly columnasRanking: string[] = ['posicion', 'medico', 'cantidad'];

  // Datos calculados para los gráficos
  protected readonly datosBarras = computed<ChartData<'bar'>>(() => {
    const items = this.especialidades();
    return {
      labels: items.map((i) => i.descripcion),
      datasets: [
        {
          label: 'Turnos',
          data: items.map((i) => i.cantidad_turnos),
          backgroundColor: '#00838f',
          borderRadius: 4,
        },
      ],
    };
  });

  protected readonly opcionesBarras: ChartOptions<'bar'> = {
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { stepSize: 1 },
      },
    },
  };

  protected readonly datosDona = computed<ChartData<'doughnut'>>(() => {
    const items = this.sedes();
    return {
      labels: items.map((i) => i.nombre),
      datasets: [
        {
          data: items.map((i) => i.cantidad_turnos),
          backgroundColor: [
            '#00838f',
            '#0288d1',
            '#26a69a',
            '#ab47bc',
            '#ffa726',
            '#ef5350',
            '#78909c',
          ],
        },
      ],
    };
  });

  protected readonly porcentajeCancelacion = computed(() => {
    const t = this.tasa();
    if (!t || t.total_turnos === 0) return '0.0%';
    return (t.tasa_cancelacion * 100).toFixed(1) + '%';
  });

  protected readonly totalTurnosEspecialidades = computed(() => {
    return this.especialidades().reduce((acc, curr) => acc + curr.cantidad_turnos, 0);
  });

  protected readonly totalTurnosSedes = computed(() => {
    return this.sedes().reduce((acc, curr) => acc + curr.cantidad_turnos, 0);
  });

  ngOnInit(): void {
    this.configurarRangoFechas();
    this.cargar();
  }

  private configurarRangoFechas(): void {
    this.rangoFechas.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ inicio, fin }) => {
      if (inicio && fin) {
        if (inicio <= fin) {
          this.cargar();
        }
      } else if (!inicio && !fin) {
        this.cargar();
      }
    });
  }

  limpiarFiltro(): void {
    this.rangoFechas.setValue({ inicio: null, fin: null });
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    const { inicio, fin } = this.rangoFechas.value;
    const filtros: ReporteFiltros = {
      fecha_desde: inicio ? aFechaIso(inicio) : undefined,
      fecha_hasta: fin ? aFechaIso(fin) : undefined,
    };

    forkJoin({
      tasa: this.reporteService.tasaCancelacion(filtros),
      especialidades: this.reporteService.turnosPorEspecialidad(filtros),
      sedes: this.reporteService.turnosPorSede(filtros),
      ranking: this.reporteService.rankingMedicos(filtros),
    })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ tasa, especialidades, sedes, ranking }) => {
          this.tasa.set(tasa);
          this.especialidades.set(especialidades);
          this.sedes.set(sedes);
          this.ranking.set(ranking);
        },
        error: (err) => {
          this.error.set(mensajeDeError(err, 'No se pudieron cargar los reportes y estadísticas.'));
        },
      });
  }
}
