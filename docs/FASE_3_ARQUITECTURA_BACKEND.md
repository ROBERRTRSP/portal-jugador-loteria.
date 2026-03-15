# Fase 3 — Arquitectura backend y API

## Objetivo cumplido

Backend real con NestJS que soporta:

- Autenticación (admin, cajero, jugador) con JWT
- Permisos por rol y permisos granulares (admin)
- Creación y gestión de cajeros
- Creación y gestión de jugadores
- Registro de tickets y jugadas
- Movimientos financieros
- Exposición global (top por tipo de jugada)
- Restricciones (consulta)
- Auditoría completa (log y listado)
- Cancelación de tickets con reembolso

## Stack utilizado

- **Node.js** + **NestJS**
- **PostgreSQL** + **Prisma ORM**
- **JWT** (Passport)
- **bcrypt**
- **class-validator** + **Swagger**

## Estructura de carpetas (implementada)

```
backend/
  src/
    main.ts
    app.module.ts
    config/
      app.config.ts
    database/
      prisma.module.ts
      prisma.service.ts
    common/
      decorators/    (CurrentUser, Roles, Permissions, Public)
      guards/        (JwtAuthGuard, RolesGuard, PermissionsGuard)
      enums/         (UserType, AdminRol)
      constants/     (PERMISSIONS, IS_PUBLIC_KEY)
    modules/
      auth/          (login, JWT strategy, me)
      audit/         (log, listado logs)
      cashiers/      (CRUD, estado)
      players/       (CRUD, ajustar saldo)
      lotteries/     (CRUD + sorteos)
      tickets/       (list, get, create, cancelar)
      financial-movements/ (por jugador, por cajero)
      exposure/      (top por tipo, restricciones)
  prisma/
    schema.prisma
```

## Patrón aplicado

- **Controller** → recibe, valida (DTO), delega al service.
- **Service** → lógica de negocio, usa PrismaService y AuditService.
- **Repository** → no separado; PrismaService actúa como capa de datos en el service.
- Cálculos críticos (saldo, reembolso, comisión futura) en **service**.
- Auditoría desde **service** llamando a `AuditService.log()`.

## Seguridad

- Guard global **JwtAuthGuard**; rutas públicas con `@Public()`.
- **RolesGuard** para restringir por rol (admin, cajero, jugador, super_admin, etc.).
- **PermissionsGuard** para permisos granulares en admin (ej. `usuarios.crear`, `auditoria.ver`).
- Contraseñas hasheadas con **bcrypt** en creación de admin/cajero/jugador.
- Validación de DTO con **class-validator** y `ValidationPipe` global.

## API base

- Prefijo global: `/api`.
- Login: `POST /api/auth/login` body `{ usuario, password, panel }`.
- Documentación Swagger: `/api/docs`.
- CORS configurable por variable de entorno.

## Pendiente para ampliar Fase 3

- Comisiones: registro por recarga/jugado, pago parcial/total, vinculación a liquidación.
- Liquidación semanal: cálculo de período, métricas, cierre, pagos y ajustes.
- Conciliación diaria: CRUD y aprobación.
- Resultados: carga de números ganadores, marcado automático de tickets ganadores/perdedores, pago de premios.
- Configuración de pagos (config_pago) y límites: CRUD desde API.
- Restricciones de exposición: CRUD.
- Redis + BullMQ para jobs (generación de liquidaciones, alertas).
- Rate limiting y refuerzo de seguridad (helmet, etc.).
- Tests unitarios e integración.

## Cómo ejecutar

```bash
cd backend
npm install
cp .env.example .env
# Editar .env: DATABASE_URL y JWT_SECRET
npx prisma generate
# Si la BD ya existe con schema_postgresql.sql, usar prisma db pull o migrar
npm run start:dev
```

Ver `backend/README.md` para más detalle.
