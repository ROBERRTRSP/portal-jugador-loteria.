# Fase 1 — Especificación de negocio: Banca de lotería dominicana online

> **Documento base oficial:** Ver **[FASE_1_DOCUMENTO_BASE_NEGOCIO.md](./FASE_1_DOCUMENTO_BASE_NEGOCIO.md)** como documento maestro del negocio (actores, flujos, fórmulas, estados, permisos e instrucción para Fase 2). Este archivo complementa con detalle técnico y referencias al código existente.

Documento complementario para la construcción de la aplicación de banca de lotería dominicana con tres paneles (Admin, Cajero, Jugador). Incluye reglas del negocio, módulos, flujos principales y fórmulas, alineados con el documento base.

---

## 1. Reglas del negocio

### 1.1 Alcance y escala objetivo

| Rol | Cantidad objetivo | Descripción |
|-----|-------------------|-------------|
| **Administrador** | 1 (o pocos) | Acceso total: configuración, reportes, auditoría, jugadores, cajeros, tickets, financiero, restricciones. |
| **Cajeros** | ~20 | Atienden jugadores, realizan ventas, recargas y reportes. Cada cajero tiene jugadores asignados. |
| **Jugadores activos** | ~500 | Apuestan, ven tickets, movimientos, recargan saldo y consultan resultados desde el portal del jugador. |

- **Distribución:** Cada jugador tiene un único `cajeroId` asignado. Promedio objetivo ~25 jugadores por cajero.
- **Moneda interna:** Se trabaja en **puntos** (pts). Convención: **1 USD = 100 pts** (ej. $10 = 1,000 pts). Todos los montos en BD y cálculos en pts; presentación al usuario puede ser en USD según configuración.

---

### 1.2 Actores y responsabilidades

| Actor | Puede | No puede |
|-------|--------|----------|
| **Jugador** | Ver su perfil, saldo, tickets, movimientos; apostar (dentro de límites); recargar saldo (vía cajero); consultar resultados. | Ver otros jugadores; crear/editar loterías o sorteos; ver reportes globales; ajustar configuración de pagos o restricciones. |
| **Cajero** | Login en panel cajero; ver sus jugadores asignados; registrar ventas (tickets) para sus jugadores; procesar recargas; ver sus reportes, comisiones y liquidaciones. | Acceder al panel admin; ver jugadores de otros cajeros; modificar loterías/sorteos; pagar sus propias comisiones; editar restricciones globales. |
| **Admin** | Todo lo del sistema: CRUD usuarios (cajeros, jugadores), loterías, sorteos; ver/crear/cancelar tickets; configurar pagos y restricciones; financiero, liquidaciones, auditoría; generar datos de ejemplo (super_admin). | — (según permisos granulares por pantalla). |

---

### 1.3 Entidades principales y reglas de integridad

- **Banca:** Una sola banca (multi-banca sería fase futura). Agrupa cajeros y configuración global (ej. comisión por defecto).
- **Jugador:** Identificado por `id`, `usuario` único. Tiene `saldo` (pts) ≥ 0. Estado `activo` o `bloqueado`; bloqueado no puede apostar ni recibir recargas. `cajeroId` obligatorio para asignación.
- **Cajero:** `usuario` único. Estado `activo` / `inactivo`. Si inactivo, no puede hacer ventas ni recargas. Rol operativo: `cajero` | `supervisor` | `admin` (para permisos dentro del panel cajero si se extiende).
- **Lotería:** Ej. Leidsa, Loteka. Tiene nombre, color, `activa`. Solo se pueden vender jugadas de loterías activas.
- **Sorteo:** Pertenece a una lotería. Define `hora` (HH:mm), `fecha` (plantilla o última edición), `cierreAntesMinutos` (cierre de venta antes del sorteo). Opcional: `diasActivo` (0–6), `horaDomingo` para variar hora el domingo. Solo se venden tickets para sorteos que estén activos y en horario disponible (antes del cierre).
- **Ticket:** Pertenece a un jugador. Contiene una o más jugadas; cada jugada: lotería, sorteo, tipo de apuesta, números, monto. Estados: `pendiente` | `ganador` | `perdedor` | `cancelado` | `expirado`. El monto total del ticket se descuenta del saldo del jugador al crear el ticket.
- **Movimiento:** Registro contable por jugador: `recarga` | `apuesta` | `premio` | `ajuste` | `reembolso`. Todo cambio de saldo debe reflejarse en movimientos (trazabilidad).
- **Comisión (cajero):** Se genera por cada recarga procesada por el cajero. Porcentaje por cajero; estado por comisión: `pendiente` | `pagada` | `cancelada`. Si se cancela la recarga, la comisión asociada debe cancelarse.
- **Liquidación semanal (cajero):** Período cerrable (ej. domingo 18:00 a domingo 18:00). Métricas: total recargado, total jugado, premios pagados, comisión generada/pagada/pendiente, ajustes; balance por entregar a la banca. Estados: borrador → pendiente → cerrada → pagada (o parcial/vencida/reabierta según reglas).

---

### 1.4 Reglas de venta y sorteos

- **Cierre de venta:** Para cada sorteo, la venta cierra `cierreAntesMinutos` antes de la hora del sorteo. En madrugada (00:00–05:59) el sorteo se considera “día siguiente”.
- **Días activos:** Si el sorteo tiene `diasActivo`, solo se permite venta en esos días de la semana (0 = domingo … 6 = sábado).
- **Tipos de apuesta:** Quiniela (1 número), Pale (2), Tripleta (3), Super pale (2). Números en formato 00–99 (2 dígitos). Validación: cantidad de números según tipo y rango 0–99.
- **Monto por jugada:** Entre `montoMinimo` y `montoMaximo` definidos por tipo de apuesta (y opcionalmente por lotería/restricciones). El ticket total debe ser ≤ saldo del jugador.
- **Un ticket:** Puede contener varias jugadas (distintas loterías/sorteos/tipos). Una sola transacción de débito por el monto total del ticket.

---

### 1.5 Restricciones y exposición

- **Límites por jugada/combinación:** Se pueden definir restricciones por tipo de jugada, jugada (ej. número "45", pale "12-34"), y opcionalmente por lotería. Límites: `limiteVenta` (pts máximos a vender en esa jugada) y `limiteExposicion` (pago potencial máximo). Si se supera, la jugada puede bloquearse (por venta o por exposición) o marcarse “cerca del límite”.
- **Bloqueo manual:** Una restricción puede marcarse como bloqueada manualmente; entonces no se permite vender esa jugada aunque no se haya alcanzado el límite numérico.
- **Exposición global:** Por jugada (tipo + combinación + lotería) se calcula: total apostado en el sistema, pago potencial (total apostado × multiplicador), exposición neta (pago potencial − total apostado). Umbrales globales definen cuándo alertar (atención/alto/crítico) o bloquear.

---

### 1.6 Premios y validación

- **Cálculo de premio:** Por jugada, premio = monto apostado × multiplicador de pago (pago por peso) según tipo y variante (quiniela 1er/2do/3er premio, pale 1ro-2do/1ro-3ro/2do-3ro, tripleta exacta/2 de 3, super pale). El multiplicador puede ser global, por lotería o por cajero (prioridad: cajero+lotería → cajero → lotería → global).
- **Validación de resultados:** Admin (o proceso automático si se cargan resultados oficiales) marca tickets como ganador/perdedor. Al marcar ganador se puede registrar el monto del premio y generar movimiento tipo `premio` que incrementa el saldo del jugador.
- **Estados de ticket:** Pendiente (aún no sorteado o no validado); ganador/perdedor (validado); cancelado (anulado, saldo reembolsado si aplica); expirado (sorteo pasado sin validar, política a definir).

---

### 1.7 Financiero y auditoría

- **Ajustes de saldo:** Solo admin (o roles con permiso). Generan movimiento tipo `ajuste` con motivo y usuario.
- **Reembolsos:** Por cancelación de ticket o política de negocio; movimiento tipo `reembolso`.
- **Auditoría:** Toda acción sensible (login, creación/edición de entidades, cancelaciones, pagos, cambios de configuración) debe registrarse con: usuario, tipo de usuario, acción, entidad, id, cambios anteriores/nuevos (si aplica), IP, user-agent, fecha y hora. Los logs son inmutables (solo escritura en backend).

---

## 2. Módulos del sistema

Se definen los módulos que el backend y el frontend deben implementar, alineados con los tres paneles.

### 2.1 Módulo de autenticación y usuarios

| Submódulo | Descripción | Panel |
|-----------|-------------|--------|
| **Auth** | Login/logout, sesión (token), recuperación de contraseña (fase futura). Roles: admin, cajero, jugador. | Los 3 |
| **Usuarios Admin** | CRUD administradores; roles (super_admin, admin, supervisor, auditor); permisos granulares por recurso. | Admin |
| **Cajeros** | CRUD cajeros; asignación de jugadores; porcentaje comisión; configuración de liquidación (día/hora cierre, tipo semanal/quincenal). | Admin |
| **Jugadores** | CRUD jugadores; asignación a cajero; estado activo/bloqueado; consulta de saldo, tickets y movimientos. | Admin, Cajero |

---

### 2.2 Módulo de catálogos (loterías y sorteos)

| Submódulo | Descripción | Panel |
|-----------|-------------|--------|
| **Loterías** | CRUD loterías (nombre, color, activa). | Admin |
| **Sorteos** | CRUD sorteos por lotería: nombre, hora, fecha plantilla, cierreAntesMinutos, diasActivo, horaDomingo, activo. | Admin |

---

### 2.3 Módulo de ventas y tickets

| Submódulo | Descripción | Panel |
|-----------|-------------|--------|
| **Tickets** | Crear ticket (jugador, jugadas, monto total); validar números y montos; descontar saldo; registrar movimiento apuesta. Listar/filtrar por jugador, cajero, fecha, estado. Cancelar ticket (y reembolso si aplica). | Admin, Cajero |
| **Validación de jugadas** | Reglas por tipo: cantidad de números, rango 00–99. Validar contra restricciones y límites de exposición antes de confirmar venta. | Backend + Cajero/Jugador |
| **Resultados** | Carga de números ganadores por sorteo (opcional); marcado automático o manual de tickets ganadores/perdedores; pago de premios (movimiento premio). | Admin |

---

### 2.4 Módulo de premios y configuración de pagos

| Submódulo | Descripción | Panel |
|-----------|-------------|--------|
| **Configuración de pagos** | CRUD de configuraciones: tipo jugada, variante, multiplicador (pago por peso), alcance (global, por lotería, por cajero), vigencia. Historial de cambios. | Admin |
| **Cálculo de premios** | Servicio que dado tipo/variante/lotería/cajero devuelve multiplicador vigente; dado una jugada y monto, devuelve premio. | Backend |

---

### 2.5 Módulo de recargas y comisiones

| Submódulo | Descripción | Panel |
|-----------|-------------|--------|
| **Recargas** | Registrar recarga: jugador, cajero, monto, método de pago (efectivo, transferencia, tarjeta, otro). Actualizar saldo jugador; crear movimiento recarga; generar comisión para el cajero (estado pendiente). | Cajero, Admin |
| **Comisiones** | Registro por recarga (cajero, monto recarga, %, monto comisión). Estados pendiente/pagada/cancelada. Listado y totales por cajero y período. Pago de comisiones (marcar como pagadas, registrar fecha/método). | Admin |

---

### 2.6 Módulo de liquidaciones

| Submódulo | Descripción | Panel |
|-----------|-------------|--------|
| **Liquidación semanal** | Por cajero: período (desde–hasta) según día/hora de cierre. Métricas: total recargado, total jugado (ventas), premios pagados, comisión generada/pagada/pendiente, ajustes; balance por entregar. Estados: borrador → pendiente → cerrada → pagada (y variantes). Pagos parciales y ajustes; congelación de período al cerrar. | Admin |
| **Cierre y conciliación** | Cierre de caja por fecha/cajero; conciliación saldo declarado vs calculado. | Admin |

---

### 2.7 Módulo financiero y reportes

| Submódulo | Descripción | Panel |
|-----------|-------------|--------|
| **Resumen financiero** | Resumen por banca/fecha: ventas, recargas, comisiones, premios, neto; balances; tickets pendientes/ganadores/perdedores. Por cajero: ventas, comisión pendiente, balance por entregar. | Admin |
| **Reportes** | Reportes por período: ventas diarias/semanales/mensuales; jugadores nuevos; tickets; movimientos. Exportación (CSV/PDF) según permiso. | Admin, Cajero |

---

### 2.8 Módulo de restricciones y exposición

| Submódulo | Descripción | Panel |
|-----------|-------------|--------|
| **Restricciones** | CRUD restricciones por tipo jugada, jugada (clave normalizada), lotería (opcional), limiteVenta, limiteExposicion, bloqueo manual, aplicación (global, por lotería, por horario, por cajero). Historial de cambios. | Admin |
| **Exposición global** | Cálculo por jugada (tipo + combinación + lotería): total apostado, pago potencial, exposición neta. Top N por tipo; alertas cuando se superan umbrales o se acerca al límite. Integración con restricciones para estado (disponible, cerca_del_limite, bloqueado). | Admin |
| **Alertas de riesgo** | Alertas por apuesta individual alta, ticket alto, pago potencial alto, exposición por número/combinación. Niveles: atención, alto, crítico. Umbrales configurables. | Admin |

---

### 2.9 Módulo de auditoría

| Submódulo | Descripción | Panel |
|-----------|-------------|--------|
| **Log de auditoría** | Registro inmutable de acciones: usuario, tipo, acción, entidad, id, cambios, IP, user-agent, fecha/hora. Filtros y búsqueda. | Admin |

---

### 2.10 Módulo del portal del jugador

| Submódulo | Descripción | Panel |
|-----------|-------------|--------|
| **Perfil y saldo** | Ver perfil, saldo actual, movimientos recientes. | Jugador |
| **Apuestas** | Crear apuesta (elegir lotería, sorteo, tipo, números, monto); ver ticket creado. | Jugador |
| **Tickets e historial** | Listar tickets propios; detalle de ticket; estados. | Jugador |
| **Resultados** | Consultar resultados de sorteos (números ganadores) y si sus tickets ganaron. | Jugador |
| **Recargas** | Solicitar recarga o registrar que pagó (flujo definido con cajero); ver historial. | Jugador |

---

## 3. Flujos principales

### 3.1 Flujo: Login (los tres paneles)

1. Usuario ingresa identificador (usuario/email) y contraseña.
2. Sistema valida credenciales (backend: hash de contraseña).
3. Si válido: se emite token de sesión (JWT o id de sesión); se devuelve rol y datos mínimos (nombre, id, permisos si admin).
4. Cliente almacena token (mejor cookie httpOnly) y redirige al dashboard del panel correspondiente.
5. Si inválido: mensaje de error sin revelar si el usuario existe o no.

---

### 3.2 Flujo: Venta de ticket (Cajero o Jugador)

1. Usuario (cajero o jugador) selecciona jugador (cajero) o se usa jugador en sesión (portal jugador).
2. Selecciona lotería y sorteo; verifica que el sorteo esté disponible (activo, día correcto, antes del cierre).
3. Añade una o más jugadas: tipo (quiniela/pale/tripleta/superpale), números según tipo, monto por jugada.
4. Sistema valida: formato números (00–99, cantidad según tipo); monto entre mínimo y máximo por tipo; que la jugada no esté restringida/bloqueada; que la exposición global (si se aplica) no supere límites; que el jugador tenga saldo suficiente para el monto total del ticket.
5. Si hay error de validación: mostrar mensaje y no crear ticket.
6. Si todo válido: calcular monto total; descontar del saldo del jugador; crear ticket con estado `pendiente`; crear movimiento tipo `apuesta` (monto negativo o valor absoluto según convención); asociar ticket al cajero si es venta por cajero.
7. Mostrar resumen del ticket (número, jugadas, monto, posible premio por jugada si se muestra).

---

### 3.3 Flujo: Recarga de saldo

1. Cajero (o admin) selecciona jugador y monto; opcionalmente método de pago (efectivo, transferencia, tarjeta, otro).
2. Sistema valida: jugador activo; monto > 0; jugador asignado al cajero si es cajero.
3. Crear movimiento tipo `recarga` (monto positivo); actualizar saldo del jugador; registrar `cajeroId` en el movimiento.
4. Calcular comisión del cajero: comisión = monto × (porcentajeComision / 100); crear registro de comisión con estado `pendiente`.
5. Opcional: actualizar campo `comisionAcumulada` del cajero (o calcular siempre desde registros).

---

### 3.4 Flujo: Pago de premio (validación de ticket ganador)

1. Admin (o proceso automático) tiene resultados del sorteo (números ganadores por variante: 1er, 2do, 3er premio, palés, tripleta, etc.).
2. Para cada ticket en estado `pendiente` del sorteo: evaluar cada jugada contra resultados; si gana, calcular premio = monto apostado × multiplicador vigente para esa variante/lotería/cajero.
3. Marcar ticket como `ganador`; registrar `posiblePremio` o monto pagado; crear movimiento tipo `premio` por ese monto y actualizar saldo del jugador.
4. Si no gana: marcar ticket como `perdedor`. Si no se validó: puede quedar `pendiente` o pasarse a `expirado` según política.

---

### 3.5 Flujo: Liquidación semanal (cajero)

1. Admin (o proceso automático) genera liquidación para un cajero y un período ya cerrado (ej. desde último cierre hasta este cierre). Período se define por día y hora de cierre del cajero (ej. domingo 18:00).
2. Calcular métricas del período (solo movimientos y tickets con fecha en el rango, solo jugadores del cajero): total recargado, total jugado (ventas), premios pagados, comisión generada (según regla elegida: ver fórmulas), comisión ya pagada en el período, ajustes; balance por entregar = recargas − premios − comisión pagada + ajustes (u otra fórmula definida).
3. Crear registro de liquidación en estado `borrador` o `pendiente`; opcionalmente congelar datos del período.
4. Admin revisa y cierra liquidación (estado `cerrada`); luego registra pagos (estado `pagada` total o `parcial`). Cada pago reduce la deuda y se registra en la liquidación.

---

### 3.6 Flujo: Restricción y bloqueo de jugada

1. Admin crea/edita restricción: tipo jugada, jugada (ej. "45", "12-34"), lotería (opcional), limiteVenta, limiteExposicion, bloqueo manual.
2. En cada venta, al validar una jugada: se obtiene la restricción aplicable (por jugada + lotería o global). Si bloqueo manual: rechazar. Si no bloqueo manual: calcular vendido actual y pago potencial actual para esa jugada; si vendido ≥ limiteVenta o pago potencial ≥ limiteExposicion, rechazar o marcar según política (cerca_del_limite vs bloqueado).
3. Exposición global: se actualiza agregando tickets; si la jugada aparece en el top y supera umbrales, se generan alertas y/o se considera en el estado de restricción.

---

## 4. Fórmulas: premios, comisiones, exposición y liquidaciones

### 4.1 Convención de moneda

- Todas las fórmulas en **puntos (pts)**. 1 USD = 100 pts.
- Redondeo: 2 decimales para montos en presentación; en BD se recomienda almacenar en centavos o decimales fijos (ej. integer centavos) para evitar errores de redondeo.

---

### 4.2 Premios (pago por peso)

**Multiplicador por tipo y variante (configuración):**

- Quiniela 1er premio: ×60 (ej. 60 pts por 1 pt apostado).
- Quiniela 2do premio: ×40.
- Quiniela 3er premio: ×25.
- Palé (1ro-2do, 1ro-3ro, 2do-3ro): ×300.
- Tripleta exacta: ×5000.
- Tripleta 2 de 3: ×500.
- Super pale: ×100.

**Fórmula por jugada:**

```
premio_jugada = monto_apostado_pts × multiplicador_vigente
```

El `multiplicador_vigente` se resuelve por prioridad:

1. Config específica cajero + lotería  
2. Config específica cajero (todas las loterías)  
3. Config específica lotería  
4. Config global  

Si no hay configuración activa, usar valor por defecto del tipo (ej. quiniela 60, pale 300, tripleta 5000, superpale 100).

**Premio total del ticket (si varias jugadas ganan):**

```
premio_ticket = Σ premio_jugada   (solo jugadas ganadoras)
```

---

### 4.3 Comisiones (cajero)

**Modelo recomendado: comisión sobre recargas**

- La comisión se genera **solo por recargas** que el cajero procesa.
- No se genera comisión por ventas (jugado); así se evita doble incentivo y se alinea con práctica común en bancas (pago por “traer dinero” al sistema).

**Fórmula por recarga:**

```
comision_recarga_pts = monto_recarga_pts × (porcentaje_comision_cajero / 100)
```

- `porcentaje_comision_cajero`: valor por cajero (ej. 5 para 5%). Rango típico 0–20%.
- Redondeo: 2 decimales.

**Comisión acumulada (consulta):**

```
comision_acumulada = Σ comision_recarga   para estado IN ('pendiente','pagada')
comision_pendiente = Σ comision_recarga   para estado = 'pendiente'
```

**Nota:** En el código actual existe también un cálculo de “comisión sobre jugado” en liquidación (`totalJugado * (pct/100)`). Para Fase 1 se **define** que la comisión oficial es sobre recargas; si se desea un modelo híbrido (parte recargas, parte jugado), debe documentarse como variante y aplicarse de forma explícita en liquidación.

---

### 4.4 Exposición (por jugada/combinación)

**Agregación por jugada (tipo + combinación + lotería):**

- **Jugada clave:** Quiniela = número 2 dígitos (ej. "45"). Pale/Tripleta/Super pale = números ordenados unidos (ej. "12-34", "01-23-45").
- **Total apostado global (pts):** Suma de montos de todas las jugadas que coincidan en tipo, jugada clave y lotería (en el período considerado).
- **Pago potencial (pts):** Total apostado global × multiplicador vigente para ese tipo (y variante por defecto).

```
pago_potencial = total_apostado_global × multiplicador_tipo
exposicion_neta = pago_potencial − total_apostado_global
```

**Umbrales de riesgo (configurables):**

- `exposicionNetaMax`: alerta/alto si exposición neta ≥ este valor.
- `pagoPotencialMax`: alerta/alto si pago potencial ≥ este valor.
- `limiteRiesgoPorcentaje`: “cerca del límite” cuando se alcanza este % del límite (ej. 80%).

**Estado de restricción (cuando existe restricción con limiteVenta y limiteExposicion):**

- Si `bloqueadoManual` → estado = bloqueado_manualmente.
- Si `vendido_actual >= limiteVenta` → bloqueado_por_venta.
- Si `pago_potencial_actual >= limiteExposicion` → bloqueado_por_exposicion.
- Si no bloqueado pero cerca (ej. ≥ 70% del límite) → cerca_del_limite.
- Si no → disponible.

---

### 4.5 Liquidaciones (cajero)

**Período:**

- Tipo semanal: período de 7 días terminando en el día y hora de cierre del cajero (ej. domingo 18:00). Desde = cierre anterior, Hasta = cierre actual (inclusive en fecha según criterio: movimientos con fecha en [desde, hasta]).
- Tipo quincenal: análogo con 15 días (o dos períodos semanales), según configuración.

**Métricas del período (solo jugadores del cajero, solo fechas en el rango):**

- **Total recargado:** Suma de movimientos tipo `recarga` con monto > 0.
- **Total jugado (ventas):** Suma de montos de movimientos tipo `apuesta` (valor absoluto) o suma de montos totales de tickets no cancelados.
- **Ventas por tipo:** Suma por tipo de apuesta (quiniela, pale, tripleta, superpale) en tickets del período.
- **Premios pagados:** Suma de movimientos tipo `premio` con monto > 0.
- **Comisión generada (sobre recargas):** Suma de `montoComision` de registros de comisión cuya recarga esté en el período y estado no cancelado.  
  *Alternativa de negocio:* Si en tu banca la comisión se calcula sobre ventas (jugado), usar: `comision_generada = total_jugado × (porcentaje_comision / 100)`. Definir una sola regla y aplicarla de forma consistente en reportes y liquidación.
- **Comisión pagada en el período:** Suma de comisiones con estado `pagada` y `fechaPago` en el período (o la parte asignada a esta liquidación si se asigna por liquidación).
- **Comisión pendiente:** Comisión generada − Comisión pagada (en el contexto de esa liquidación).
- **Ajustes:** Suma de movimientos tipo `ajuste` (positivos y negativos) en el período.
- **Balance por entregar (a la banca):** Dinero que el cajero debe entregar a la banca en ese período:

```
balance_por_entregar = total_recargado − premios_pagados − comision_pagada_liquidacion + ajustes
```

Otras variantes posibles (según negocio):

- Si la banca “retiene” la comisión del cajero y solo le paga el resto:  
  `balance_por_entregar = total_recargado − premios_pagados − comision_generada + ajustes`  
  y el cajero recibe por separado su comisión (pagada en el flujo de pago de comisiones).

La definición exacta debe fijarse según si “balance por entregar” incluye o no la comisión del cajero. En este documento se deja:

```
balance_por_entregar = total_recargado − premios_pagados − comision_pagada_liquidacion + ajustes
```

de modo que lo que el cajero entrega a la banca es el efectivo recaudado menos premios pagados y menos lo que ya se le pagó de comisión en ese período, más ajustes.

**Congelación:** Al cerrar la liquidación, los valores del período (totales) se congelan (no se recalculan) para que no cambien por correcciones posteriores fuera del período.

---

### 4.6 Resumen de fórmulas en una tabla

| Concepto | Fórmula |
|----------|---------|
| Premio jugada | `monto_apostado × multiplicador_vigente` |
| Comisión por recarga | `monto_recarga × (porcentaje_comision / 100)` |
| Total apostado (jugada) | Suma de montos de jugadas con misma clave + lotería |
| Pago potencial | `total_apostado × multiplicador_tipo` |
| Exposición neta | `pago_potencial − total_apostado` |
| Balance por entregar (liquidación) | `total_recargado − premios_pagados − comision_pagada_liquidacion + ajustes` |
| Comisión pendiente (cajero) | `Σ comision (estado = pendiente)` |

---

## 5. Criterios de aceptación para Fase 1

- [ ] Documento de reglas del negocio revisado y aprobado por negocio/producto.
- [ ] Módulos definidos y asignados a paneles (Admin, Cajero, Jugador).
- [ ] Flujos principales descritos y alineados con UX existente.
- [ ] Fórmulas de premios, comisiones, exposición y liquidaciones escritas y sin ambigüedad; decisión explícita: comisión sobre recargas (y si hay excepción para “comisión sobre jugado” en algún reporte, documentada).
- [ ] Listo para pasar a Fase 2 (diseño de base de datos y esquema SQL) usando esta especificación como referencia.

---

## 6. Referencias internas

- `ALCANCE_PROYECTO.md` — Escala y distribución.
- `ESTUDIO_SISTEMA_COMISIONES_CAJEROS.md` — Modelo de comisiones.
- `docs/CAJEROS_MODULE.md` — Reglas de cajeros y liquidación.
- `src/types/index.ts` — Tipos TypeScript actuales.
- `src/utils/liquidacionSemanalUtils.ts` — Cálculo de período y métricas.
- `src/utils/exposicionGlobalUtils.ts` — Exposición y restricciones.
- `src/utils/configPagosStorage.ts` — Multiplicadores de pago.
- `src/utils/validarJugadasEjemplo.ts` — Validación de jugadas.
- `src/utils/sorteoHorario.ts` — Cierre de venta y disponibilidad de sorteo.

---

*Documento Fase 1 — Especificación de negocio. Banca de lotería dominicana online. Listo para implementación en Fases 2–4.*
