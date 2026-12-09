import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { Sede } from '../../../core/models/sede.model';
import { SedeService } from '../../../core/services/sede.service';
import { mensajeDeError } from '../../../core/utils/http-error';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { SedeDialog } from './sede-dialog';

@Component({
  selector: 'app-sedes',
  imports: [
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    EstadoLista,
  ],
  templateUrl: './sedes.html',
  styleUrl: './sedes.scss',
})
export class Sedes {
  private readonly sedeService = inject(SedeService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly sedes = signal<Sede[]>([]);
  protected readonly cargando = signal(true);
  readonly isLoading = this.cargando;
  protected readonly error = signal<string | null>(null);
  protected readonly filtro = signal('');

  protected readonly columnas: string[] = ['nombre', 'direccion', 'telefono', 'acciones'];

  protected readonly sedesFiltradas = computed(() => {
    const texto = this.filtro().toLowerCase().trim();
    const lista = this.sedes();
    if (!texto) return lista;
    return lista.filter(
      (s) =>
        s.nombre.toLowerCase().includes(texto) ||
        s.direccion.toLowerCase().includes(texto) ||
        s.telefono.toLowerCase().includes(texto),
    );
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.sedeService
      .listar()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (items) => this.sedes.set(items),
        error: (err) =>
          this.error.set(mensajeDeError(err, 'No se pudieron cargar las sedes.')),
      });
  }

  actualizarFiltro(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.filtro.set(input.value);
  }

  abrirDialogo(sede?: Sede): void {
    const dialogRef = this.dialog.open(SedeDialog, {
      data: sede ?? null,
      width: '450px',
    });

    dialogRef.afterClosed().subscribe((guardado: boolean) => {
      if (guardado) {
        this.snackBar.open(
          sede ? 'Sede modificada con éxito.' : 'Sede creada con éxito.',
          'Cerrar',
          { duration: 4000 },
        );
        this.cargar();
      }
    });
  }

  eliminar(sede: Sede): void {
    const ref = this.dialog.open(ConfirmDialog, {
      data: {
        titulo: 'Eliminar sede',
        mensaje: `¿Está seguro de eliminar la sede «${sede.nombre}»?`,
        confirmar: 'Eliminar',
        cancelar: 'Cancelar',
      },
    });

    ref.afterClosed().subscribe((confirmado: boolean) => {
      if (!confirmado) return;

      this.sedeService.eliminar(sede.id).subscribe({
        next: () => {
          this.snackBar.open('Sede eliminada con éxito.', 'Cerrar', { duration: 4000 });
          this.cargar();
        },
        error: (err) => {
          this.snackBar.open(
            mensajeDeError(err, 'No se pudo eliminar la sede.'),
            'Cerrar',
            { duration: 5000 },
          );
        },
      });
    });
  }
}
