# Sistema de Gestión Clínica

Aplicación web full-stack para administrar una clínica médica: sedes, especialidades, coberturas, agendas de médicos, turnos, historiales clínicos, notificaciones, auditoría y reportes. Está pensada para cuatro perfiles de usuario (administrador, médico, operador y paciente), cada uno con su propio portal.

Es un monorepo con dos aplicaciones que se comunican por una API REST:

| Carpeta | Qué es | Tecnologías |
|---|---|---|
| [`backend/`](backend) | API REST (puerto 3000) | Node.js, Express 4, MySQL (`mysql2`), JWT, bcrypt, Swagger UI |
| [`frontend/`](frontend) | Aplicación web (puerto 4200) | Angular 21, Angular Material 3, Signals, TypeScript estricto, RxJS, Chart.js |

```
┌──────────────────────┐   HTTP + JWT    ┌──────────────────────┐   mysql2    ┌─────────┐
│  Angular 21 (4200)   │ ──────────────▶ │  Express API (3000)  │ ──────────▶ │  MySQL  │
│  guards · interceptor│ ◀────────────── │  auth · roles · audit│             │ clinica │
└──────────────────────┘  { code, status,└──────────────────────┘             └─────────┘
                                  data }
```

## Funcionalidades

- **Administrador:** ABM de sedes, especialidades y coberturas con control de integridad referencial; gestión de usuarios paginada y con búsqueda; auditoría de altas, bajas y modificaciones con filtros; reportes con gráficos (turnos por especialidad y por sede, tasa de cancelación, ranking de médicos).
- **Médico:** agenda diaria por rangos horarios con validación; listado de turnos con detalle desplegable; atención de turnos con carga de diagnóstico, tratamiento y observaciones en el historial clínico.
- **Operador:** gestión de agendas y turnos de su sede; asignación de turnos a pacientes y alta de pacientes.
- **Paciente:** solicitud de turnos paso a paso (especialidad → sede → médico → fecha → horario) con disponibilidad calculada por el servidor; consulta y cancelación de sus turnos; acceso a su historial; edición de sus datos de contacto.
- **Todos los roles:** notificaciones con contador de no leídas e inicio de sesión con JWT.

## Capturas

| Inicio de sesión | Administrador: reportes |
| --- | --- |
| ![Login](docs/screenshots/01-login.png) | ![Reportes](docs/screenshots/02-admin-reportes.png) |
| **Administrador: usuarios** | **Médico: agenda** |
| ![Usuarios](docs/screenshots/03-admin-usuarios.png) | ![Agenda del médico](docs/screenshots/04-medico-agenda.png) |
| **Paciente: solicitud de turno en 6 pasos** | |
| ![Solicitar turno](docs/screenshots/05-paciente-solicitar-turno.png) | |

## Aspectos técnicos destacados

- **Autenticación y autorización por rol** con JWT y contraseñas hasheadas con bcrypt. El backend valida el rol en cada endpoint; el frontend suma guards de ruta y un interceptor que cierra la sesión cuando el token vence.
- **Respuesta uniforme de la API:** `{ code, status, data }` y manejo centralizado de rutas inexistentes y errores no controlados.
- **Auditoría:** un middleware registra altas, bajas y modificaciones con usuario, entidad y acción.
- **Disponibilidad de turnos** calculada en el servidor (agenda menos turnos confirmados), con turnos de 30 minutos y reglas que impiden dejar turnos fuera de horario o eliminar rangos con turnos confirmados.
- **API documentada:** especificación OpenAPI (Swagger UI en `/api-docs`) y colección de Postman.
- **Frontend moderno:** componentes standalone, detección de cambios *zoneless* con Signals, formularios reactivos tipados y diseño responsive (incluido el uso en pantalla dividida).
- **Base de datos:** esquema de 10 tablas con script de creación y datos de prueba en [`backend/sql/clinica.sql`](backend/sql/clinica.sql).

## Cómo ejecutarlo

Requisitos: Node.js 20 o superior y MySQL / MariaDB.

**1. Base de datos**

```bash
mysql -u root -p -e "CREATE DATABASE clinica CHARACTER SET utf8mb4;"
mysql -u root -p clinica < backend/sql/clinica.sql
```

**2. Backend** (http://localhost:3000)

```bash
cd backend
cp .env.example .env      # completar DB_USER, DB_PASSWORD y JWT_SECRET
npm install
npm run dev
```

La documentación interactiva queda en http://localhost:3000/api-docs.

**3. Frontend** (http://localhost:4200)

```bash
cd frontend
npm install
npm start
```

La URL de la API se define en un único lugar: [`frontend/src/environments/environment.ts`](frontend/src/environments/environment.ts).

Los usuarios de demostración (uno por perfil) están listados en [`frontend/README.md`](frontend/README.md#4-credenciales-de-prueba). Son datos ficticios para desarrollo: no deben usarse en un entorno real.

## Documentación detallada

- [`backend/README.md`](backend/README.md): especificación de la API, modelo de datos y reglas de negocio.
- [`frontend/README.md`](frontend/README.md): pantallas por rol, arquitectura y decisiones de diseño.

## Historial

Este repositorio reúne dos proyectos que se desarrollaron por separado a lo largo de varias entregas semanales (`entrega-backend` y `entrega-frontend-1`). Se conserva el historial de commits de ambos.

## Autor

**Jeremías Galetto Costa**: Full Stack Developer. [GitHub](https://github.com/jeregaletto)
