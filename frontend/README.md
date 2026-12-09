# Clínica Virtual — Frontend (entrega final)

Frontend del sistema de gestión de la clínica, desarrollado con **Angular 21** y **Angular Material 21**.
Consume la API REST del backend (repositorio `entrega-backend`, rama `entrega-backend-4`).

Incluye todas las funcionalidades de los cuatro roles: administración (sedes, especialidades,
coberturas, usuarios, auditoría y reportes), médico (agenda, turnos programados e historias
clínicas), operador (agenda y turnos de su sede, alta de pacientes y asignación de turnos) y
paciente (solicitar turno, mis turnos y mis datos), más las notificaciones para todos los roles.

---

## 1. Versiones utilizadas

| Herramienta      | Versión |
| ---------------- | ------- |
| Node.js          | 20.19.4 (compatible con `^20.19.0`, `^22.12.0` y `^24.0.0`) |
| npm              | 10.8.2  |
| Angular CLI      | 21.2.26 |
| Angular          | 21.2.25 |
| Angular Material | 21.2.14 |
| TypeScript       | 5.9.3   |
| RxJS             | 7.8.2   |
| **Chart.js** (gráficos) | 4.6.1 |
| MySQL (backend)  | 8.x     |

### Librería de gráficos

Se usa **[Chart.js](https://www.chartjs.org/) 4.6.1**, integrada con un componente propio
(`src/app/shared/grafico/grafico.ts`, selector `app-grafico`) en lugar de `ng2-charts`, para que sea
compatible con Angular 21 sin zone.js. Se usa en **Reportes** (barras por especialidad y torta por sede).

---

## 2. Levantar el sistema desde cero

Se necesitan Node.js, npm y un servidor MySQL 8 en ejecución.

### 2.1 Base de datos

Desde la carpeta del backend, ejecutar el script que crea la base `clinica` con el esquema y los
datos de prueba (borra la base si ya existía):

```bash
mysql -u root -p < sql/clinica.sql
```

Las fechas de agendas y turnos del script son relativas al día en que se ejecuta (`CURDATE()`),
así siempre hay agenda para hoy y los próximos días. Si se quieren datos "frescos" otro día,
basta con volver a ejecutarlo.

### 2.2 Backend

```bash
cd entrega-backend
git checkout entrega-backend-4
npm install
cp .env.example .env    # y completar los valores
npm run dev             # o: npm start
```

Variables de entorno (`.env` del backend):

| Variable         | Ejemplo        | Descripción |
| ---------------- | -------------- | ----------- |
| `PORT`           | `3000`         | Puerto de la API (el front espera `3000`) |
| `DB_HOST`        | `localhost`    | Host de MySQL |
| `DB_PORT`        | `3306`         | Puerto de MySQL |
| `DB_USER`        | `root`         | Usuario de MySQL |
| `DB_PASSWORD`    | `contraseña`   | Contraseña de MySQL |
| `DB_NAME`        | `clinica`      | Nombre de la base (la crea `sql/clinica.sql`) |
| `JWT_SECRET`     | `codigo_jwt`   | Clave para firmar los tokens |
| `JWT_EXPIRES_IN` | `24h`          | Vigencia del token |

La API queda en <http://localhost:3000> (documentación Swagger en <http://localhost:3000/api-docs>).
El backend ya tiene CORS habilitado para `http://localhost:4200`.

### 2.3 Frontend

```bash
cd entrega-frontend-1
npm install
ng serve        # o: npm start
```

Abrir <http://localhost:4200>. Para compilar para producción: `ng build` (salida en `dist/clinica-front`).

La URL de la API se define en un único lugar: [`src/environments/environment.ts`](src/environments/environment.ts)
(`apiUrl: 'http://localhost:3000'`). El front no necesita otras variables de entorno.

---

## 3. Usuarios de prueba

Contraseña de todos: **`Password123!`** (se ingresa con DNI y contraseña).

| Rol           | Nombre          | DNI        | Para probar |
| ------------- | --------------- | ---------- | ----------- |
| Administrador | Marcos Gomez    | `18222333` | Catálogos, usuarios, auditoría y reportes |
| Médico        | Martin Palermo  | `23456789` | Traumatología y Pediatría; atiende en **Sede Centro y Sede Norte** |
| Médico        | Ana Lopez       | `20111222` | Traumatología, Sede Centro |
| Médico        | Lucia Herrera   | `27890123` | Cardiología y Clínica Médica, Sede Norte |
| Operador      | Juan Perez      | `15200548` | Operador de **Sede Centro** |
| Operador      | Laura Diaz      | `30111444` | Operador de **Sede Norte** |
| Paciente      | Franco Friggeri | `36000960` | Turnos confirmados, uno atendido con historial |
| Paciente      | Carlos Gómez    | `40123456` | Turnos en los tres estados |

La base de prueba incluye turnos **confirmados, cancelados y atendidos**, historiales clínicos y
notificaciones sin leer.

---

## 4. Funcionalidades por rol

Cada pantalla solo es accesible para su rol, tanto desde el menú como escribiendo la URL
(`authGuard` + `rolGuard`); sin sesión se redirige al login.

### Administrador (`/admin`)

- **Sedes, especialidades y coberturas**: tabla con filtro de texto, alta y modificación en diálogo
  con validaciones, baja con confirmación. Si el backend rechaza la baja por dependencias se muestra
  su mensaje y la tabla no cambia.
- **Usuarios**: listado paginado con filtros por nombre, apellido, tipo y sede. Alta de operadores,
  médicos (con sede y especialidades) y administradores (sin sede); edición de cualquier usuario.
- **Auditoría**: registros de altas, bajas y modificaciones, paginados y del más reciente al más
  antiguo, con filtros por usuario, entidad y rango de fechas.
- **Reportes**: turnos por especialidad (barras), turnos por sede (torta), ranking de médicos y tasa de
  cancelación; un filtro de fechas actualiza todos los indicadores.

### Médico (`/medico`)

- **Mi agenda**: agenda del día (selector de fecha). Alta, modificación y baja de rangos horarios con
  especialidad propia y sede a elección (preseleccionada la del médico); valida que la salida sea
  posterior a la entrada. No permite eliminar rangos con turnos ni cambiar fecha/sede/especialidad
  de un rango con turnos confirmados; el backend además rechaza dejar turnos fuera del horario.
- **Turnos del día**: turnos de todas sus sedes con selector de fecha y filtro de sede; hora,
  paciente, edad y sede. Al hacer click se despliega la nota. Acciones *Atender* (carga diagnóstico,
  tratamiento y observaciones) y *Cancelar* con confirmación.
- **Historias clínicas**: búsqueda de paciente por DNI o apellido y su historial, **solo con los
  registros de los turnos que atendió el médico logueado**.

### Operador (`/operador`)

- **Agenda y turnos**: filtro de fecha (hoy) y sede (la suya); tabla de médicos con agenda con
  especialidad y horario. *Nueva agenda* permite elegir cualquier médico (aunque no tenga agenda) y
  cargarle un rango en su sede. Por fila: ✏️ editar la agenda del médico (agregar, modificar,
  eliminar rangos) y 👁 ver sus turnos confirmados del día, con opción de cancelarlos.
  En otras sedes la tabla es de solo lectura.
- **Asignar turno**: busca al paciente y usa el mismo flujo paso a paso que "Solicitar turno" del
  paciente (componente compartido `app-solicitar-turno`) con la sede fija en la del operador.
- **Alta de paciente**: el mismo formulario y validaciones que el registro público (se reutiliza el
  componente `Registro`).

### Paciente (`/paciente`)

- **Solicitar turno**: paso a paso especialidad → sede → médico → fecha → horario → nota y
  confirmación. Cada paso filtra el siguiente: solo médicos de esa especialidad y sede, solo fechas con
  agenda y horarios libres, y solo los horarios libres del día (turnos de 30 minutos). Antes de
  confirmar se muestra un resumen con la cobertura registrada del paciente. Si el backend rechaza el
  turno (por ejemplo, porque se ocupó), se muestra el motivo y se vuelve a la elección de horario.
- **Mis turnos**: del más próximo al menos próximo, con estado diferenciado por color y detalle
  desplegable (fecha completa, especialista, especialidad y sede). Los confirmados se pueden cancelar;
  los atendidos muestran diagnóstico, tratamiento y observaciones.
- **Mis datos**: todos los datos del paciente; solo se editan email, teléfono, cobertura y
  contraseña (con repetición y validación de coincidencia).

### Notificaciones (todos los roles)

La campana del header muestra la cantidad de no leídas (sin contador si no hay). Al hacer click se
despliega la lista, de la más reciente a la más antigua, con las no leídas resaltadas, y cada una se
puede marcar como leída. El contador se actualiza al confirmar, cancelar o atender un turno sin
recargar la página, y al navegar entre pantallas (para ver las generadas por otros usuarios).

### Experiencia de uso y errores

- Indicador de carga mientras se espera al backend y mensaje cuando un listado no tiene resultados
  (`app-estado-lista`).
- Fechas en formato local `dd/mm/aaaa` (locale `es-AR`).
- Los errores del backend en altas, bajas y modificaciones se muestran con su mensaje; si el backend
  no responde se informa "No se pudo conectar con el servidor" con opción de reintentar.
- Si el token vence, se cierra la sesión y se lleva al login (`authInterceptor`).

---

## 5. Cambios en el backend para el frontend

Rama `entrega-backend-4`. Todos respetan la respuesta uniforme `{ code, status, data }`, están
protegidos por rol y documentados en `postman_collection.json` (carpeta *Cambios para el Frontend*).

| Endpoint / cambio | Roles | Descripción |
| ----------------- | ----- | ----------- |
| `GET /medicos?especialidad=&sede=` | cualquiera con sesión | Médicos con sus especialidades (sin datos personales) |
| `GET /sedes`, `GET /especialidades` | cualquiera con sesión | Lectura abierta; alta/baja/modificación siguen siendo de admin |
| `GET /usuarios`, `POST /usuarios`, `PUT /usuarios/:id` | admin | Gestión de usuarios paginada, con auditoría |
| `GET /disponibilidad/fechas?id_medico=&id_especialidad=&id_sede=` | paciente, operador, admin | **Nuevo.** Fechas (desde hoy) con agenda y horarios libres |
| `GET /disponibilidad/horarios?id_medico=&id_especialidad=&id_sede=&fecha=` | paciente, operador, admin | **Nuevo.** Horarios libres del día (agenda menos turnos confirmados), sin datos de otros pacientes |
| `GET /pacientes?q=` | operador, médico, admin | **Nuevo.** Búsqueda de pacientes por DNI o apellido |
| `PUT /auth/perfil` | paciente | **Nuevo.** El paciente modifica solo email, contraseña (hasheada), teléfono y cobertura; queda en auditoría |
| `POST /turnos` | paciente, operador, admin | Turnos de **30 minutos**: la hora debe ser un inicio de turno de la franja y futura (misma regla que la disponibilidad). El operador solo asigna turnos en su sede (403) |
| `POST/PUT/DELETE /agenda` | admin, operador, médico | El operador solo gestiona la agenda de su sede (403). No se elimina un rango con turnos confirmados ni se lo modifica dejando turnos fuera del horario (400) |
| `GET /agenda` | admin, operador, médico | Devuelve nombre del médico, especialidad, sede y cantidad de turnos |
| `POST /historial-clinico` | médico | Se guarda la fecha del registro (`fecha` es `NOT NULL`) |
| `sql/clinica.sql` | — | **Nuevo.** Crea la base completa desde cero con datos de prueba |

---

## 6. Estructura del proyecto

```
src/
├── environments/environment.ts      # URL base de la API (único lugar)
└── app/
    ├── core/
    │   ├── config/menu.config.ts    # Opciones del menú por rol (también generan las rutas)
    │   ├── guards/                  # authGuard, rolGuard, guestGuard
    │   ├── interceptors/            # Token JWT y sesión vencida
    │   ├── models/                  # Interfaces de la API
    │   ├── services/                # Un servicio por recurso + NotificacionService (estado del contador)
    │   └── utils/                   # Fechas, errores HTTP, títulos
    ├── layout/                      # Header (con notificaciones), menú lateral y footer
    ├── shared/
    │   ├── buscador-pacientes/      # Búsqueda por DNI o apellido (médico y operador)
    │   ├── solicitar-turno/         # Flujo paso a paso de turno (paciente y operador)
    │   ├── estado-lista/            # Carga / error / vacío
    │   ├── grafico/                 # Wrapper de Chart.js
    │   └── confirm-dialog/
    └── pages/
        ├── admin/                   # sedes, especialidades, coberturas, usuarios, auditoria, reportes
        ├── medico/                  # agenda, turnos, historias-clinicas
        ├── operador/                # agendas, asignar-turno
        ├── paciente/                # solicitar-turno, mis-turnos, mis-datos
        └── home, login, registro, perfil, acceso-denegado, no-encontrada
```
