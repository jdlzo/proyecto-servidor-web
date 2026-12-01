# Changelog

Todas las modificaciones relevantes del proyecto se documentan en este archivo.

## [Etapa 3] - 2026-12-01

### Añadido

- **Roles y autorización**
  - Enum `Role` (`ADMIN`, `DOCENTE`, `ESTUDIANTE`), decorador `@Roles()` y `RolesGuard`.
  - El JWT ahora incluye `rol` y `rolid`; el login resuelve la relación `usuario.rol`.
  - El registro público asigna el rol `ESTUDIANTE` por defecto.
  - Guard de autorización aplicado a todos los endpoints sensibles de `usuario`, `rol`,
    `horario`, `asistencia` y `justificante`.
  - Reglas de propiedad: edición del propio perfil, restricciones de campos para no-admin y
    control de acceso sobre justificantes propios.
  - Decorador `@CurrentUser()` para acceder al usuario autenticado.

- **Manejo transversal de errores**
  - Filtro global `AllExceptionsFilter` con formato de error estandarizado.
  - Registro de errores no controlados con stack completo antes de responder `500`.
  - `ValidationPipe` y el filtro registrados como providers globales (`APP_PIPE`, `APP_FILTER`)
    para que también apliquen en pruebas E2E.

- **Swagger / OpenAPI**
  - Documentación en `/docs` con título, versión, autenticación Bearer, tags, ejemplos y
    respuestas esperadas.
  - Decoradores de Swagger en DTOs y controladores.

- **Pruebas**
  - Pruebas unitarias con repositorios mockeados para `auth`, `usuario`, `justificante`,
    `asistencia`, `rol`, `horario` y `RolesGuard`.
  - Pruebas E2E HTTP contra base de datos PostgreSQL dedicada (`servernest_test`):
    validación inválida, login, ruta protegida sin token, autorización por rol y CRUD de
    justificantes con verificación de propiedad.
  - Script de lint funcional (`scripts/lint.mjs`) que enumera los archivos explícitamente.

- **CRUD completos**
  - Se completó el controlador de `horario` (antes vacío).
  - Se agregaron operaciones de escritura a `asistencia` (crear, actualizar, eliminar).

### Corregido

- **Justificante:** la entidad, el DTO y `database/init.sql` estaban desalineados
  (`usuarioid` vs `usuario_id`, `archivo_adjunto` vs `motivo`). Se unificó el modelo a
  `usuarioid`, `motivo`, `fecha`, `evidencia`, `estado`, `enviado_en`.
- **Dependencias:** se declaró `@nestjs/mapped-types` (usado por los DTOs) y se agregó
  `@nestjs/swagger`.
- **Login:** responde `200 OK` (antes `201` por ser `POST`).
- `database/init.sql` ahora siembra los roles base de forma idempotente.

### Notas

- El proyecto usa **Vitest** como runner de pruebas (API compatible con Jest). Se mantiene
  por decisión del equipo; `describe`/`it`/`expect`/`vi` cubren los requisitos de pruebas.
