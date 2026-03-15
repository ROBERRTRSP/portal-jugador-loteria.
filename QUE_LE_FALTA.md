# Qué le hace falta para que el programa esté completo

Resumen de lo **ya corregido** y lo que **sigue faltando** para que la aplicación (portal jugador + panel cajero + panel admin) esté **completa** y lista para producción.

---

## ✅ Ya corregido (en la última tanda)

- **Nueva venta:** Un solo movimiento de apuesta; `crearTicket` actualiza el saldo del jugador.
- **Reportes – Jugadores nuevos:** Campo `fechaCreacion` en Jugador y filtro correcto por últimos 7 días.
- **Menú Loterías:** Permiso `loterias.ver` añadido; el ítem ya se muestra para los roles que corresponden.
- **Permisos por pantalla:** Reportes, Alertas, Config. Pagos, Restricciones, Datos de ejemplo (solo super_admin) y Financiero exigen el permiso o rol adecuado.
- **Conciliación:** Se guarda en `localStorage` (`admin_conciliaciones`).
- **Utilidad moneda:** `src/utils/moneda.ts` con `usdToPts`, `ptsToUsd`, `ptsToUsdFormatted`.
- **Login:** Credenciales de prueba solo visibles en desarrollo (`import.meta.env.DEV`).
- **Validar ganador:** El ticket se actualiza con `posiblePremio` al validar premio; existe `actualizarTicket` en el contexto.
- **Tipado:** `ticketCreado` en Nueva Venta como `Ticket | null`.

---

## 🔴 Crítico (para producción)

### 1. Backend y autenticación real
- **Hoy:** Login simulado; cualquier usuario/contraseña no vacío entra. Roles por nombre de usuario.
- **Falta:** API de login (JWT o sesión server-side), contraseñas hasheadas (bcrypt/argon2), rate limiting, y que el front solo guarde un token (mejor en cookie httpOnly) y no el objeto `admin` completo en `localStorage`.

### 2. Contraseñas
- **Hoy:** Contraseñas de jugadores y cajeros “hasheadas” con Base64 y guardadas en `localStorage` (decodificables).
- **Falta:** No almacenar contraseñas en el front. Backend que guarde solo hash (bcrypt/argon2) y que el cliente nunca reciba la contraseña en claro.

### 3. Sesión
- **Hoy:** Objeto `admin` en `localStorage`; no expira; vulnerable a XSS y robo de sesión.
- **Falta:** Token en cookie httpOnly, expiración y renovación con refresh token; invalidación de sesión desde el servidor.

---

## 🟠 Importante (seguridad y consistencia)

### 4. Protección por permiso en rutas
- **Hoy:** `AdminPrivateRoute` solo comprueba rol (super_admin, admin, supervisor, auditor). Quien tenga rol puede intentar URLs directas.
- **Falta:** Rutas sensibles protegidas por permiso (ej. `/admin/configuracion/pagos` → `configuracion.editar`; `/admin/datos-ejemplo` → solo super_admin), con componente tipo `AdminRouteWithPermission` que redirija o muestre “Sin permiso”.

### 5. Persistencia y datos
- **Hoy:** Casi todo en `localStorage`; sin versionado ni migraciones; riesgo de llegar al límite de tamaño.
- **Falta:** API/backend para jugadores, cajeros, tickets, movimientos, auditoría y configuración; el front como cliente de esa API y, si se mantiene `localStorage`, solo para caché o estado de UI acotado.

### 6. Auditoría
- **Hoy:** Logs en `admin_audit_logs` (localStorage); se pueden borrar o alterar desde el cliente (p. ej. con “Datos de ejemplo”).
- **Falta:** Enviar cada acción al servidor para logs inmutables con IP y timestamp de servidor.

---

## 🟡 Mejoras (UX y código)

### 7. Reemplazar `alert` y `confirm`
- **Hoy:** Muchas pantallas usan `alert()` y `confirm()` para mensajes y confirmaciones.
- **Falta:** Sistema de notificaciones (toasts) y modales de confirmación in-app para mensajes de éxito/error y acciones destructivas.

### 8. Estados de carga
- **Hoy:** Algunas acciones async no muestran loading (cancelar ticket, validar, bloquear, etc.).
- **Falta:** Spinner o botón deshabilitado en todas las acciones async para evitar doble clic y dar feedback claro.

### 9. Reducir `any` y tipar bien
- **Hoy:** Uso de `any` y `as any` en Reportes, PerfilJugador, AdminAuditoriaMejorado, selects, etc.
- **Falta:** Tipos concretos (uniones de literales, `Ticket`, `Jugador`, tipos para logs de auditoría) y quitar `as any` donde sea posible.

### 10. Errores en producción
- **Hoy:** `console.error` en varios `catch`; mensajes genéricos al usuario.
- **Falta:** No loguear detalles al usuario; enviar errores a un servicio (Sentry, etc.) o backend de logs; mensajes de error claros pero no técnicos.

### 11. Usar `utils/moneda.ts` en todo el admin
- **Hoy:** Existe el util pero en muchas pantallas se sigue usando `* 100` / `/ 100` a mano.
- **Falta:** Sustituir esas conversiones por `usdToPts`, `ptsToUsd` o `ptsToUsdFormatted` para evitar errores y dejar una sola convención.

---

## 🔵 Mantenibilidad y build

### 12. Errores de TypeScript en el build
- **Hoy:** `npm run build` falla por errores previos (AdminTable, `Movimiento.balanceAnterior`, useInventarioNumeros/InventarioNumero, InventarioDetalle, PerfilCajero, NuevaApuesta, etc.).
- **Falta:** Corregir esos errores (tipos, propiedades opcionales, imports no usados, nombres de variables) para que el build pase.

### 13. Componentes muy grandes
- **Hoy:** AdminReportes ~1560 líneas, AdminDataContext ~1700, PerfilJugador ~930, AdminJugadoresMejorado ~966.
- **Falta:** Dividir por responsabilidad (un reporte por archivo, hooks como `useFiltrosTickets`, subcomponentes para modales y tablas) para facilitar pruebas y cambios.

### 14. Cargar conciliación guardada
- **Hoy:** La conciliación se guarda en `admin_conciliaciones`, pero al elegir una fecha no se rellenan saldo inicial/final ni observaciones desde lo guardado.
- **Falta:** Al cambiar `fechaConciliacion`, leer si existe registro para esa fecha en `admin_conciliaciones` y rellenar el formulario (saldo inicial, final, observaciones).

---

## Resumen rápido

| Prioridad | Qué falta |
|-----------|-----------|
| **Crítico** | Backend real, login con API y hash de contraseñas, sesión con cookie/expiración. |
| **Importante** | Rutas con permiso por pantalla, datos y auditoría en servidor. |
| **Mejoras** | Toasts/modales en lugar de alert/confirm, loading en acciones async, quitar `any`, usar `moneda.ts`, no exponer errores técnicos al usuario. |
| **Build** | Arreglar todos los errores de TypeScript para que `npm run build` pase. |
| **Opcional** | Dividir componentes grandes; rellenar formulario de conciliación desde lo guardado. |

---

## Vista general: qué hace falta para que esté “completo”

| Área | Estado actual | Para estar completo |
|------|----------------|----------------------|
| **Backend** | No existe; todo en `localStorage` y datos mock | API (REST o similar) que persista usuarios, tickets, movimientos, configuración y auditoría. |
| **Autenticación** | Simulada en los 3 roles (jugador, cajero, admin); cualquier usuario/contraseña entra | Login real contra backend, contraseñas con hash (bcrypt/argon2), sesión con token (idealmente cookie httpOnly) y expiración. |
| **Build** | `npm run build` falla por errores de TypeScript | Corregir todos los errores de compilación para poder generar el build de producción. |
| **Resultados de sorteos** | Pantalla Resultados con datos mock; admin valida tickets ganador/perdedor a mano | Opcional: que admin pueda cargar números ganadores por sorteo y que el sistema marque tickets ganadores/perdedores automáticamente; o mantener solo validación manual (ya funciona). |
| **Recargas / Pagos** | Flujo de recarga en front; no hay pasarela real | En producción: integrar pasarela de pago o flujo con banco/efectivo registrado en backend. |
| **Despliegue** | Solo `npm run build` y servidor estático | Variables de entorno (API URL, etc.), build estable y despliegue en hosting o servidor. |

En resumen: para que el **programa esté completo** hace falta **backend + autenticación real** y que el **build pase**. El resto son mejoras de seguridad, UX y mantenimiento.

Si quieres, puedo proponer cambios concretos para un bloque (por ejemplo solo “build” o solo “autenticación/backend”).
