# Auditoría profunda del Panel de Administración (segunda fase)

**Fecha:** 14 de marzo de 2025  
**Complementa:** `AUDITORIA_PANEL_ADMINISTRACION.md`  
**Alcance:** Lógica de negocio, integridad de datos, calidad de código, consistencia monetaria, flujos críticos, rendimiento y patrones de error.

---

## 1. Resumen ejecutivo

Esta auditoría profundiza en **lógica de negocio** (venta, cancelación, saldos), **integridad de datos** (doble movimiento en nueva venta, métricas incorrectas), **calidad de código** (uso de `any`, `alert`/`confirm`, `console`), **consistencia de unidades** (puntos vs USD) y **flujos críticos**. Se identifican bugs de integridad, un filtro roto en Reportes y varias mejoras de mantenibilidad y UX.

---

## 2. Lógica de negocio e integridad de datos

### 2.1 Nueva venta: doble movimiento y saldo no actualizado en `crearTicket` (ALTO)

**Ubicación:** `AdminDataContext.tsx` (`crearTicket`) y `AdminNuevaVenta.tsx` (handler de confirmación).

**Comportamiento actual:**

1. **crearTicket** (AdminDataContext):
   - Crea el ticket.
   - Añade un **movimiento** de tipo `apuesta` con `monto: -montoTotal`, `balanceAnterior: jugador.saldo`, `balanceResultante: jugador.saldo - montoTotal`.
   - **No actualiza** `jugadores` (el saldo del jugador en estado permanece igual).

2. **AdminNuevaVenta** después de `crearTicket`:
   - Llama a `ajustarSaldoJugador(jugador.id, -montoTotal, ...)`.
   - Eso **actualiza el saldo** del jugador y añade un **segundo movimiento** de tipo `ajuste` con el mismo monto negativo.

**Problemas:**

- El **saldo del jugador** solo se actualiza en `ajustarSaldoJugador`; en `crearTicket` el movimiento refleja un `balanceResultante` que no coincide con el estado del jugador hasta que se ejecuta el ajuste.
- El jugador queda con **dos movimientos** por la misma operación: uno `apuesta` y otro `ajuste`, lo que duplica el efecto en el historial y puede confundir en reportes o conciliación.

**Recomendación:** Unificar en una sola fuente de verdad:

- **Opción A:** En `crearTicket`, además de crear el movimiento de tipo `apuesta`, actualizar el saldo del jugador (`setJugadores`) y **no** llamar a `ajustarSaldoJugador` desde AdminNuevaVenta.
- **Opción B:** En `crearTicket`, no crear el movimiento de apuesta; solo crear el ticket. Dejar que AdminNuevaVenta llame únicamente a `ajustarSaldoJugador` (un solo movimiento de tipo `ajuste` o, mejor, un tipo `apuesta` si el contexto lo soporta).

---

### 2.2 Cancelación de ticket y reembolso (correcto)

**Ubicación:** `AdminTicketsMejorado.tsx` → `handleConfirmarCancelacion`.

- `cancelarTicket` solo cambia el estado del ticket a `cancelado`.
- El reembolso se hace con `ajustarSaldoJugador(jugador.id, ticketSeleccionado.montoTotal, ...)`.
- No se crea movimiento duplicado desde el contexto. **Correcto.**

---

### 2.3 Validar ganador y premio (parcial)

**Ubicación:** `AdminTicketsMejorado.tsx` → `handleConfirmarValidacion`.

- Se llama a `validarTicketGanador` y, si se indica premio en USD, se convierte a puntos (`premioEnPuntos = premio * 100`) y se llama a `ajustarSaldoJugador` con ese monto.
- El ticket no se actualiza con `posiblePremio` en el estado (solo hay un comentario: “En un sistema real, esto se haría actualizando el ticket en el contexto”). Por tanto, en la UI el ticket puede seguir sin mostrar el premio pagado. **Mejora:** actualizar el ticket en el contexto con el premio cuando se valide.

---

### 2.4 Reportes: “Jugadores Nuevos” siempre cero (BUG)

**Ubicación:** `AdminReportes.tsx` (aprox. líneas 693–698).

```ts
todosLosJugadores.filter(
  (j) => j.id.startsWith('j') && parseInt(j.id.slice(1)) > Date.now() - 7 * 24 * 60 * 60 * 1000
).length
```

- Se compara `parseInt(j.id.slice(1))` (p. ej. 1, 2, …, 100 para `j1`, `j2`, …) con `Date.now() - 7 * 24 * 60 * 60 * 1000` (marca de tiempo de hace 7 días).
- Cualquier ID numérico pequeño es menor que esa marca, por lo que el filtro **siempre devuelve 0**.
- El tipo `Jugador` **no tiene** `fechaCreacion` ni `fechaRegistro`, por lo que no se puede calcular “últimos 7 días” con los datos actuales.

**Recomendación:** Añadir `fechaCreacion?: string` (o `fechaRegistro`) a `Jugador`, rellenarla al crear jugador y en datos de ejemplo, y usar esa fecha para el filtro “Jugadores Nuevos”. Mientras tanto, quitar o sustituir la métrica para no mostrar un valor engañoso (siempre 0).

---

### 2.5 Conciliación no persistida (ya citado, refuerzo)

**Ubicación:** `AdminFinanciero.tsx` → `handleGuardarConciliacion`.

- Solo hace `alert('Conciliación guardada exitosamente')` y limpia el formulario.
- No se escribe en localStorage ni se llama a ninguna API. **La conciliación no se guarda.**

---

## 3. Unidades monetarias: puntos vs USD

**Regla en tipos:** saldo y montos en movimientos/tickets están en **puntos** (1 USD = 100 puntos).

**Hallazgos:**

- **Consistencia general:** En la mayoría de los componentes se convierte bien: entrada en USD `* 100` para puntos; salida `(valor / 100).toFixed(2)` para mostrar USD. Ej.: AdminNuevaVenta, AdminTicketsMejorado, AdminJugadoresMejorado, AdminCajerosMejorado, AdminFinanciero, LiquidacionesSemanales, PerfilJugador, PerfilCajero, ResumenFinancieroCajeros.
- **Riesgo de confusión:** En varios sitios se usa `parseFloat(monto) * 100` (usuario escribe USD) y en otros el valor ya viene en puntos. No hay un único módulo/util compartido (p. ej. `usdToPts`, `ptsToUsd`) documentado como estándar, por lo que futuros cambios pueden introducir errores.
- **AdminNuevaVenta – total:** `montoTotal = useMemo(() => parseFloat(monto) || 0 * 100, [monto])` — correcto (usuario introduce USD; montoTotal en puntos). Se usa el mismo criterio en validaciones y en la llamada a `crearTicket`/`ajustarSaldoJugador`.
- **Cerrar liquidación:** `saldoCajaDeclarado` se multiplica por 100 al guardar (`Math.round(saldoCajaDeclarado * 100)`), coherente con almacenar en puntos.
- **LiquidacionesSemanales – pago:** `Math.round(parseFloat(montoPago) * 100)` — correcto si el usuario ingresa USD.

**Recomendación:** Introducir helpers en un único módulo (p. ej. `utils/moneda.ts`): `usdToPts(usd: number): number` y `ptsToUsd(pts: number): number` (o para mostrar `ptsToUsdFormatted`), y usarlos en todo el admin para reducir errores y dejar clara la convención.

---

## 4. Calidad de código

### 4.1 Uso de `any` y casts `as any`

**Archivos y líneas (admin):**

| Archivo | Uso |
|---------|-----|
| `AdminTicketsMejorado.tsx` | `tipoApuesta: e.target.value as any` |
| `ConfiguracionPagos.tsx` | `cambiosAnteriores?: any; cambiosNuevos?: any` en tipo del log |
| `AdminReportes.tsx` | `Map<string, { jugador: any; ventas: number; tickets: number }>`, `setFiltroTipoApuesta(e.target.value as any)`, `tickets: any[]`, `(j: any)` en filter/map |
| `AdminJugadoresMejorado.tsx` | `estado: e.target.value as any` |
| `AdminNuevaVenta.tsx` | `useState<any>(null)` para `ticketCreado` |
| `PerfilJugador.tsx` | `error: any`, `estado` y `tipoAjuste` con `as any` |
| `AdminAuditoriaMejorado.tsx` | `usuarioTipo: e.target.value as any` |

**Recomendación:** Sustituir por tipos concretos: para selects, uniones de literales (p. ej. `'activo' | 'bloqueado'`); para `ticketCreado`, el tipo `Ticket | null`; para jugador en el mapa, `Jugador`; para logs de auditoría, un tipo `CambiosAudit` en lugar de `any`. Eliminar `as any` donde el tipo sea deducible o se pueda tipar el evento.

---

### 4.2 `console.error` en producción

**Archivos:** AdminLogin, AdminTicketsMejorado, AdminJugadoresMejorado, AdminNuevaVenta, PerfilJugador.

- Se usa `console.error` en bloques `catch` para depuración.
- En producción puede filtrar información interna (mensajes de error, stack).

**Recomendación:** En producción no loguear al usuario; enviar errores a un servicio (Sentry, LogRocket, etc.) o a un backend de logs. Usar una utilidad que en desarrollo escriba en consola y en producción envíe al servicio.

---

### 4.3 `alert` y `confirm` como única feedback

**Inventario (admin y páginas relacionadas):**

- **AdminTicketsMejorado:** alert/confirm para cancelar, validar, marcar perdedor, errores.
- **AdminDatosEjemplo:** alert/confirm para recarga por datos vacíos, limpiar, regenerar.
- **AdminJugadoresMejorado:** alert/confirm para ajuste, bloquear, desbloquear, errores.
- **AdminCajerosMejorado:** alert para pago de comisión y errores.
- **AdminFinanciero:** alert para conciliación (campos vacíos y “guardado”).
- **PerfilJugador:** múltiples alert/confirm para actualizar, ajuste, bloquear, desbloquear.
- **AdminAuditoriaMejorado:** alert con JSON de cambios (poco usable para el usuario).
- **AdminLoteriasMejorado:** alert para crear/actualizar lotería y sorteos.

**Problemas:** Experiencia pobre en móvil, no accesibles de forma estándar, bloquean el hilo y no permiten diseño consistente (toasts, modales in-app).

**Recomendación:** Introducir un sistema de notificaciones (toast) y modales de confirmación in-app (o componente reutilizable), y reemplazar progresivamente `alert`/`confirm` por esos componentes, manteniendo mensajes claros para éxito y error.

---

## 5. Persistencia y efectos (localStorage)

### 5.1 Claves y sincronización

- **Claves usadas (admin / compartidas):** `admin`, `admin_jugadores`, `admin_cajeros`, `admin_tickets`, `admin_movimientos`, `admin_audit_logs`, `admin_liquidaciones`, `credenciales_jugadores`, `credenciales_cajeros`, `tickets_<jugadorId>`, `movimientos_<jugadorId>`, `admin_tickets`, `tickets_sistema`, `jugadores_sistema`, `cajeros_sistema`, más las de config (configPagosStorage, restriccionesExposicionStorage), y `leerLoteriasSorteos`/`guardarLoteriasSorteos` (mockData).
- **AdminDataContext:** Un único `useEffect` de inicialización muy largo (centenares de líneas) que lee/escribe varias claves y genera datos de ejemplo. Luego hay varios `useEffect` que reescriben `admin_jugadores`, `admin_cajeros`, `admin_tickets`, `admin_movimientos`, `admin_audit_logs` ante cambios de estado.

**Riesgos:**

- **Condiciones de carrera:** Si dos pestañas o dos actualizaciones rápidas escriben la misma clave, puede haber sobrescritura o estado incoherente.
- **Tamaño:** Con muchos tickets/movimientos/jugadores, localStorage puede acercarse al límite (típicamente 5–10 MB por origen).
- **Sin versionado:** Cambios en el formato de datos (p. ej. nuevos campos en Jugador o Ticket) pueden romper la lectura al no haber migración ni versión.

**Recomendación:** Centralizar lectura/escritura en una capa (p. ej. servicios por entidad) y, si se mantiene localStorage, considerar un solo “flush” controlado o debounced para escrituras. A medio plazo, migrar a backend/API y usar el cliente solo para caché o estado de UI.

---

### 5.2 Escrituras duplicadas en `crearTicket`

- `crearTicket` escribe en: `admin_tickets`, `tickets_sistema`, `tickets_<jugadorId>`, `movimientos_<jugadorId>`, `admin_movimientos`.
- Además, los `useEffect` del contexto vuelven a escribir `admin_tickets` y `admin_movimientos` cuando cambian los estados.
- No hay inconsistencia lógica por esto, pero hay redundancia y más oportunidades de error si en el futuro se modifica solo una de las escrituras.

---

## 6. Validación y casos borde

### 6.1 Formularios

- **CrearJugador / CrearCajero:** Validación de campos obligatorios, longitud mínima de contraseña, unicidad de usuario (lectura de localStorage). Correcto para un flujo sin backend.
- **AdminNuevaVenta:** Validación de jugador activo, sorteo abierto, números 00–99, monto dentro de rango y saldo suficiente. Coherente con la regla de puntos.
- **Config. Pagos / Restricciones:** Se validan números (p. ej. `pagoPorPeso`, montos) en los handlers; no hay validación centralizada de rangos o formatos en un solo lugar.

### 6.2 Casos borde

- **Jugador sin cajero:** En CrearJugador se exige `cajeroId`; en datos de ejemplo los jugadores tienen `cajeroId`. No se revisó si en algún flujo se puede quedar un jugador sin cajero y si eso rompe listados o filtros.
- **Ticket sin jugadas:** El tipo permite `jugadas: Jugada[]`; no hay validación explícita de “al menos una jugada” en todos los puntos donde se crea o muestra un ticket. Conviene asegurarlo en `crearTicket` y en la UI.
- **Saldo negativo:** `ajustarSaldoJugador` permite cualquier monto; no hay comprobación de que `balanceResultante >= 0`. Según negocio podría ser deseable impedir saldo negativo o limitarlo.

---

## 7. UX, estados de carga y errores

- **Loading:** AdminNuevaVenta usa `isLoading` y deshabilita el botón; otros flujos (cancelar ticket, validar, ajustar saldo, bloquear) no muestran siempre un estado de carga, por lo que el usuario puede hacer doble clic o pensar que no pasó nada.
- **Errores:** Muchos errores se comunican solo con `alert`; a veces el mensaje es genérico (“Error al …”) y no se muestra el motivo concreto de forma controlada.
- **Confirmaciones destructivas:** AdminDatosEjemplo y desbloquear/bloquear usan `confirm`; no hay confirmación in-app ni advertencia fuerte para “Limpiar datos” (p. ej. escribir “BORRAR” o doble paso).

**Recomendación:** Añadir estado de carga (spinner o botón deshabilitado) en todas las acciones async; mostrar errores en línea o en toast con mensaje claro (sin detalles técnicos al usuario); y unificar confirmaciones críticas en un modal in-app con texto explícito.

---

## 8. Tamaño y complejidad de componentes

- **AdminReportes.tsx:** ~1560 líneas, muchos tipos de reporte en un solo archivo. Dificulta mantenimiento y pruebas.
- **AdminDataContext.tsx:** ~1700 líneas, con un solo `useEffect` de inicialización muy largo. Recomendable extraer la generación/carga de datos de ejemplo y la hidratación por entidad a funciones o módulos separados.
- **PerfilJugador.tsx:** ~930+ líneas; mezcla perfil, edición, ajuste, bloqueo, tickets y movimientos. Podría dividirse en subcomponentes o secciones por pestaña.
- **AdminJugadoresMejorado.tsx:** ~966 líneas; lista, filtros, modales y detalle en uno. Mismo criterio: extraer modales y bloque de detalle a componentes propios.

**Recomendación:** Dividir por responsabilidad (un reporte por archivo o por tipo), extraer hooks (p. ej. `useFiltrosTickets`, `useEstadisticasJugador`) y componentes presentacionales (tablas, cards, modales) para mejorar legibilidad y tests.

---

## 9. Dependencias

- **package.json:** React 18, react-router-dom 6, Vite 5, TypeScript 5. Sin librerías de UI, gráficos, ni manejo de estado global además de React.
- No se ha ejecutado `npm audit` en este informe; se recomienda ejecutarlo y corregir vulnerabilidades conocidas antes de producción.

---

## 10. Flujos críticos – resumen

| Flujo | Estado | Notas |
|-------|--------|--------|
| Login admin | Crítico (sin backend) | Ya cubierto en auditoría principal. |
| Nueva venta | Bug integridad | Doble movimiento; saldo no actualizado en `crearTicket`. Unificar en contexto o en pantalla. |
| Cancelar ticket | Correcto | Reembolso explícito con `ajustarSaldoJugador`. |
| Validar ganador | Parcial | Premio se acredita; ticket no se actualiza con `posiblePremio` en estado. |
| Ajuste de saldo | Correcto | Un movimiento, auditoría y actualización de saldo coherentes. |
| Bloquear/desbloquear | Correcto | Actualización de estado y auditoría. |
| Liquidaciones | Correcto | Estados, pagos y ajustes coherentes; cierre con saldo en puntos. |
| Config. Pagos / Restricciones | Correcto a nivel lógico | Persistencia y auditoría; falta protección por permiso a nivel de ruta/pantalla (auditoría principal). |
| Reportes “Jugadores Nuevos” | Bug | Filtro incorrecto; falta `fechaCreacion` en Jugador. |
| Conciliación | No persistida | Solo alert; no guarda. |

---

## 11. Plan de acción sugerido (priorizado)

1. **Integridad (alta):**
   - Corregir flujo Nueva venta: unificar actualización de saldo y movimientos (una sola fuente: o en `crearTicket` o solo en `ajustarSaldoJugador`).
   - Corregir o eliminar “Jugadores Nuevos” en Reportes; añadir `fechaCreacion` a Jugador si se mantiene la métrica.

2. **Persistencia (alta):**
   - Persistir conciliación (localStorage o API) o quitar el botón “Guardar” y dejar solo “Simular”/información.

3. **Código (media):**
   - Introducir `usdToPts`/`ptsToUsd` y usarlos en todo el admin.
   - Reducir `any` y `as any`; tipar `ticketCreado`, mapas de jugadores y logs de auditoría.
   - Extraer inicialización y generación de datos de ejemplo de AdminDataContext a módulos/funciones.

4. **UX (media):**
   - Añadir estados de carga en todas las acciones async del panel.
   - Sustituir `alert`/`confirm` por toasts y modales in-app.
   - Actualizar el ticket con el premio al validar ganador.

5. **Mantenibilidad (baja):**
   - Dividir AdminReportes y componentes muy grandes (PerfilJugador, AdminJugadoresMejorado); extraer hooks y subcomponentes.
   - Revisar `console.error` y canalizar errores a un servicio en producción.

Si se desea, se puede bajar al detalle de un flujo (por ejemplo “Nueva venta” o “Reportes”) con cambios concretos de código archivo por archivo.
