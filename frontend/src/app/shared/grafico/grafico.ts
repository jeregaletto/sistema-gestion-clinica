import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartData,
  ChartOptions,
  ChartType,
  DoughnutController,
  Legend,
  LinearScale,
  PieController,
  Tooltip,
} from 'chart.js';

// Registrar únicamente los componentes necesarios
Chart.register(
  BarController,
  DoughnutController,
  PieController,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
);

@Component({
  selector: 'app-grafico',
  template: `
    <div class="contenedor-grafico">
      <canvas #canvas></canvas>
    </div>
  `,
  styles: `
    .contenedor-grafico {
      position: relative;
      width: 100%;
      height: 100%;
      min-height: 260px;
    }
    canvas {
      width: 100% !important;
      height: 100% !important;
    }
  `,
})
export class Grafico implements AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);
  private chartInstance: Chart | null = null;
  private currentType: ChartType | null = null;
  private canvasListo = false;

  readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  readonly tipo = input.required<ChartType>();
  readonly datos = input.required<ChartData>();
  readonly opciones = input<ChartOptions>();

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.destruirGrafico();
    });

    effect(() => {
      // Registrar dependencias de signals
      const tipo = this.tipo();
      const datos = this.datos();
      const opciones = this.opciones();

      if (this.canvasListo) {
        this.renderizarOGuardar(tipo, datos, opciones);
      }
    });
  }

  ngAfterViewInit(): void {
    this.canvasListo = true;
    this.renderizarOGuardar(this.tipo(), this.datos(), this.opciones());
  }

  private renderizarOGuardar(
    tipo: ChartType,
    datos: ChartData,
    opciones?: ChartOptions,
  ): void {
    const canvas = this.canvasRef().nativeElement;
    if (!canvas) return;

    if (this.chartInstance) {
      if (this.currentType === tipo) {
        this.chartInstance.data = datos;
        if (opciones) {
          this.chartInstance.options = opciones;
        }
        this.chartInstance.update();
        return;
      }
      this.destruirGrafico();
    }

    this.currentType = tipo;
    this.chartInstance = new Chart(canvas, {
      type: tipo,
      data: datos,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        ...opciones,
      },
    });
  }

  private destruirGrafico(): void {
    if (this.chartInstance) {
      this.chartInstance.destroy();
      this.chartInstance = null;
      this.currentType = null;
    }
  }
}
