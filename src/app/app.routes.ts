import { Route, Routes } from '@angular/router';
import { MENU_POR_ROL } from './core/config/menu.config';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { rolGuard } from './core/guards/rol.guard';
import { ROLES, Rol } from './core/models/rol.model';
import { Home } from './pages/home/home';

type CargadorComponente = NonNullable<Route['loadComponent']>;

/** Componente de cada opción del menú, por rol y ruta (ver MENU_POR_ROL). */
const COMPONENTES: Record<Rol, Record<string, CargadorComponente>> = {
  admin: {
    sedes: () => import('./pages/admin/sedes/sedes').then((m) => m.Sedes),
    especialidades: () => import('./pages/admin/especialidades/especialidades').then((m) => m.Especialidades),
    coberturas: () => import('./pages/admin/coberturas/coberturas').then((m) => m.Coberturas),
    usuarios: () => import('./pages/admin/usuarios/usuarios').then((m) => m.Usuarios),
    auditoria: () => import('./pages/admin/auditoria/auditoria').then((m) => m.Auditoria),
    reportes: () => import('./pages/admin/reportes/reportes').then((m) => m.Reportes),
  },
  medico: {
    agenda: () => import('./pages/medico/agenda/agenda').then((m) => m.Agenda),
    turnos: () => import('./pages/medico/turnos/turnos').then((m) => m.Turnos),
    'historias-clinicas': () =>
      import('./pages/medico/historias-clinicas/historias-clinicas').then((m) => m.HistoriasClinicas),
  },
  operador: {
    agendas: () => import('./pages/operador/agendas/agendas').then((m) => m.Agendas),
    'asignar-turno': () => import('./pages/operador/asignar-turno/asignar-turno').then((m) => m.AsignarTurno),
    // Mismo formulario que el registro público de pacientes
    pacientes: () => import('./pages/registro/registro').then((m) => m.Registro),
  },
  paciente: {
    'solicitar-turno': () =>
      import('./pages/paciente/solicitar-turno/solicitar-turno-paciente').then((m) => m.SolicitarTurnoPaciente),
    'mis-turnos': () => import('./pages/paciente/mis-turnos/mis-turnos').then((m) => m.MisTurnos),
    'mis-datos': () => import('./pages/paciente/mis-datos/mis-datos').then((m) => m.MisDatos),
  },
};

/** Sección de rutas de un rol (/admin/..., /medico/..., etc.), protegida por sesión y por rol. */
function seccionDeRol(rol: Rol): Route {
  const items = MENU_POR_ROL[rol];
  return {
    path: rol,
    canActivate: [authGuard, rolGuard(rol)],
    canActivateChild: [authGuard, rolGuard(rol)],
    children: [
      { path: '', pathMatch: 'full', redirectTo: items[0].path },
      ...items.map((item) => ({
        path: item.path,
        title: item.label,
        data: { titulo: item.label },
        loadComponent: COMPONENTES[rol][item.path],
      })),
    ],
  };
}

export const routes: Routes = [
  { path: '', component: Home, title: 'Inicio' },
  {
    path: 'login',
    title: 'Iniciar sesión',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: 'registro',
    title: 'Registro de paciente',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/registro/registro').then((m) => m.Registro),
  },
  {
    path: 'perfil',
    title: 'Mi perfil',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/perfil/perfil').then((m) => m.Perfil),
  },
  ...ROLES.map(seccionDeRol),
  {
    path: 'acceso-denegado',
    title: 'Acceso denegado',
    loadComponent: () => import('./pages/acceso-denegado/acceso-denegado').then((m) => m.AccesoDenegado),
  },
  {
    path: '**',
    title: 'Página no encontrada',
    loadComponent: () => import('./pages/no-encontrada/no-encontrada').then((m) => m.NoEncontrada),
  },
];
