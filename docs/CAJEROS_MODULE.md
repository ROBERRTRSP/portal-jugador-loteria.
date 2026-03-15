# Módulo Gestión de Cajeros — Diagnóstico y diseño

## 1. Diagnóstico del módulo anterior

| Problema | Causa |
|----------|--------|
| Mezcla admin/supervisor/cajero en una tabla | Lista plana sin segmentación ni reglas por rol. |
| Admin 0% con “comisión adeudada” | `comisionAdeudada = comisionAcumulada - comisionPagada` sin filtrar rol ni %; acumulada mock distinta de jugado×%. |
| “Pagar comisión” para no comisionables | Condición solo `comisionAdeudada > 0`. |
| Pocas columnas | No se usaban movimientos reales por `cajeroId` / jugadores. |
| Sin cierre / próxima liquidación | Campos no existían en UI. |
| Sin semáforo | No había métricas agregadas. |
| Perfil con `Math.random()` | Tickets falsos; datos no auditables. |

## 2. Reglas de negocio implementadas

- **Comisionable:** `rol !== 'admin'` y `porcentajeComision > 0`. Admin y 0% → columnas financieras “—”, sin botón pago.
- **Comisión generada** = suma apuestas de jugadores del cajero × %.
- **Comisión pendiente** = generada − `comisionPagada` (ficha cajero).
- **Balance por entregar** = recargas − premios − comisión pagada ± ajustes.
- **Pago:** solo comisionables; sigue usando `pagarComisionCajero` + auditoría existente.

## 3. Estructura UI

- **Vista “Solo cajeros”** vs **“Usuarios operativos”** (todos los roles).
- **KPIs:** total, activos/inactivos, ventas hoy, comisión pendiente total, balance, alertas, liquidaciones pendientes/vencidas.
- **Filtros:** nombre, usuario, teléfono, rol, estado, % mín., día cierre, solo alertas, orden.
- **Tabla:** columnas según especificación; acciones en menú (perfil, editar, pago condicional, jugadores, tickets, financiero, auditoría, suspender).
- **Perfil:** pestañas Resumen, Finanzas, Jugadores, Tickets, Comisiones, Liquidaciones, Auditoría, Configuración.

## 4. Stack

React + TypeScript + Tailwind (proyecto Vite). Patrón enterprise: cabecera clara, KPIs en grid, tabla densa con sticky acciones, modales foco.

## 5. Próximos pasos opcionales

- API real y permisos por rol fino.
- Export perfil PDF.
- Notificaciones liquidación vencida.
