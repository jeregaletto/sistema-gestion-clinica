import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-estado-lista',
  imports: [MatProgressSpinnerModule, MatIconModule, MatButtonModule],
  template: `
    @if (cargando()) {
      <div class="centrado">
        <mat-spinner diameter="44" />
      </div>
    } @else if (error(); as msj) {
      <div class="alerta-error" role="alert">
        <mat-icon>error</mat-icon>
        <span class="msj">{{ msj }}</span>
        <button mat-button type="button" (click)="reintentar.emit()">Reintentar</button>
      </div>
    } @else if (vacio()) {
      <div class="vacio">
        <mat-icon class="icono-vacio">{{ iconoVacio() }}</mat-icon>
        <p class="texto-vacio">{{ mensajeVacio() }}</p>
      </div>
    } @else {
      <ng-content />
    }
  `,
  styles: `
    .centrado {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 32px 16px;
    }
    .msj {
      flex: 1;
    }
    .vacio {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 36px 16px;
      color: var(--mat-sys-on-surface-variant);
      gap: 8px;
    }
    .icono-vacio {
      font-size: 40px;
      width: 40px;
      height: 40px;
      opacity: 0.6;
    }
    .texto-vacio {
      margin: 0;
      font: var(--mat-sys-body-large);
    }
  `,
})
export class EstadoLista {
  readonly cargando = input<boolean>(false);
  readonly error = input<string | null>(null);
  readonly vacio = input<boolean>(false);
  readonly mensajeVacio = input<string>('No se encontraron datos.');
  readonly iconoVacio = input<string>('inbox');

  readonly reintentar = output<void>();
}
