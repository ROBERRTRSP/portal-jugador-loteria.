# Estructura del proyecto backend — Banca de lotería

Arquitectura oficial Fase 3. Código modular, limpio y escalable.

---

## 1. Estructura de carpetas real

```
backend/
├── prisma/
│   └── schema.prisma          # Modelos: Banca, Admin, Cajero, Jugador, Loteria, Sorteo,
│                              # Ticket, TicketJugada, Movimiento, Recarga, ComisionCajero,
│                              # LiquidacionSemanal, Conciliacion, RestriccionExposicion,
│                              # TipoApuestaConfig, ConfigPago, AuditLog
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   │
│   ├── config/
│   │   └── app.config.ts      # PORT, JWT, CORS, DATABASE_URL
│   │
│   ├── database/
│   │   ├── prisma.module.ts   # @Global()
│   │   └── prisma.service.ts
│   │
│   ├── common/
│   │   ├── constants/
│   │   │   ├── permissions.ts # PERMISSIONS (usuarios.crear, etc.)
│   │   │   └── public-key.ts  # IS_PUBLIC_KEY
│   │   ├── decorators/
│   │   │   ├── current-user.decorator.ts
│   │   │   ├── roles.decorator.ts
│   │   │   ├── permissions.decorator.ts
│   │   │   └── public.decorator.ts
│   │   ├── enums/
│   │   │   ├── user-type.enum.ts   # admin | cajero | jugador
│   │   │   ├── admin-rol.enum.ts  # super_admin | admin | supervisor | auditor
│   │   │   └── index.ts
│   │   └── guards/
│   │       ├── jwt-auth.guard.ts
│   │       ├── roles.guard.ts
│   │       └── permissions.guard.ts
│   │
│   └── modules/
│       ├── auth/
│       │   ├── auth.module.ts
│       │   ├── auth.controller.ts
│       │   ├── auth.service.ts
│       │   ├── dto/
│       │   │   └── login.dto.ts
│       │   └── strategies/
│       │       └── jwt.strategy.ts
│       │
│       ├── users/                  # Usuarios administradores (Admin)
│       │   ├── users.module.ts
│       │   ├── users.controller.ts
│       │   ├── users.service.ts
│       │   └── dto/
│       │       ├── create-user.dto.ts
│       │       └── update-user.dto.ts
│       │
│       ├── roles/                  # Roles y permisos (lectura)
│       │   ├── roles.module.ts
│       │   ├── roles.controller.ts
│       │   └── roles.service.ts
│       │
│       ├── cashiers/
│       │   ├── cashiers.module.ts
│       │   ├── cashiers.controller.ts
│       │   ├── cashiers.service.ts
│       │   └── dto/
│       │       ├── create-cashier.dto.ts
│       │       └── update-cashier.dto.ts
│       │
│       ├── players/
│       │   ├── players.module.ts
│       │   ├── players.controller.ts
│       │   ├── players.service.ts
│       │   └── dto/
│       │       ├── create-player.dto.ts
│       │       └── update-player.dto.ts
│       │
│       ├── lotteries/
│       │   ├── lotteries.module.ts
│       │   ├── lotteries.controller.ts
│       │   └── lotteries.service.ts
│       │
│       ├── bet-types/               # TipoApuestaConfig
│       │   ├── bet-types.module.ts
│       │   ├── bet-types.controller.ts
│       │   ├── bet-types.service.ts
│       │   └── dto/
│       │       ├── create-bet-type.dto.ts
│       │       └── update-bet-type.dto.ts
│       │
│       ├── payout-configs/         # ConfigPago (multiplicadores)
│       │   ├── payout-configs.module.ts
│       │   ├── payout-configs.controller.ts
│       │   ├── payout-configs.service.ts
│       │   └── dto/
│       │       ├── create-payout-config.dto.ts
│       │       └── update-payout-config.dto.ts
│       │
│       ├── tickets/
│       │   ├── tickets.module.ts
│       │   ├── tickets.controller.ts
│       │   ├── tickets.service.ts
│       │   └── dto/
│       │       ├── create-ticket.dto.ts
│       │       └── create-ticket-jugada.dto.ts
│       │
│       ├── financial-movements/
│       │   ├── financial-movements.module.ts
│       │   ├── financial-movements.controller.ts
│       │   └── financial-movements.service.ts
│       │
│       ├── exposure/
│       │   ├── exposure.module.ts
│       │   ├── exposure.controller.ts
│       │   └── exposure.service.ts
│       │
│       └── audit/
│           ├── audit.module.ts
│           ├── audit.controller.ts
│           └── audit.service.ts
│
├── .env.example
├── package.json
├── tsconfig.json
├── nest-cli.json
└── README.md
```

---

## 2. App module

En `src/app.module.ts`:

- **ConfigModule** global con `app.config.ts`.
- **PrismaModule** global.
- **APP_GUARD**: `JwtAuthGuard` (todas las rutas protegidas por defecto; usar `@Public()` en login).
- Módulos: Auth, Users, Roles, Cashiers, Players, Lotteries, BetTypes, PayoutConfigs, Tickets, FinancialMovements, Exposure, Audit.

---

## 3. Configuración base

- **app.config.ts**: `port`, `env`, `corsOrigin`, `jwt.secret`, `jwt.expiresIn`, `database.url`.
- Variables de entorno: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT`, `CORS_ORIGIN`.

---

## 4. Módulos base

| Módulo           | Ruta base           | Descripción                          |
|------------------|--------------------|--------------------------------------|
| auth             | /api/auth          | Login (admin/cajero/jugador), GET /me |
| users            | /api/users         | CRUD usuarios admin                  |
| roles            | /api/roles         | GET admin roles, GET permissions     |
| cashiers         | /api/cashiers      | CRUD cajeros, PUT :id/estado         |
| players          | /api/players       | CRUD jugadores, PUT :id/ajustar-saldo |
| lotteries        | /api/lotteries     | CRUD loterías + sorteos               |
| bet-types        | /api/bet-types     | CRUD tipo apuesta (quiniela, pale…)  |
| payout-configs   | /api/payout-configs | CRUD multiplicadores, GET multiplicador |
| tickets          | /api/tickets       | List, Get, Post (crear), Post :id/cancelar |

---

## 5. DTOs iniciales

- **Auth**: `LoginDto` (usuario, password, panel).
- **Users**: `CreateUserDto`, `UpdateUserDto`.
- **Cashiers**: `CreateCashierDto`, `UpdateCashierDto`.
- **Players**: `CreatePlayerDto`, `UpdatePlayerDto`.
- **Bet-types**: `CreateBetTypeDto`, `UpdateBetTypeDto`.
- **Payout-configs**: `CreatePayoutConfigDto`, `UpdatePayoutConfigDto`.
- **Tickets**: `CreateTicketDto`, `CreateTicketJugadaDto`.

---

## 6. Controllers iniciales

Cada módulo tiene su controller con:

- `@ApiTags`, `@ApiBearerAuth`, `@UseGuards(JwtAuthGuard, RolesGuard)`.
- `@Roles(...)` y opcionalmente `@RequirePermissions(...)` en rutas de admin.
- Validación de body con DTOs y `ValidationPipe` global.

---

## 7. Services iniciales

- **AuthService**: login por panel, validatePayload, bcrypt.
- **UsersService**: create, findAll, findOne, update (admin).
- **RolesService**: getAdminRoles(), getPermissions() (constantes).
- **CashiersService**: create (bcrypt), findAll, findOne, update, setEstado.
- **PlayersService**: create, findAll, findOne, updateSaldo (con movimiento).
- **LotteriesService**: findAll, findOne, create, update.
- **BetTypesService**: findAll, findOne, findByTipo, create, update.
- **PayoutConfigsService**: findAll, findOne, getMultiplicador, create, update.
- **TicketsService**: findAll, findOne, create (transacción: ticket + débito saldo + movimiento apuesta), cancelar.

---

## 8. Guards básicos

- **JwtAuthGuard**: Passport JWT; rutas públicas con `@Public()`.
- **RolesGuard**: comprueba `@Roles(...)` (user.tipo y user.rol).
- **PermissionsGuard**: comprueba `@RequirePermissions(...)` para admin (super_admin omite).

---

## 9. Prisma schema (entidades base)

- **Seguridad**: Banca, Admin, Cajero, Jugador.
- **Operación**: Loteria, Sorteo, Ticket, TicketJugada.
- **Finanzas**: Movimiento, Recarga, ComisionCajero, LiquidacionSemanal, Conciliacion.
- **Riesgo**: RestriccionExposicion.
- **Configuración**: TipoApuestaConfig, ConfigPago.
- **Auditoría**: AuditLog.

---

## 10. Endpoints funcionales de ejemplo

### Crear cajero

```http
POST /api/auth/login
Content-Type: application/json
{ "usuario": "admin", "password": "xxx", "panel": "admin" }

POST /api/cashiers
Authorization: Bearer <token>
Content-Type: application/json
{
  "nombre": "Juan Pérez",
  "usuario": "cajero01",
  "password": "secret123",
  "porcentajeComision": 5,
  "diaCierreSemanal": 0,
  "horaCorteLiquidacion": "18:00"
}
```

*Requisito: ejecutar `npx prisma migrate dev` (o aplicar el SQL de `docs/schema_postgresql.sql`) y luego `npm run prisma:seed` para crear la Banca y el admin (usuario: `admin`, contraseña: `admin123`).*

### Crear jugador

```http
POST /api/players
Authorization: Bearer <token_admin_o_cajero>
Content-Type: application/json
{
  "nombre": "María López",
  "usuario": "maria01",
  "telefono": "8095550000",
  "password": "clave123",
  "cajeroId": "<uuid_del_cajero>"
}
```

### Crear ticket

```http
POST /api/tickets
Authorization: Bearer <token_cajero_o_jugador>
Content-Type: application/json
{
  "jugadorId": "<uuid_jugador>",
  "cajeroId": "<uuid_cajero>",
  "numero": "T-2025-001",
  "montoTotalPts": 150,
  "jugadas": [
    {
      "loteriaId": "<uuid_loteria>",
      "sorteoId": "<uuid_sorteo>",
      "tipoApuesta": "quiniela",
      "numeros": "45",
      "jugadaClave": "45",
      "montoPts": 150
    }
  ]
}
```

El servicio valida saldo, debita al jugador, crea el movimiento de tipo `apuesta` y crea el ticket con sus jugadas en una transacción.
