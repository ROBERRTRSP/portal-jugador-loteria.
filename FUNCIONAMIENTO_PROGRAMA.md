# Explicación completa del funcionamiento del programa — Portal de Lotería

Este documento describe **paso a paso** y **función por función** cómo funciona el sistema de **Banca de Lotería Dominicana** (portal de jugador, cajero y administración).

---

## 1. Visión general

El proyecto tiene **dos partes**:

- **Frontend (React + Vite)**: Interfaz para **jugadores**, **cajeros** y **administradores**.
- **Backend (NestJS + Prisma + PostgreSQL)**: API REST con autenticación JWT, roles (RBAC), loterías, tipos de jugada, tickets y auditoría.

El frontend puede funcionar en **modo demo** (datos en `localStorage`) o conectado al backend real.

---

## 2. Arranque de la aplicación

### 2.1 Backend — `backend/src/main.ts`

**Qué hace:**

1. **`bootstrap()`**
   - Crea la aplicación NestJS con `AppModule`.
   - Define el prefijo global de la API: **`/api`**.
   - Configura un **ValidationPipe** global:
     - `whitelist: true`: quita propiedades no definidas en los DTOs.
     - `forbidNonWhitelisted: true`: rechaza peticiones con propiedades extra.
     - `transform: true`: convierte tipos (query/params a número, etc.).
   - Habilita **CORS** con orígenes desde `CORS_ORIGIN` (por defecto `http://localhost:5173`) y `credentials: true`.
   - Configura **Swagger** en `/api/docs` con título "Banca Lotería API" y Bearer Auth.
   - Escucha en el puerto `PORT` (por defecto 3000).

**Resumen:** Punto de entrada del servidor; configura validación, CORS y documentación Swagger.

---

### 2.2 Frontend — `src/main.tsx`

**Qué hace:**

1. Importa `App`, estilos (`index.css`) y **`./utils/generarDatosEjemplo`** (registra en `window` la función para regenerar datos de ejemplo).
2. Crea la raíz de React con `createRoot` y renderiza `<App />` dentro de `<React.StrictMode>`.

**Resumen:** Monta la app React y opcionalmente deja disponible la utilidad de datos de ejemplo.

---

## 3. Estructura de la app en el frontend — `src/App.tsx`

### 3.1 Proveedores de contexto (orden de anidación)

```
AuthProvider
  └─ DataProvider
       └─ CajeroAuthProvider
            └─ CajeroDataProvider
                 └─ AdminAuthProvider
                      └─ AdminDataProvider
                           └─ BrowserRouter
                                └─ AppRoutes
```

- **AuthProvider**: sesión del **jugador** (login/logout, jugador actual).
- **DataProvider**: tickets y movimientos del jugador (crear ticket, recargar, cancelar).
- **CajeroAuthProvider** / **CajeroDataProvider**: sesión y datos del **cajero**.
- **AdminAuthProvider** / **AdminDataProvider**: sesión y datos del **admin**.

Cada “portal” (jugador, cajero, admin) tiene su propio contexto de autenticación y datos.

### 3.2 Rutas protegidas

- **`PrivateRoute`**: usa `useAuth()`; si no hay jugador autenticado → redirige a `/login`.
- **`CajeroPrivateRoute`**: usa `useCajeroAuth()`; si no hay cajero → redirige a `/cajero/login`.
- **`AdminPrivateRoute`**: usa `useAdminAuth()`; si no está autenticado o no tiene rol `super_admin`, `admin`, `supervisor` o `auditor` → redirige a `/admin/login`.

### 3.3 Rutas definidas en `AppRoutes`

- **Jugador:** `/login`, `/dashboard`, `/apostar`, `/tickets`, `/tickets/:id`, `/movimientos`, `/perfil`, `/resultados`, `/recargar`.
- **Cajero:** `/cajero/login`, `/cajero/dashboard`, `/cajero/jugadores`, `/cajero/recargar`, `/cajero/transacciones`, `/cajero/reportes`, `/cajero/venta`.
- **Admin:** `/admin/login`, `/admin` con layout y rutas hijas: `dashboard`, `usuarios/jugadores`, `usuarios/cajeros`, `loterias`, `ventas/nueva`, `tickets`, `reportes`, `alertas-riesgo`, `auditoria`, `financiero`, `configuracion/pagos`, `restricciones-exposicion`, `datos-ejemplo`, etc.

La ruta `/` redirige a `/dashboard`.

---

## 4. Backend — Módulos y guards globales — `backend/src/app.module.ts`

**Imports principales:**

- **ConfigModule**: carga variables de entorno (global).
- **PrismaModule**: acceso a la base de datos.
- **AuthModule**, **UsersModule**, **RolesModule**, **CashiersModule**, **PlayersModule**, **LotteriesModule**, **BetTypesModule**, **PayoutConfigsModule**, **TicketsModule**, **AuditModule**.

**Provider global:**

- **`APP_GUARD`** → **`JwtAuthGuard`**: todas las rutas requieren JWT por defecto; las marcadas con `@Public()` no.

---

## 5. Autenticación en el backend

### 5.1 `AuthService` — `backend/src/modules/auth/auth.service.ts`

**`login(dto, ip?, userAgent?)`**

1. Busca usuario por `email` con `deletedAt: null` e incluye el rol.
2. Si no existe o `status !== 'active'` → lanza `UnauthorizedException('Credenciales inválidas')`.
3. Compara contraseña con `bcrypt.compare(dto.password, user.passwordHash)`.
4. Si no coincide → mismo error.
5. Construye el **JWT payload**: `{ sub: user.id, email, roleSlug, roleId }`.
6. Firma el token con `JwtService.sign()` usando `jwt.secret` y `jwt.expiresIn` del config.
7. Registra en auditoría: `action: 'login'`, `entityType: 'auth'`.
8. Devuelve `{ accessToken, user: { id, email, roleSlug } }`.

**`me(userId)`**

1. Busca usuario por `id` con `deletedAt: null` e incluye `role`, `cashier`, `player`.
2. Si no existe → `UnauthorizedException('Usuario no encontrado')`.
3. Devuelve datos del usuario y, si aplica, datos resumidos de cajero o jugador (incl. `balancePts`).

---

### 5.2 `AuthController` — `backend/src/modules/auth/auth.controller.ts`

- **`POST /api/auth/login`**: marcado con `@Public()`. Recibe `LoginDto`, opcionalmente IP y User-Agent, y llama a `authService.login()`.
- **`GET /api/auth/me`**: protegido con `JwtAuthGuard`. Usa `@CurrentUser()` para obtener el JWT payload y llama a `authService.me(user.sub)`.

---

### 5.3 `JwtStrategy` — `backend/src/modules/auth/strategies/jwt.strategy.ts`

- Extrae el JWT del header **Authorization: Bearer &lt;token&gt;**.
- Usa el mismo `secret` que en login.
- **`validate(payload)`**: busca el usuario por `payload.sub`, con `deletedAt: null` y rol; si no existe o no está activo lanza `UnauthorizedException`. Devuelve el mismo payload (enriquecido con datos actuales) para que quede en `request.user`.

---

### 5.4 `JwtAuthGuard` — `backend/src/common/guards/jwt-auth.guard.ts`

- Extiende `AuthGuard('jwt')`.
- Antes de activar el guard JWT, consulta el **Reflector** por la clave `IS_PUBLIC_KEY` en el handler y en la clase.
- Si la ruta está marcada como **pública** (`@Public()`) → `canActivate` devuelve `true` sin validar JWT.
- Si no es pública, ejecuta el guard JWT; si hay error o no hay usuario, lanza `UnauthorizedException('No autorizado')`.

---

### 5.5 `RolesGuard` — `backend/src/common/guards/roles.guard.ts`

- Lee el decorador `@Roles(...)` (clave `ROLES_KEY`) del handler/clase.
- Si no hay roles requeridos → permite el acceso.
- Obtiene `user` del request (JWT payload).
- Comprueba que `user.roleSlug` esté en la lista de roles permitidos; si no → `ForbiddenException('No tiene el rol necesario')`.

---

## 6. Autenticación en el frontend (jugador) — `src/context/AuthContext.tsx`

### 6.1 Estado y efecto inicial

- **Estado:** `jugador: Jugador | null`.
- **useEffect (al montar):** Lee `localStorage.getItem('jugador')` y, si existe, restaura el jugador en estado (sesión persistida).

### 6.2 `login(usuario, contraseña)`

1. Si usuario o contraseña están vacíos → devuelve `false`.
2. **Modo demo:** Si no hay `credenciales_jugadores` en localStorage, acepta cualquier usuario/contraseña, crea un jugador demo con saldo 10000 y lo guarda en estado y en `localStorage.setItem('jugador', ...)` → devuelve `true`.
3. **Con credenciales:** Lee `credenciales_jugadores`, busca la entrada por `usuario.trim()`. Si no existe → `false`.
4. Verifica contraseña: compara `btoa(contraseña)` con `credencialUsuario.contraseñaHash`. Si no coincide → `false`.
5. Busca el jugador en `jugadores_sistema` o `admin_jugadores` por `credencialUsuario.jugadorId`. Si no lo encuentra o no está activo → `false`.
6. Actualiza estado con el jugador y lo persiste en `localStorage` → devuelve `true`.

### 6.3 `logout()`

- Pone `jugador` en `null` y elimina la clave `jugador` del localStorage.

### 6.4 `actualizarJugador(jugadorActualizado)`

- Actualiza estado y sobrescribe `localStorage` con el jugador nuevo (p. ej. tras recarga o cambio de saldo).

---

## 7. Datos del jugador en el frontend — `src/context/DataContext.tsx`

Depende de **AuthContext** (`jugador`, `actualizarJugador`).

### 7.1 Carga inicial (useEffect al cambiar `jugador`)

- Si hay jugador:
  - Lee `tickets_${jugador.id}` y `movimientos_${jugador.id}` del localStorage.
  - Si no hay tickets guardados, inicializa con una lista de tickets de ejemplo y la guarda.
  - Si no hay movimientos, inicializa con un movimiento de “Recarga inicial” y lo guarda.

### 7.2 `crearTicket(jugadas, montoTotal)`

1. Comprueba que haya jugador.
2. Genera fecha/hora actual y obtiene datos del sorteo de la primera jugada (catálogo de loterías/sorteos).
3. Crea un objeto **Ticket** con id/número generados, jugador, jugadas, monto total, estado `pendiente`, fecha/hora del sorteo.
4. Añade el ticket al estado y lo persiste en `tickets_${jugador.id}` y, si existe, en `tickets_sistema` (para el panel cajero).
5. Llama a `agregarMovimiento` con tipo `apuesta`, monto negativo y descripción del ticket.
6. **No** descuenta el saldo aquí; eso se hace en la página (p. ej. `actualizarSaldo(-montoTotal)` después de crear el ticket).

### 7.3 `agregarMovimiento(movimiento)`

- Añade `id`, `fecha` y `hora` al movimiento, lo inserta al inicio de la lista de movimientos y guarda en `movimientos_${jugador.id}`.

### 7.4 `actualizarSaldo(monto)` y `recargarSaldo(monto)`

- **actualizarSaldo:** Suma `monto` al saldo del jugador y actualiza el jugador en el contexto (y localStorage).
- **recargarSaldo:** Registra un movimiento de tipo `recarga` con balance anterior y resultante, luego llama a `actualizarSaldo(monto)`.

### 7.5 `puedeCancelarTicket(ticket)` y `cancelarTicket(ticketId)`

- **puedeCancelarTicket:** Devuelve true solo si el ticket está `pendiente` y la hora actual es anterior al cierre del sorteo (usa utilidades de fecha/hora del sorteo).
- **cancelarTicket:** Comprueba jugador, existencia del ticket, estado pendiente y que se pueda cancelar; marca el ticket como `cancelado`, persiste tickets, registra movimiento de `reembolso` y suma el monto al saldo con `actualizarSaldo`.

---

## 8. Flujo de una apuesta en el frontend — `src/pages/NuevaApuesta.tsx`

- Usa **AuthContext** (`jugador`), **DataContext** (`crearTicket`, `actualizarSaldo`), **useBetValidation** y datos de loterías/sorteos desde `leerLoteriasSorteos()` (mockData).
- **Estado:** loterías/sorteos seleccionados, números, monto, lista de jugadas temporales, jugada en edición, errores, loading.
- **detectarTipoApuesta():** Según cuántos números de 2 cifras haya (1, 2 o 3) devuelve `quiniela`, `pale` o `tripleta`.
- **Handlers:**  
  - Selección de lotería/sorteo.  
  - Cambio de números y monto.  
  - **Agregar jugada:** valida con `validarJugada` (lotería, sorteo, tipo, números, monto, horario); si es válida, añade la jugada a la lista temporal.  
  - **Confirmar:** valida con `validarConfirmacion` (saldo suficiente, etc.); luego llama a `crearTicket(jugadas, montoTotal)` y `actualizarSaldo(-montoTotal)` y redirige a tickets o dashboard.
- Los componentes **BetHeader**, **LotteryDrawSelector**, **BetInputForm**, **TemporaryTicketList**, **BetSummary** orquestan la UI de selección y resumen.

---

## 9. Backend — Modelo de datos (Prisma) — `backend/prisma/schema.prisma`

Resumen de entidades:

- **Role, Permission, RolePermission:** RBAC.
- **User:** email, passwordHash, roleId, status; relaciones con Role, UserSession, Cashier, Player, AuditLog.
- **UserSession:** tokens/hashes de sesión (opcional para lógica extra).
- **Cashier:** userId, fullName, phone, commissionPercent, status; tiene Tickets.
- **Player:** userId, fullName, phone, balancePts, status; tiene Tickets.
- **Lottery:** name, code, isActive; tiene LotterySchedule, PayoutConfig, TicketItem.
- **LotterySchedule:** lotteryId, dayOfWeek, openTime, closeTime, drawTime, isActive.
- **BetType:** slug, name, numbersCount, minAmountPts, maxAmountPts, isActive; tiene PayoutConfig y TicketItem.
- **PayoutConfig:** betTypeId, lotteryId (opcional), variant, multiplier, isActive, validFrom, validTo.
- **Ticket:** number (único), playerId, cashierId (opcional), totalAmountPts, status (p. ej. pending); tiene TicketItem.
- **TicketItem:** ticketId, lotteryId, betTypeId, numbers, amountPts, potentialPayoutPts.
- **AuditLog:** userId, action, entityType, entityId, payload, ipAddress, userAgent.

---

## 10. Backend — Tickets — `backend/src/modules/tickets/tickets.service.ts`

### 10.1 `create(dto, createdByUserId?)`

1. Valida que el jugador exista, esté activo y (si viene `cashierId`) que el cajero exista y esté activo.
2. Para cada ítem del ticket:
   - Valida lotería y tipo de jugada (existen y están activos).
   - Valida que `amountPts` esté entre `minAmountPts` y `maxAmountPts` del tipo de jugada.
   - Normaliza los números con **normalizeBetNumbers** y comprueba que la cantidad de números coincida con `numbersCount` del tipo.
   - Obtiene la configuración de pago efectiva con **PayoutConfigsService.getEffective(betTypeId, lotteryId, 'default')** y calcula `potentialPayoutPts = amountPts * multiplier`.
3. Suma el total, genera un número de ticket único (`generateTicketNumber()`), y en una **transacción**:
   - Crea el **Ticket** (number, playerId, cashierId, totalAmountPts, status `pending`).
   - Crea todos los **TicketItem** con los números normalizados y el potencial de pago.
4. Registra en auditoría `create_ticket` con entityId del ticket.
5. Devuelve el ticket con ítems y decimales convertidos a número.

### 10.2 `findAll(query)` y `findOne(id)`

- **findAll:** Pagina con `PaginationDto`, lista tickets con player (y user), cashier e items; devuelve `{ items, total }`.
- **findOne:** Devuelve un ticket por id con player, cashier e items (incluyendo lottery y betType); lanza `NotFoundException` si no existe.

---

### 10.3 Controlador de tickets — `backend/src/modules/tickets/tickets.controller.ts`

- **POST /api/tickets:** `JwtAuthGuard` + `RolesGuard` con roles **admin, supervisor, cashier**. Cuerpo: `CreateTicketDto`; llama a `ticketsService.create(dto, user.sub)`.
- **GET /api/tickets:** mismos guards; query de paginación; devuelve lista paginada.
- **GET /api/tickets/:id:** mismo guard; devuelve un ticket por id.

---

## 11. Backend — Loterías — `backend/src/modules/lotteries/lotteries.service.ts`

- **create(dto):** Crea Lottery (name, code, isActive).
- **findAll():** Lista loterías no eliminadas con sus `schedules`.
- **findOne(id):** Una lotería por id con schedules; lanza si no existe.
- **update(id, dto)** / **remove(id):** Actualiza o soft-delete (`deletedAt`).
- **addSchedule(lotteryId, dto):** Crea LotterySchedule (dayOfWeek, openTime, closeTime, drawTime, isActive).
- **updateSchedule(scheduleId, dto)** / **removeSchedule(scheduleId):** Actualiza o borra un horario.

---

## 12. Backend — Jugadores — `backend/src/modules/players/players.service.ts`

- **create(dto, createdByUserId?):** Busca rol `player`; comprueba que no exista usuario con ese email; hashea contraseña con bcrypt; en transacción crea **User** y **Player** (balancePts 0); registra auditoría `create_player`; devuelve el player.
- **findAll(query):** Pagina jugadores con usuario; devuelve `{ items, total }` con `balancePts` como número.
- **findOne(id):** Jugador por id con user; lanza si no existe.
- **update(id, dto, updatedByUserId?):** Actualiza fullName/phone del player y registra en auditoría.

---

## 13. Backend — Configuración de pagos — `backend/src/modules/payout-configs/payout-configs.service.ts`

- **getEffective(betTypeId, lotteryId, variant, date?):** Devuelve la configuración de pago vigente para esa fecha: `betTypeId`, `variant`, `validFrom <= date`, `validTo` null o `>= date`, y `lotteryId` coincidente o null (genérica). Ordena por lotteryId y validFrom para priorizar la más específica/reciente.

El **TicketsService** usa esta configuración para calcular el **potentialPayoutPts** de cada ítem al crear un ticket.

---

## 14. Backend — Utilidad de números — `backend/src/common/utils/normalize-bet.util.ts`

- **normalizeBetNumbers(numbers: string):** Hace `trim` y reemplaza espacios múltiples por un solo espacio. Se usa al crear ítems de ticket para validar cantidad de números y guardar formato uniforme.

---

## 15. Backend — Auditoría — `backend/src/modules/audit/audit.service.ts`

- **log(input):** Recibe `AuditPayload` (userId, action, entityType, entityId, payload, ipAddress, userAgent). Serializa `payload` a JSON y crea un registro en **AuditLog**. Usado en login, creación de tickets, creación/actualización de jugadores, etc.

---

## 16. Resumen del flujo completo (jugador)

1. **Entrada:** Usuario abre la app; `main.tsx` monta `App` con todos los providers.
2. **Login (modo demo/localStorage):** En Login se llama `login(usuario, contraseña)`; AuthContext valida contra localStorage o acepta cualquiera en demo; guarda jugador en estado y localStorage.
3. **Rutas:** Si no está autenticado, PrivateRoute redirige a `/login`. Si está autenticado, puede ir a Dashboard, Apostar, Tickets, etc.
4. **Apostar:** En NuevaApuesta el usuario elige lotería, sorteo, tipo de jugada, números y monto; agrega jugadas y confirma. DataContext crea el ticket en memoria/localStorage y registra el movimiento; se actualiza el saldo del jugador.
5. **Backend (si se usa):** Login sería `POST /api/auth/login` → JWT. Crear ticket sería `POST /api/tickets` con Bearer token; TicketsService valida jugador, cajero (opcional), loterías, tipos de jugada, montos, números y payout config; crea Ticket y TicketItems en BD y registra auditoría.

---

## 17. Roles en el backend — `backend/src/common/enums/role.enum.ts`

- **ADMIN**, **SUPERVISOR**, **CASHIER**, **PLAYER.**  
Los controladores usan `@Roles(RoleSlug.ADMIN, ...)` para restringir por rol junto con **JwtAuthGuard** y **RolesGuard**.

---

Este documento describe el funcionamiento **paso a paso** y **función por función** del programa. Para ver la API en detalle se puede usar **Swagger** en `http://localhost:3000/api/docs` (con el backend en marcha).
