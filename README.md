# Sistema de Gestión Clínica — Módulo Frontend (Semanas 2 a 4)

Frontend del **Sistema de Gestión Clínica** desarrollado con **Angular 21** y **Angular Material 3**. Consume la API REST del backend disponible en `http://localhost:3000`.

Este repositorio contiene la implementación completa correspondiente a los requerimientos de las **Semanas 2 a 4**, abarcando:
* **Portal de Administración**: Gestión integral de catálogos (Sedes, Especialidades, Coberturas), administración de usuarios con perfiles dinámicos y responsividad avanzada, registro cronológico de auditoría y dashboard de reportes estadísticos con gráficos interactivos.
* **Portal del Médico**: Configuración de agenda médica diaria por rangos horarios con validación estricta, y control de turnos programados con acordeón expandible, cancelación y flujo secuencial de atención clínica con diagnóstico y tratamiento.

---

## 1. Stack Tecnológico

* **Framework**: **Angular 21** (`@angular/core` ^21.2.0)
  * Arquitectura **100% Zoneless** (`provideExperimentalZonelessChangeDetection` / reactividad pura mediante Signals).
  * Componentes **100% Standalone** sin `NgModule`.
  * Estado reactivo gestionado con **Angular Signals** (`signal`, `computed`, `input`, `output`, `effect`).
  * Estructuras de control modernas (`@if`, `@else if`, `@else`, `@for ... track`).
  * Formularios Reactivos tipados (`ReactiveFormsModule`).
* **Componentes UI y Diseño**: **Angular Material 3 / CDK** (^21.2.14) con personalización de paletas, `MatTable`, `MatPaginator`, `MatDialog`, `MatSnackBar`, chips de estado y layout adaptativo.
* **Librería de Gráficos (Requerimiento Obligatorio)**: **Chart.js 4.6.1**
  * Integración mediante un **componente wrapper nativo** (`Grafico` / `app-grafico`) desarrollado a medida para ser plenamente compatible con el ciclo de vida y la reactividad por Signals de Angular 21 Zoneless (evitando incompatibilidades de paquetes desactualizados como `ng2-charts`).
* **Lenguaje**: **TypeScript 5.9** en modo estricto (`strict: true`, target `ES2022`).
* **Cliente HTTP y Flujos Asíncronos**: `provideHttpClient` con `withInterceptors` y **RxJS 7.8** para tuberías reactivas de red (`debounceTime`, `distinctUntilChanged`, `forkJoin`, `finalize`).

---

## 2. Requisitos Previos y Entorno

1. **Node.js**: Versión `20.x` o superior recomendada (probado en entornos LTS `v20.19.4` y `v22.x`).
2. **npm**: Gestor de paquetes incluido con Node.js (versión 10+).
3. **Backend de la Clínica**: Servidor API REST en ejecución en `http://localhost:3000` con CORS habilitado para peticiones originadas en `http://localhost:4200`.

---

## 3. Instalación y Ejecución

Siga los siguientes pasos desde la raíz del proyecto (`entrega-frontend-1`):

### 3.1 Instalar dependencias
```bash
npm install
```

### 3.2 Iniciar servidor de desarrollo
```bash
npm start
# o alternativamente:
ng serve
```
La aplicación quedará disponible en el navegador en:
👉 **[http://localhost:4200](http://localhost:4200)**

### 3.3 Verificación de compilación para producción
```bash
npm run build
```
Genera los bundles optimizados en `dist/clinica-front` verificando la ausencia total de errores de tipado o compilación de plantillas.

---

## 4. Credenciales de Prueba

Para la evaluación del sistema se encuentran disponibles los siguientes usuarios precargados en la base de datos:

| Rol | DNI | Contraseña | Perfil y Alcance de Evaluación |
|---|---|---|---|
| **Administrador** | `18222333` | `Password123!` | Acceso completo a Catálogos, Gestión de Usuarios, Auditoría y Reportes |
| **Médico** | `20111222` | `Password123!` | Acceso a Mi Agenda (creación de rangos) y Turnos Programados (atención/historial) |
| **Operador** | `15200548` | `Password123!` | Gestión de turnos y pacientes asignados a su sede |
| **Paciente** | `36000960` | `Password123!` | Consulta de perfil, turnos propios e historial clínico |

---

## 5. Funcionalidades Implementadas y Reglas de Negocio

### 5.1 Rol Administrador (`/admin`)

#### 1. Catálogos del Sistema (`/admin/sedes`, `/admin/especialidades`, `/admin/coberturas`)
* **CRUD Reactivo con Signals**: Tablas de Sedes, Especialidades y Coberturas con creación y edición mediante diálogos modales (`MatDialog`).
* **Búsqueda reactiva en memoria**: Filtrado instantáneo por texto sin sobrecargar el backend.
* **Confirmación de baja**: Diálogo modal de confirmación antes de ejecutar la eliminación.
* **Integridad referencial y manejo de error 400**: Si una entidad posee dependencias activas (médicos asignados, agendas o turnos vinculados), el backend rechaza la operación con código `400`. El frontend intercepta el error mostrando el motivo exacto mediante `MatSnackBar` y **garantiza que la tabla no mute su estado local** manteniendo la coherencia de datos.

#### 2. Gestión de Usuarios (`/admin/usuarios`)
* **Paginación y búsqueda por servidor**: Tabla paginada (`MatPaginator`) con búsqueda con *debounce* de 400 ms en nombre y apellido, evitando ráfagas innecesarias al backend.
* **Filtros combinados**: Filtrado por tipo de rol (`admin`, `medico`, `operador`, `paciente`) y por sede asignada.
* **Alta dinámica según rol**:
  * Si el rol seleccionado es `medico` u `operador`, la asignación de **sede es obligatoria**.
  * Si el rol es `admin`, no requiere asignación de sede.
  * Para el rol `medico`, se habilita la selección múltiple de especialidades médicas.
* **Edición controlada**: Permite modificar datos personales, teléfono, sede y especialidades, pero el rol del usuario permanece inmutable para preservar la integridad de accesos.
* **Maquetación responsiva avanzada**: Contenedor envolvente `.tabla-responsive` con desplazamiento horizontal (`overflow-x: auto`), ancho mínimo de tabla (`min-width: 800px`), columna visible de teléfono y columna de acciones (`.mat-column-acciones`) con ancho protegido de 80 px, impidiendo recortes al trabajar en pantalla dividida o dispositivos compactos.

#### 3. Auditoría del Sistema (`/admin/auditoria`)
* **Registro cronológico**: Visualización descendente de todos los eventos del sistema (`id`, fecha/hora, usuario, entidad y acción realizada).
* **Identificación visual de acciones**: Chips con código semántico de colores para `ALTA`, `BAJA` y `MODIFICACION`.
* **Filtros combinados**: Filtrado reactivo por usuario responsable, tipo de entidad afectada y rango de fechas (desde / hasta).
* **Manejo de estados**: Integración con `app-estado-lista` para indicar estados de carga, error y listados vacíos sin resultados.

#### 4. Reportes y Estadísticas (`/admin/reportes`)
* **Carga paralela reactiva**: Uso de `forkJoin` de RxJS para consultar simultáneamente los 4 endpoints analíticos:
  1. `GET /reportes/cancelaciones`: Tasa y porcentaje de cancelación global con tarjetas de métricas destacadas.
  2. `GET /reportes/turnos-especialidad`: Distribución de turnos por especialidad.
  3. `GET /reportes/turnos-sede`: Distribución de turnos por sede física.
  4. `GET /reportes/medicos-mas-turnos`: Ranking de los 5 médicos con mayor volumen de atención con badge de posición.
* **Filtro unificado por rango de fechas**: Control reactivo con `MatDateRangePicker` para recalcular las métricas del período seleccionado.
* **Visualización con Chart.js 4.6.1**:
  * **Gráfico de Barras** interactivo para turnos por especialidad.
  * **Gráfico de Torta / Dona** para turnos distribuidos por sede con leyenda dinámica y tooltips contextuales.

---

### 5.2 Rol Médico (`/medico`)

#### 1. Mi Agenda Médica (`/medico/agenda`)
* **Planificación por fecha**: Selector de fecha para consultar o configurar la agenda diaria (inicializado por defecto en el día actual).
* **Alta y gestión de rangos horarios**:
  * Creación de franjas de atención mediante diálogo modal.
  * Validación reactiva estricta de coherencia horaria: la hora de salida debe ser estrictamente posterior a la hora de entrada (`hora_salida > hora_entrada`).
  * Preselección inteligente de la sede por defecto y especialidad del profesional médico logueado.
* **Protección de rangos con turnos**:
  * Si un rango horario ya cuenta con turnos confirmados por pacientes (`turnos_confirmados > 0`), el sistema bloquea los campos estructurales (fecha, sede y especialidad) y desactiva el botón de eliminación para evitar inconsistencias de agenda.
* **Maquetación responsiva**: Contenedor `.tabla-responsive` con `min-width: 750px` y columna de acciones protegida de 110 px para garantizar el acceso en pantallas divididas.

#### 2. Turnos Programados (`/medico/turnos`)
* **Listado cronológico**: Visualización de los turnos del día ordenados por proximidad horaria.
* **Cálculo de edad en tiempo real**: Función utilitaria que calcula dinámicamente la edad del paciente en años a partir de su fecha de nacimiento (`YYYY-MM-DD`).
* **Fila expandible / Acordeón de detalles**: Fila secundaria con `multiTemplateDataRows` que permite hacer clic en el turno para desplegar notas del paciente, cobertura médica y especialidad sin recargar la página.
* **Cancelación de turnos**: Posibilidad de cancelar turnos confirmados con diálogo de confirmación y actualización reactiva de la tabla.
* **Atención secuencial en dos pasos**:
  1. **Paso 1**: Registro del cambio de estado del turno a través de `PUT /turnos/:id/atender`.
  2. **Paso 2**: Apertura del diálogo clínico para la carga obligatoria del diagnóstico, tratamiento sugerido y observaciones del paciente, enviando un `POST /historial-clinico`.
  * Si un turno fue atendido pero no llegó a completar su historial, la tabla muestra el botón de contingencia *"Cargar historial"* para regularizar la ficha del paciente.
* **Maquetación responsiva**: Contenedor `.tabla-responsive` con `min-width: 850px` y columna de acciones protegida de 160 px para visualización cómoda de botones dobles ("Atender" y "Cancelar").

---

## 6. Arquitectura y Buenas Prácticas de Desarrollo

* **Zoneless Change Detection**: Se prescinde de `zone.js` en favor de la reactividad basada en Signals de Angular 21, optimizando los ciclos de renderizado y el consumo de memoria.
* **Intercepción y Seguridad**:
  * `authInterceptor`: Inyecta el token Bearer en cada petición HTTP, captura respuestas `401 Unauthorized` y desloguea de forma segura al usuario si el token expiró.
  * `authGuard` y `rolGuard`: Control de acceso perimetral a nivel de enrutador según la sesión y los roles autorizados.
* **Manejo Centralizado de Errores**: Utilidad `mensajeDeError` que normaliza códigos de estado (`0`, `400`, `401`, `403`, `404`, `500`) transformando las respuestas en mensajes claros y legibles para el usuario.
* **Componente Compartido de Estado**: `app-estado-lista` unifica la experiencia visual en todas las vistas ante eventos de carga (`mat-spinner`), errores de red con botón de reintento, y estados vacíos (*empty states*) con iconografía semántica.
