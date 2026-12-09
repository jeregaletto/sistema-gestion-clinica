import { DatePipe, TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import {
  AuditoriaFiltros,
  AuditoriaItem,
  ENTIDADES_AUDITADAS,
} from '../../../core/models/auditoria.model';
import { ROL_LABEL, Rol } from '../../../core/models/rol.model';
import { Usuario } from '../../../core/models/usuario.model';
import { AuditoriaService } from '../../../core/services/auditoria.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { aFechaIso } from '../../../core/utils/fecha-adapter';
import { formatearFechaHora } from '../../../core/utils/fecha';
import { mensajeDeError } from '../../../core/utils/http-error';
import { EstadoLista } from '../../../shared/estado-lista/estado-lista';

@Component({
  selector: 'app-auditoria',
  imports: [
    DatePipe,
    TitleCasePipe,
    UpperCasePipe,
    ReactiveFormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    MatDatepickerModule,
    MatChipsModule,
    EstadoLista,
  ],
  templateUrl: './auditoria.html',
  styleUrl: './auditoria.scss',
})
export class Auditoria implements OnInit {
  private readonly auditoriaService = inject(AuditoriaService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly ROL_LABEL = ROL_LABEL;
  protected readonly entidades = ENTIDADES_AUDITADAS;

  // Estado de la tabla
  protected readonly registros = signal<AuditoriaItem[]>([]);
  protected readonly total = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);
  protected readonly cargando = signal(true);
  readonly isLoading = this.cargando;
  protected readonly error = signal<string | null>(null);

  // Lista de usuarios para el filtro
  protected readonly usuarios = signal<Usuario[]>([]);

  // Filtros
  protected readonly filtroUsuario = signal<number | ''>('');
  protected readonly filtroEntidad = signal<string>('');

  protected readonly rangoFechas = new FormGroup({
    inicio: new FormControl<Date | null>(null),
    fin: new FormControl<Date | null>(null),
  });

  protected readonly columnas: string[] = [
    'fecha',
    'usuario',
    'accion',
    'entidad',
    'detalle',
  ];

  ngOnInit(): void {
    this.cargarUsuariosParaFiltro();
    this.configurarRangoFechas();
    this.cargar();
  }

  private cargarUsuariosParaFiltro(): void {
    this.usuarioService.listar({ limit: 100 }).subscribe({
      next: (resp) => this.usuarios.set(resp.items),
    });
  }

  private configurarRangoFechas(): void {
    this.rangoFechas.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ inicio, fin }) => {
      // Si ambos están seleccionados y son válidos
      if (inicio && fin) {
        if (inicio <= fin) {
          this.pageIndex.set(0);
          this.cargar();
        }
      } else if (!inicio && !fin) {
        // Si se limpió
        this.pageIndex.set(0);
        this.cargar();
      }
    });
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    const { inicio, fin } = this.rangoFechas.value;

    const filtros: AuditoriaFiltros = {
      page: this.pageIndex() + 1,
      limit: this.pageSize(),
      usuario: this.filtroUsuario() !== '' ? this.filtroUsuario() : undefined,
      entidad: this.filtroEntidad() || undefined,
      fecha_desde: inicio ? aFechaIso(inicio) : undefined,
      fecha_hasta: fin ? aFechaIso(fin) : undefined,
    };

    this.auditoriaService
      .listar(filtros)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (resp) => {
          this.registros.set(resp.items);
          this.total.set(resp.total);
        },
        error: (err) =>
          this.error.set(mensajeDeError(err, 'No se pudo cargar el registro de auditoría.')),
      });
  }

  cambioUsuario(id: number | ''): void {
    this.filtroUsuario.set(id);
    this.pageIndex.set(0);
    this.cargar();
  }

  cambioEntidad(entidad: string): void {
    this.filtroEntidad.set(entidad);
    this.pageIndex.set(0);
    this.cargar();
  }

  limpiarFiltros(): void {
    this.filtroUsuario.set('');
    this.filtroEntidad.set('');
    this.rangoFechas.setValue({ inicio: null, fin: null });
    this.pageIndex.set(0);
    this.cargar();
  }

  cambioPagina(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.cargar();
  }

  formatearFecha(fecha: string): string {
    return formatearFechaHora(fecha);
  }

  obtenerRolLabel(rol: Rol | string): string {
    return (ROL_LABEL as Record<string, string>)[rol] ?? rol;
  }
}
