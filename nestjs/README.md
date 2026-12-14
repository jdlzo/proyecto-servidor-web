# Control de Asistencia API

API REST desarrollada con [NestJS](https://nestjs.com/) para la gestión de asistencia de una
institución: usuarios, roles, horarios, asistencias y justificantes.

- **Stack:** NestJS 12 (ESM), TypeScript, TypeORM, PostgreSQL, JWT.
- **Autenticación:** JWT Bearer.
- **Autorización:** basada en roles (`ADMIN`, `DOCENTE`, `ESTUDIANTE`) y propiedad de recursos.
- **Documentación:** Swagger/OpenAPI disponible en `/docs`.
- **Pruebas:** Vitest (unitarias y E2E). Vitest expone la misma API que Jest (`describe`,
  `it`, `expect`) y `vi` para mocks.

## Requisitos

- Node.js 22+ (probado con Node 24).
- PostgreSQL en ejecución.

## Configuración

Copia `.env.example` a `.env` y completa las variables:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=tu_contraseña
DB_NAME=servernest
AUTH_JWT_SECRET=una_clave_aleatoria_de_al_menos_32_caracteres
```

Inicializa el esquema (crea tablas y siembra los roles base `ADMIN`, `DOCENTE`,
`ESTUDIANTE`):

```bash
psql -U postgres -d servernest -f database/init.sql
```

El mismo comando también actualiza una tabla `justificante` antigua: renombra `usuario_id` y
`archivo_adjunto`, y agrega `motivo` y `fecha` conservando sus registros. Si ya tenías la base,
vuelve a ejecutar el comando apuntando al valor de `DB_NAME` en `.env` y reinicia la API.

## Compilar y ejecutar

```bash
npm install

# desarrollo (watch)
npm run start:dev

# compilar
npm run build

# producción
npm run start:prod
```

La API queda disponible en `http://localhost:3000` y Swagger en
`http://localhost:3000/docs`.

## Roles y autorización

| Recurso | Operación | Roles permitidos |
| --- | --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login` | Público |
| Usuarios | `GET /usuario` | `ADMIN`, `DOCENTE` |
| Usuarios | `GET /usuario/:id` | Autenticado |
| Usuarios | `POST /usuario` | `ADMIN` |
| Usuarios | `PATCH /usuario/:id` | `ADMIN` o el propio usuario |
| Usuarios | `DELETE /usuario/:id` | `ADMIN` |
| Roles | `GET /rol`, `GET /rol/:id` | Autenticado |
| Roles | `POST/PATCH/DELETE /rol` | `ADMIN` |
| Horarios | `GET /horario`, `GET /horario/:id` | Autenticado |
| Horarios | `POST/PATCH/DELETE /horario` | `ADMIN` |
| Asistencias | `GET /asistencia`, `GET /asistencia/:id` | `ADMIN`: solo DOCENTE; `DOCENTE`: ESTUDIANTE y lo propio; `ESTUDIANTE`: lo propio |
| Asistencias | `POST /asistencia/marcar` | `ESTUDIANTE`, `DOCENTE` (registra solo su asistencia de hoy) |
| Asistencias | `POST /asistencia` | `ADMIN` para DOCENTE; `DOCENTE` para ESTUDIANTE |
| Asistencias | `PATCH/DELETE /asistencia/:id` | Solo dentro del alcance de lectura del rol |
| Justificantes | `GET /justificante` | Autenticado (no-staff solo ve los propios) |
| Justificantes | `POST /justificante` | Autenticado (se fuerza el propietario) |
| Justificantes | `PATCH /justificante/:id` | Dueño puede editar sus datos; solo `DOCENTE` puede revisar el estado |
| Justificantes | `DELETE /justificante/:id` | Dueño o `ADMIN` |

Reglas de propiedad destacadas:

- Un usuario no `ADMIN` solo puede editar su propio perfil y no puede cambiar `rolid`,
  `estado` ni `cargo`.
- Un usuario no-staff solo puede crear/editar/eliminar sus propios justificantes.
- Al crear un justificante, el sistema fuerza `usuarioid` al usuario autenticado (salvo staff)
  y el `estado` inicial siempre es `PENDIENTE`.
- `POST /asistencia/marcar` obtiene el usuario, fecha, hora y estado desde la sesión y el servidor;
  no acepta que estudiantes o docentes marquen asistencia para otra persona. Solo permite una
  marcación diaria por usuario.

### Formato de errores

Todas las respuestas de error usan un formato consistente, producido por el filtro global
`AllExceptionsFilter`:

```json
{
  "success": false,
  "statusCode": 400,
  "error": "Bad Request",
  "message": ["La cédula debe tener exactamente 10 dígitos"],
  "path": "/auth/register",
  "timestamp": "2026-11-15T12:00:00.000Z"
}
```

Los errores no controlados se registran con su *stack* completo en el logger y se responden
como `500` genérico, sin ocultar la causa en los registros.

## Pruebas

```bash
# pruebas unitarias (servicios con repositorios mockeados, guards, reglas de negocio)
npm run test

# cobertura
npm run test:cov

# pruebas E2E (HTTP)
npm run test:e2e

# lint
npm run lint
```

### Pruebas E2E

Las pruebas E2E levantan la aplicación completa y se ejecutan contra una base de datos PostgreSQL
dedicada. Por defecto usan `servernest_test`; se puede sobreescribir con `TEST_DB_NAME`:

```bash
$env:TEST_DB_NAME="servernest_test"   # PowerShell
npm run test:e2e
```

La suite crea la base de datos de prueba si no existe, aplica `database/init.sql`, siembra
usuarios de prueba y limpia los datos transaccionales entre casos. El usuario de PostgreSQL debe
tener permiso para crear bases de datos.

Casos cubiertos: validación inválida, login válido/inválido, ruta protegida sin token,
autorización por rol (403/201) y un flujo CRUD de justificantes con verificación de propiedad.

## Estructura del proyecto

```
src/
  auth/          # registro, login, JWT, roles y guards
  usuario/       # usuarios y reglas de perfil propio
  rol/           # roles
  horario/       # horarios
  asistencia/    # registro/consulta de asistencias
  justificante/  # justificantes con reglas de propiedad
  common/        # filtros globales (formato de errores)
database/
  init.sql       # esquema + roles base
test/
  app.e2e-spec.ts
  setup-e2e.ts
```

## Changelog

Consulta [CHANGELOG.md](./CHANGELOG.md) para el detalle de cambios de la Etapa 3 y las
correcciones de continuidad.
