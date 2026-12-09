import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { ROL_LABEL, Rol } from '../../../core/models/rol.model';
import { Sede } from '../../../core/models/sede.model';
import { Usuario, UsuarioFiltros } from '../../../core/models/usuario.model';
import { SedeService } from '../../../core/services/sede.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { mensajeDeError } from '../../../core/utils/http-error';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';
import { UsuarioDialog } from './usuario-dialog';

@Component({
  selector: 'app-usuarios',
  imports: [
    ReactiveFormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatChipsModule,
    EstadoLista,
  ],
  templateUrl: './usuarios.html',
  styleUrl: './usuarios.scss',
})
export class Usuarios implements OnInit {
  private readonly usuarioService = inject(UsuarioService);
  private readonly sedeService = inject(SedeService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly ROL_LABEL = ROL_LABEL;

  // Estado de lista y paginación
  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);
  protected readonly cargando = signal(true);
  readonly isLoading = this.cargando;
  protected readonly error = signal<string | null>(null);

  // Catálogos auxiliares
  protected readonly sedes = signal<Sede[]>([]);

  // Filtros reactivos con debounce
  protected readonly filtroNombre = new FormControl('');
  protected readonly filtroApellido = new FormControl('');
  protected readonly filtroRol = signal<Rol | ''>('');
  protected readonly filtroSede = signal<number | ''>('');

  protected readonly rolesDisponibles: { valor: Rol | ''; label: string }[] = [
    { valor: '', label: 'Todos los tipos' },
    { valor: 'admin', label: 'Administrador' },
    { valor: 'medico', label: 'Médico' },
    { valor: 'operador', label: 'Operador' },
    { valor: 'paciente', label: 'Paciente' },
  ];

  protected readonly columnas: string[] = [
    'nombreCompleto',
    'dni',
    'email',
    'telefono',
    'rol',
    'sede',
    'detalles',
    'acciones',
  ];

  ngOnInit(): void {
    this.cargarSedes();
    this.configurarDebounceFiltros();
    this.cargar();
  }

  private configurarDebounceFiltros(): void {
    this.filtroNombre.valueChanges
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.pageIndex.set(0);
        this.cargar();
      });

    this.filtroApellido.valueChanges
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.pageIndex.set(0);
        this.cargar();
      });
  }

  private cargarSedes(): void {
    this.sedeService.listar().subscribe({
      next: (sedes) => this.sedes.set(sedes),
    });
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    const filtros: UsuarioFiltros = {
      page: this.pageIndex() + 1,
      limit: this.pageSize(),
      nombre: this.filtroNombre.value?.trim() || undefined,
      apellido: this.filtroApellido.value?.trim() || undefined,
      rol: this.filtroRol() || undefined,
      id_sede: this.filtroSede() || undefined,
    };

    this.usuarioService
      .listar(filtros)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (resp) => {
          this.usuarios.set(resp.items);
          this.total.set(resp.total);
        },
        error: (err) =>
          this.error.set(mensajeDeError(err, 'No se pudieron cargar los usuarios.')),
      });
  }

  cambioRol(rol: Rol | ''): void {
    this.filtroRol.set(rol);
    this.pageIndex.set(0);
    this.cargar();
  }

  cambioSede(sedeId: number | ''): void {
    this.filtroSede.set(sedeId);
    this.pageIndex.set(0);
    this.cargar();
  }

  limpiarFiltros(): void {
    this.filtroNombre.setValue('', { emitEvent: false });
    this.filtroApellido.setValue('', { emitEvent: false });
    this.filtroRol.set('');
    this.filtroSede.set('');
    this.pageIndex.set(0);
    this.cargar();
  }

  cambioPagina(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.cargar();
  }

  abrirDialogo(usuario?: Usuario): void {
    const dialogRef = this.dialog.open(UsuarioDialog, {
      data: usuario ?? null,
      width: '560px',
      disableClose: true,
    });

    dialogRef.afterClosed().subscribe((guardado: boolean) => {
      if (guardado) {
        this.snackBar.open(
          usuario ? 'Usuario actualizado con éxito.' : 'Usuario creado con éxito.',
          'Cerrar',
          { duration: 4000 },
        );
        this.cargar();
      }
    });
  }

  obtenerRolLabel(rol: string): string {
    return (ROL_LABEL as Record<string, string>)[rol] ?? rol;
  }

  obtenerDetallesRol(u: Usuario): string {
    if (u.rol === 'medico') {
      if (!u.especialidades || u.especialidades.length === 0) return 'Sin especialidades';
      return u.especialidades.map((e) => e.descripcion).join(', ');
    }
    if (u.rol === 'paciente') {
      return u.cobertura_nombre || 'Sin cobertura';
    }
    return '-';
  }
}
