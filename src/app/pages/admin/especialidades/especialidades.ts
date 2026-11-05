import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { Especialidad } from '../../../core/models/especialidad.model';
import { EspecialidadService } from '../../../core/services/especialidad.service';
import { mensajeDeError } from '../../../core/utils/http-error';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { EspecialidadDialog } from './especialidad-dialog';

@Component({
  selector: 'app-especialidades',
  imports: [
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    EstadoLista,
  ],
  templateUrl: './especialidades.html',
  styleUrl: './especialidades.scss',
})
export class Especialidades {
  private readonly especialidadService = inject(EspecialidadService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly especialidades = signal<Especialidad[]>([]);
  protected readonly cargando = signal(true);
  readonly isLoading = this.cargando;
  protected readonly error = signal<string | null>(null);
  protected readonly filtro = signal('');

  protected readonly columnas: string[] = ['descripcion', 'acciones'];

  protected readonly especialidadesFiltradas = computed(() => {
    const texto = this.filtro().toLowerCase().trim();
    const lista = this.especialidades();
    if (!texto) return lista;
    return lista.filter((e) => e.descripcion.toLowerCase().includes(texto));
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.especialidadService
      .listar()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (items) => this.especialidades.set(items),
        error: (err) =>
          this.error.set(mensajeDeError(err, 'No se pudieron cargar las especialidades.')),
      });
  }

  actualizarFiltro(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.filtro.set(input.value);
  }

  abrirDialogo(especialidad?: Especialidad): void {
    const dialogRef = this.dialog.open(EspecialidadDialog, {
      data: especialidad ?? null,
      width: '450px',
    });

    dialogRef.afterClosed().subscribe((guardado: boolean) => {
      if (guardado) {
        this.snackBar.open(
          especialidad ? 'Especialidad modificada con éxito.' : 'Especialidad creada con éxito.',
          'Cerrar',
          { duration: 4000 },
        );
        this.cargar();
      }
    });
  }

  eliminar(especialidad: Especialidad): void {
    const ref = this.dialog.open(ConfirmDialog, {
      data: {
        titulo: 'Eliminar especialidad',
        mensaje: `¿Está seguro de eliminar la especialidad «${especialidad.descripcion}»?`,
        confirmar: 'Eliminar',
        cancelar: 'Cancelar',
      },
    });

    ref.afterClosed().subscribe((confirmado: boolean) => {
      if (!confirmado) return;

      this.especialidadService.eliminar(especialidad.id).subscribe({
        next: () => {
          this.snackBar.open('Especialidad eliminada con éxito.', 'Cerrar', { duration: 4000 });
          this.cargar();
        },
        error: (err) => {
          this.snackBar.open(
            mensajeDeError(err, 'No se pudo eliminar la especialidad.'),
            'Cerrar',
            { duration: 5000 },
          );
        },
      });
    });
  }
}
