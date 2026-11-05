import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { Cobertura } from '../../../core/models/cobertura.model';
import { CoberturaService } from '../../../core/services/cobertura.service';
import { mensajeDeError } from '../../../core/utils/http-error';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { CoberturaDialog } from './cobertura-dialog';

@Component({
  selector: 'app-coberturas',
  imports: [
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    EstadoLista,
  ],
  templateUrl: './coberturas.html',
  styleUrl: './coberturas.scss',
})
export class Coberturas {
  private readonly coberturaService = inject(CoberturaService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly coberturas = signal<Cobertura[]>([]);
  protected readonly cargando = signal(true);
  readonly isLoading = this.cargando;
  protected readonly error = signal<string | null>(null);
  protected readonly filtro = signal('');

  protected readonly columnas: string[] = ['nombre', 'acciones'];

  protected readonly coberturasFiltradas = computed(() => {
    const texto = this.filtro().toLowerCase().trim();
    const lista = this.coberturas();
    if (!texto) return lista;
    return lista.filter((c) => c.nombre.toLowerCase().includes(texto));
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.coberturaService
      .listar()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (items) => this.coberturas.set(items),
        error: (err) =>
          this.error.set(mensajeDeError(err, 'No se pudieron cargar las coberturas.')),
      });
  }

  actualizarFiltro(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.filtro.set(input.value);
  }

  abrirDialogo(cobertura?: Cobertura): void {
    const dialogRef = this.dialog.open(CoberturaDialog, {
      data: cobertura ?? null,
      width: '450px',
    });

    dialogRef.afterClosed().subscribe((guardado: boolean) => {
      if (guardado) {
        this.snackBar.open(
          cobertura ? 'Cobertura modificada con éxito.' : 'Cobertura creada con éxito.',
          'Cerrar',
          { duration: 4000 },
        );
        this.cargar();
      }
    });
  }

  eliminar(cobertura: Cobertura): void {
    const ref = this.dialog.open(ConfirmDialog, {
      data: {
        titulo: 'Eliminar cobertura',
        mensaje: `¿Está seguro de eliminar la cobertura «${cobertura.nombre}»?`,
        confirmar: 'Eliminar',
        cancelar: 'Cancelar',
      },
    });

    ref.afterClosed().subscribe((confirmado: boolean) => {
      if (!confirmado) return;

      this.coberturaService.eliminar(cobertura.id).subscribe({
        next: () => {
          this.snackBar.open('Cobertura eliminada con éxito.', 'Cerrar', { duration: 4000 });
          this.cargar();
        },
        error: (err) => {
          this.snackBar.open(
            mensajeDeError(err, 'No se pudo eliminar la cobertura.'),
            'Cerrar',
            { duration: 5000 },
          );
        },
      });
    });
  }
}
