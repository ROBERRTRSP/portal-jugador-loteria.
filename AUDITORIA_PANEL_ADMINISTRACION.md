# Auditoría profunda del Panel de Administración

**Fecha:** 14 de marzo de 2025  
**Alcance:** Panel de administración (rutas `/admin/*`), autenticación, autorización, datos, seguridad y buenas prácticas.

---

## 1. Resumen ejecutivo

El panel de administración está bien estructurado con roles (super_admin, admin, supervisor, auditor), matriz de permisos y protección por ruta. Hay **vulnerabilidades de seguridad** (login simulado, contraseñas en Base64, sesión en localStorage), **fallos de autorización** (rutas sin verificación por permiso, pantallas sensibles accesibles en solo lectura) y **bugs** (menú Loterías oculto para todos). Se recomienda corregir los puntos críticos antes de uso en producción.

---

## 2. Autenticación y sesión

### 2.1 Login simulado (CRÍTICO)

**Ubicación:** `src/context/AdminAuthContext.tsx`

- El login **no valida contra un backend**. Cualquier usuario/contraseña no vacío permite entrar.
- Comentario en código: `// TODO: Conectar con backend real`
- Los roles se asignan por nombre de usuario (`superadmin` → super_admin, `supervisor` → supervisor, `auditor` → auditor, resto → admin).

**Riesgo:** En producción, sin backend real, cualquier persona puede acceder como admin.

**Recomendación:** Implementar autenticación contra API real (JWT o sesión server-side), con contraseñas hasheadas (bcrypt/argon2) y rate limiting en el endpoint de login.

### 2.2 Almacenamiento de sesión (ALTO)

- El objeto `admin` completo (incluidos permisos) se guarda en **localStorage** (`localStorage.setItem('admin', JSON.stringify(adminMock))`).
- La sesión **no expira** y permanece aunque se cierre el navegador.
- Cualquier script en la misma origen (o XSS) puede leer o modificar `localStorage`.

**Riesgo:** Robo de sesión desde otra pestaña o por XSS; imposibilidad de invalidar sesión desde el servidor.

**Recomendación:** Usar httpOnly cookies para el token de sesión y, si se mantiene algo en el cliente, solo un token opaco con corta vida y renovación por refresh token.

### 2.3 Credenciales de prueba en UI (MEDIO)

**Ubicación:** `src/pages/admin/AdminLogin.tsx`

- Texto visible: “Credenciales de prueba: admin / admin123” y “superadmin, supervisor, auditor (misma contraseña)”.

**Riesgo:** En producción, facilita ataques de fuerza bruta si no se cambia.

**Recomendación:** Mostrar este texto solo en desarrollo (p.ej. `import.meta.env.DEV`) o eliminarlo en producción.

---

## 3. Autorización (permisos y rutas)

### 3.1 Protección por ruta solo por rol (ALTO)

**Ubicación:** `src/App.tsx` – `AdminPrivateRoute`

- Se comprueba que el usuario esté autenticado y que tenga **algún** rol de admin (`super_admin`, `admin`, `supervisor`, `auditor`).
- **No** se comprueba un permiso concreto por ruta (p.ej. `configuracion.editar` para `/admin/configuracion/pagos`).

**Riesgo:** Un usuario con rol “auditor” puede escribir en la barra de direcciones `/admin/configuracion/pagos` o `/admin/restricciones-exposicion` y **ver toda la pantalla** (solo se ocultan botones de edición). La vista de configuración y restricciones es sensible.

**Recomendación:** Añadir protección por permiso en rutas sensibles, por ejemplo:

- `/admin/configuracion/pagos` → exige `configuracion.editar` (o un permiso de solo lectura si se define).
- `/admin/restricciones-exposicion` → exige `configuracion.editar`.
- `/admin/datos-ejemplo` → exige rol `super_admin` o un permiso específico.

Implementar un `AdminRouteWithPermission` que use `tienePermiso(...)` y redirija a dashboard o muestre “Sin permiso” si no cumple.

### 3.2 Menú “Loterías” oculto para todos (BUG)

**Ubicación:** `src/components/admin/AdminSidebar.tsx`

- El ítem “Loterías” usa `requierePermiso: 'loterias.ver'`.
- En `src/types/index.ts`, **no existe** el permiso `loterias.ver`; solo `loterias.crear`, `loterias.editar`, `loterias.eliminar`.
- Por tanto `tienePermiso('loterias.ver')` es siempre `false` y **nadie** ve el enlace a Loterías en el menú.

**Recomendación:** Añadir `'loterias.ver'` al tipo `TipoPermiso` y a la matriz `permisosPorRol` en `AdminAuthContext.tsx` para los roles que deban ver Loterías (al menos admin y super_admin), o cambiar el ítem del menú a un permiso existente (p.ej. `loterias.crear` o `loterias.editar`) si la intención es que solo quien puede editar vea el menú.

### 3.3 Páginas que sí validan permiso (correcto)

- **CrearJugador / CrearCajero:** comprueban `usuarios.crear` y muestran mensaje de “No tienes permiso” si no aplica.
- **AdminNuevaVenta:** comprueba `ventas.crear`.
- **AdminAuditoriaMejorado:** comprueba `auditoria.ver`.

Estas pantallas son un buen patrón a seguir en el resto de rutas sensibles.

### 3.4 Páginas sin comprobación de permiso

- **ConfiguracionPagos:** solo oculta botones con `tienePermiso('configuracion.editar')`; la página se muestra a cualquier admin.
- **RestriccionesExposicion:** igual, solo oculta acciones de edición.
- **AdminReportes:** no usa `useAdminAuth` ni `tienePermiso`; cualquier admin autenticado puede ver reportes.
- **AlertasRiesgo:** no comprueba `reportes.ver` (o otro permiso).
- **AdminDatosEjemplo:** no comprueba ningún permiso ni rol; **cualquier admin (incluido auditor) puede ejecutar “Limpiar datos”** y borrar jugadores, cajeros, tickets, movimientos y credenciales en localStorage.

**Recomendación:** Añadir al inicio de cada una:

- **ConfiguracionPagos / RestriccionesExposicion:** si no `tienePermiso('configuracion.editar')`, redirigir a dashboard o mostrar vista “Solo lectura” explícita (según política).
- **AdminReportes / AlertasRiesgo:** exigir `tienePermiso('reportes.ver')`.
- **AdminDatosEjemplo:** exigir rol `super_admin` (o permiso dedicado) y bloquear botón “Limpiar datos” para el resto.

---

## 4. Datos y persistencia

### 4.1 Contraseñas de jugadores y cajeros (CRÍTICO)

**Ubicación:** `AdminDataContext.tsx` (generación de datos de ejemplo), `CrearJugador.tsx`, credenciales en localStorage.

- Se usa **Base64** como “hash”: `btoa('123456')`, `btoa(formData.contraseña)`.
- Base64 no es un hash ni cifrado; se decodifica en un paso.

**Riesgo:** Cualquiera con acceso a `credenciales_jugadores` o `credenciales_cajeros` en localStorage puede obtener contraseñas en claro.

**Recomendación:** No almacenar contraseñas en el frontend. Si es solo demo, dejar claro en comentarios que es inseguro y que en producción el backend debe almacenar un hash (bcrypt/argon2) y nunca enviar la contraseña en claro al cliente.

### 4.2 Datos sensibles en localStorage

- Se guardan: `admin`, `admin_jugadores`, `admin_cajeros`, `admin_tickets`, `admin_movimientos`, `admin_audit_logs`, `admin_liquidaciones`, `credenciales_jugadores`, `credenciales_cajeros`, configuraciones de pagos y restricciones, etc.

**Riesgo:** XSS o acceso físico al equipo permite extraer todo. Sin cifrado ni separación por origen/rol.

**Recomendación:** En producción, mover datos críticos al backend y usar el cliente solo para estado de UI y tokens (preferiblemente en cookies httpOnly). Reducir al mínimo lo almacenado en localStorage.

### 4.3 Sincronización y efectos secundarios

- **AdminDataContext:** un único `useEffect` muy largo inicializa jugadores, cajeros, tickets, movimientos, audit logs y liquidaciones; además escribe en varias claves de localStorage y en `tickets_*`, `movimientos_*`, `jugadores_sistema`, `cajeros_sistema`, etc.
- Varios `useEffect` adicionales persisten estado en localStorage en cada cambio.

**Riesgo:** Complejidad alta, posibles condiciones de carrera y múltiples escrituras; difícil de depurar y de migrar a backend.

**Recomendación:** Extraer la carga inicial a funciones o módulos separados; centralizar escritura en localStorage en una capa de “servicio” y, a medio plazo, reemplazar por llamadas a API.

---

## 5. Validación e integridad

### 5.1 Validación en formularios

- **CrearJugador:** se valida nombre, usuario, contraseña (mínimo 6 caracteres), coincidencia de contraseñas, teléfono, cajero, saldo ≥ 0 y unicidad de usuario. Correcto.
- **CrearCajero:** patrón similar con `tienePermiso('usuarios.crear')`.
- En otros formularios (configuración de pagos, restricciones, etc.) no se ha revisado exhaustivamente longitud máxima, caracteres especiales o rangos numéricos.

**Recomendación:** Definir reglas claras (longitud, formato de teléfono, etc.) y validar tanto en cliente como en servidor cuando exista backend.

### 5.2 IDs y manipulación por URL

- Rutas como `/admin/usuarios/jugadores/:id`, `/admin/usuarios/cajeros/:id`, `/admin/tickets/inventario/:numero` toman el identificador de la URL.
- Si no hay backend, la comprobación de “pertenencia” o “autorización para ese id” es limitada; cualquier admin puede ver cualquier jugador/cajero/ticket.

**Recomendación:** Cuando se añada backend, validar en el servidor que el usuario tenga permiso para ese recurso (y que el id exista).

---

## 6. Auditoría y trazabilidad

### 6.1 Audit log

- Se usa `agregarAuditLog` en creación/actualización de jugadores, cajeros, tickets, liquidaciones, configuración de pagos y restricciones.
- Los logs incluyen usuario, acción, entidad y cambios; se guardan en `admin_audit_logs` en localStorage.

**Puntos positivos:** Buena cobertura de acciones sensibles y estructura de log clara.

**Carencias:** El `usuarioId` a veces es el id del admin en contexto, otras `'admin'` genérico. No hay IP ni fingerprint en el cliente (y en cualquier caso no sería fiable sin backend). Los logs se pueden borrar o modificar desde el cliente (p. ej. con AdminDatosEjemplo o manipulando localStorage).

**Recomendación:** Cuando exista backend, enviar cada acción al servidor para almacenar logs inmutables con IP y timestamp de servidor.

### 6.2 AdminDatosEjemplo y limpieza

- La pantalla “Datos de Ejemplo” permite “Limpiar datos”, lo que borra jugadores, cajeros, tickets, movimientos, credenciales y varias claves más.
- Se registra una entrada en `admin_audit_logs` antes de borrar, pero la acción es destructiva y está disponible para **cualquier** rol.

**Recomendación:** Restringir esta pantalla y el botón de limpieza a `super_admin` (o permiso dedicado) y, si es posible, añadir una confirmación fuerte (p. ej. escribir “BORRAR” o doble confirmación).

---

## 7. UX, accesibilidad y consistencia

### 7.1 Navegación y permisos

- El sidebar filtra ítems por `tienePermiso`; las rutas no exigen el mismo permiso, por lo que un usuario puede no ver el enlace pero sí acceder por URL (p. ej. configuración o datos de ejemplo).

**Recomendación:** Alinear rutas y menú: misma regla de permiso para ver el enlace y para poder cargar la ruta.

### 7.2 Mensajes de error

- En login y en formularios se muestran mensajes en español (ej. “Usuario o contraseña incorrectos”, “No tienes permiso para crear jugadores”). Algunas pantallas pueden exponer detalles técnicos en `console.error`.

**Recomendación:** No mostrar mensajes de error internos al usuario en producción; registrar detalles en logs o en un servicio de monitoreo.

### 7.3 Accesibilidad

- No se ha revisado uso de ARIA, contraste, enfoque en modales ni teclado. Algunos botones son solo íconos (p. ej. menú del sidebar) sin texto alternativo explícito.

**Recomendación:** Revisar con herramientas (axe, Lighthouse) y añadir `aria-label` donde haga falta.

---

## 8. Resumen de hallazgos por prioridad

| Prioridad | Cantidad | Descripción |
|-----------|----------|-------------|
| **Crítica** | 2 | Login sin backend; contraseñas “hasheadas” con Base64. |
| **Alta** | 4 | Sesión en localStorage sin expiración; rutas sin permiso (config, restricciones, datos ejemplo); auditor puede ver/borrar datos de ejemplo. |
| **Media** | 3 | Credenciales de prueba visibles en login; ConfiguracionPagos/RestriccionesExposicion visibles en solo lectura para quien no tiene permiso; Reportes/Alertas sin comprobar permiso. |
| **Baja** | 2 | Menú Loterías oculto por permiso inexistente (`loterias.ver`); auditoría solo en cliente y modificable. |

---

## 9. Plan de acción sugerido

1. **Inmediato (antes de producción):**
   - Conectar login a backend real con contraseñas hasheadas y sesión/token seguro.
   - Dejar de almacenar contraseñas (incluso “hasheadas”) en el cliente; eliminar Base64 como “hash”.
   - Añadir protección por permiso/rol en rutas: configuración, restricciones, datos de ejemplo (y restringir limpieza a super_admin).
   - Corregir permiso del menú Loterías (añadir `loterias.ver` o usar permiso existente).

2. **Corto plazo:**
   - Sustituir persistencia de sesión en localStorage por cookies httpOnly (o token opaco con refresh).
   - Añadir comprobación de permiso en AdminReportes y AlertasRiesgo.
   - Ocultar texto de “credenciales de prueba” en producción.

3. **Mediano plazo:**
   - Mover datos sensibles y audit log al backend; usar el frontend como cliente de API.
   - Revisar accesibilidad (ARIA, contraste, teclado) y mensajes de error en producción.

Si quieres, puedo proponer cambios concretos en el código (por ejemplo en `App.tsx`, `AdminAuthContext.tsx`, `AdminSidebar.tsx` y en las pantallas de configuración, restricciones y datos de ejemplo) para aplicar esta auditoría paso a paso.

---

## 10. Auditoría por módulo (Dashboard, Jugadores, Cajeros, Tickets, Reportes, Exposición/Alertas, Config. Pagos, Restricciones, Financiero, Auditoría)

A continuación se audita cada sección del menú del Panel Admin en cuanto a **funcionamiento**, **permisos**, **origen de datos** y **hallazgos**.

---

### 10.1 Dashboard

| Aspecto | Detalle |
|--------|---------|
| **Archivo** | `AdminDashboard.tsx` |
| **Propósito** | Resumen del día: ventas, tickets pendientes, premios por pagar, jugadores activos, caja, cajeros, alertas de riesgo y top de exposición. |
| **Datos** | `useAdminData()`: estadísticas, tickets, jugadores, cajeros, loterías, sorteos. Cálculos en cliente (ventas por hora, últimos 7 días, top loterías/jugadores). |
| **Permisos** | No bloquea la página. Muestra botón "Nueva Venta" solo con `ventas.crear`; widgets de alertas/riesgo y "Ver todo" solo con `reportes.ver`; acciones rápidas según `ventas.crear`, `tickets.validar`, `usuarios.crear`, `reportes.ver`. |
| **Acciones** | Navegar a Nueva Venta, Tickets (pendientes), Jugadores, Reportes, Alertas de Riesgo. |
| **Hallazgos** | ✅ Coherente con permisos. ⚠️ "Caja actual" usa saldo inicial simulado (100000 pts). Sin guard de permiso a nivel de ruta. |

---

### 10.2 Jugadores

| Aspecto | Detalle |
|--------|---------|
| **Archivo** | `AdminJugadoresMejorado.tsx` (exportado desde `AdminJugadores.tsx`). Subpáginas: `CrearJugador.tsx`, `PerfilJugador.tsx`. |
| **Propósito** | Listar jugadores con filtros (estado, búsqueda, saldo, cajero), paginación, detalle por jugador, ajuste de saldo, bloquear/desbloquear. |
| **Datos** | `obtenerJugadores()`, `obtenerCajeros()`, `obtenerTickets()`, `obtenerMovimientos()`. Todo desde AdminDataContext (localStorage). |
| **Permisos** | Botón "Crear jugador" con `usuarios.crear`. Ajuste de saldo con `jugadores.ajustar_saldo`. Bloquear/desbloquear con `usuarios.bloquear`. CrearJugador y PerfilJugador comprueban permiso/rol. |
| **Acciones** | Crear jugador, ver perfil, ajustar saldo, bloquear, desbloquear. Audit log en crear/actualizar/bloquear/ajustar. |
| **Hallazgos** | ✅ Permisos bien aplicados en acciones. ✅ Filtros y paginación correctos. ⚠️ La ruta `/admin/usuarios/jugadores` no exige permiso; quien no tenga `usuarios.editar` podría ver lista si entra por URL (el sidebar oculta el enlace). |

---

### 10.3 Cajeros

| Aspecto | Detalle |
|--------|---------|
| **Archivo** | `AdminCajerosMejorado.tsx` (exportado desde `AdminCajeros.tsx`). Subpáginas: `CrearCajero.tsx`, `PerfilCajero.tsx`. |
| **Propósito** | Listar cajeros (solo cajeros o todos operativos), filtros por nombre/usuario/teléfono/rol/estado/comisión/día cierre, KPIs (comisión pendiente, balance, liquidaciones), crear/editar cajero, pagar comisión. |
| **Datos** | `obtenerCajeros()`, tickets, jugadores, movimientos, liquidaciones, auditLogs. `sincronizarLiquidacionesSemanales()` al montar. Métricas por cajero vía `finanzasCajero`. |
| **Permisos** | "Nuevo cajero" con `usuarios.crear`. Botón pagar comisión con `financiero.conciliar`. PerfilCajero y CrearCajero validan permiso. |
| **Acciones** | Crear/editar cajero, pagar comisión (efectivo/transferencia/cheque/otro), ver perfil y liquidaciones. |
| **Hallazgos** | ✅ Lógica de comisionables (rol ≠ admin y % > 0). ✅ Liquidaciones sincronizadas al entrar. ⚠️ Ruta sin guard por permiso; pantalla visible para cualquier admin. |

---

### 10.4 Tickets

| Aspecto | Detalle |
|--------|---------|
| **Archivo** | `AdminTicketsMejorado.tsx` (exportado desde `AdminTickets.tsx`). Subpágina: `InventarioDetalle.tsx` (inventario por número). |
| **Propósito** | Tres vistas: lista de tickets, inventario de números, validación. Filtros por estado, búsqueda, jugador, lotería, tipo apuesta, fechas, monto, sorteo. Cancelar ticket, validar ganador, marcar perdedor. |
| **Datos** | `obtenerTickets()`, jugadores, loterías, sorteos. `useInventarioNumeros` para inventario. |
| **Permisos** | "Nueva Venta" con `ventas.crear`. Botones validar ganador / marcar perdedor con `tickets.validar`, cancelar con `tickets.cancelar`. |
| **Acciones** | Ver detalle, cancelar (con razón), validar ganador (opcional premio), marcar perdedor. Navegación a inventario por número. |
| **Hallazgos** | ✅ Permisos por acción. ✅ Filtros y URL (`?estado=`, `?tipoApuesta=`, `?fecha=hoy`) coherentes. ⚠️ InventarioDetalle no comprueba `tickets.ver`; depende de que solo se llegue desde Tickets. |

---

### 10.5 Reportes

| Aspecto | Detalle |
|--------|---------|
| **Archivo** | `AdminReportes.tsx` |
| **Propósito** | Múltiples tipos de reporte: ventas, jugadores, tickets, financiero, cajeros, números (inventario), apuestas altas, exposición global. Período: hoy, ayer, semana, mes, personalizado. Filtros por lotería y tipo de apuesta. |
| **Datos** | Estadísticas, tickets, jugadores, cajeros, movimientos, loterías, `useInventarioNumeros`. Cálculos con `alertasRiesgoUtils` y `exposicionGlobalUtils`. |
| **Permisos** | **No se comprueba** `reportes.ver`. Cualquier admin autenticado puede ver todos los reportes. |
| **Acciones** | Cambiar tipo de reporte, período y filtros; exportar (según tipo); abrir modal de números. |
| **Hallazgos** | ❌ Falta guard: `if (!tienePermiso('reportes.ver')) return <SinPermiso />` o redirección. ⚠️ Página muy grande (~1500+ líneas); conviene dividir por tipo de reporte. |

---

### 10.6 Exposición Global y Alertas

| Aspecto | Detalle |
|--------|---------|
| **Archivo** | `AlertasRiesgo.tsx` |
| **Propósito** | Ver exposición global por jugada (quiniela, pale, tripleta, superpale), límites configurados, estado (disponible, cerca del límite, bloqueada), nivel de riesgo. Pestañas: general, por tipo, cerca del límite, bloqueadas. Exportar CSV. |
| **Datos** | Tickets, jugadores, loterías. `getExposicionGlobalConLimites` (exposicionGlobalUtils) con restricciones y umbrales. |
| **Permisos** | **No se comprueba** `reportes.ver`. El sidebar muestra el ítem con `reportes.ver`, pero la ruta no valida; un rol sin ese permiso podría entrar por URL. |
| **Acciones** | Filtrar período (día/semana/mes), vista global o por lotería, exportar CSV, ver detalle/jugadores por fila. |
| **Hallazgos** | ❌ Añadir comprobación `tienePermiso('reportes.ver')` al inicio. ✅ Export CSV y estados de restricción bien integrados. |

---

### 10.7 Config. Pagos

| Aspecto | Detalle |
|--------|---------|
| **Archivo** | `ConfiguracionPagos.tsx` |
| **Propósito** | Gestionar configuración de pago por peso (multiplicador) por tipo de jugada: global, por lotería o por cajero. Vigencia, activar/desactivar, copiar a todas las loterías, a otra lotería o a un cajero. |
| **Datos** | `configPagosStorage`: getConfigPagos, getConfigPagoById, guardarConfigPago, aplicarGlobal, aplicarPorLotería, aplicarPorCajero, toggleActivoConfigPago, historial. Loterías y cajeros de AdminDataContext. |
| **Permisos** | Solo **botones** de edición/activar/desactivar/copiar requieren `configuracion.editar`. La **página completa** es visible para cualquier admin (p. ej. auditor puede ver toda la tabla de configuración). |
| **Acciones** | Filtrar (todos / global / por lotería / por cajero), editar pago y vigencia, activar/desactivar, aplicar global/por lotería/por cajero, ver historial. Audit en cada cambio. |
| **Hallazgos** | ❌ Proteger ruta o pantalla: solo usuarios con `configuracion.editar` deberían poder abrir esta página (o mostrar vista solo lectura explícita). ✅ Auditoría y persistencia en localStorage correctas. |

---

### 10.8 Restricciones y Exposición

| Aspecto | Detalle |
|--------|---------|
| **Archivo** | `RestriccionesExposicion.tsx` |
| **Propósito** | CRUD de restricciones por tipo de jugada, jugada (número/combinación), lotería. Límite de venta, límite de exposición, bloqueo manual. Historial y auditoría por restricción. |
| **Datos** | Tickets, loterías, cajeros, auditLogs. `restriccionesExposicionStorage`: getRestriccionesConCalculo, crearRestriccion, guardarRestriccion, setBloqueadoManual, getHistorialRestriccion. |
| **Permisos** | Botón "Crear restricción" y acciones de edición con `configuracion.editar`. La **página** no comprueba permiso; cualquier admin puede ver la tabla de restricciones. |
| **Acciones** | Crear, editar, ver límites, bloquear/desbloquear manual, ver historial, ver logs de auditoría. |
| **Hallazgos** | ❌ Mismo patrón que Config. Pagos: proteger acceso a la ruta o mostrar solo lectura para quien no tenga `configuracion.editar`. ✅ Integración con exposición y bloqueo en ventas (crearTicket valida restricciones). |

---

### 10.9 Financiero

| Aspecto | Detalle |
|--------|---------|
| **Archivo** | `AdminFinanciero.tsx`, `LiquidacionesSemanales.tsx`, `ResumenFinancieroCajeros.tsx` |
| **Propósito** | Pestañas: Caja (estado del día), Conciliación (por fecha, saldo inicial/final, diferencia), Movimientos, Resumen por cajeros, Liquidaciones semanales (estados, pagos, ajustes, cerrar, reabrir, export CSV). |
| **Datos** | Tickets, movimientos; para liquidaciones: cajeros, jugadores, liquidaciones, `sincronizarLiquidacionesSemanales`, `agregarMetricasLiquidacion`, etc. |
| **Permisos** | Botones de conciliar/cerrar liquidación/pagar comisión con `financiero.conciliar`. La página en sí no bloquea por permiso. |
| **Acciones** | Ver caja y conciliación, guardar conciliación (hoy solo alert; no persiste), ver liquidaciones por cajero, aprobar/cerrar/pagar/ajustar/reabrir/vencer, exportar CSV. |
| **Hallazgos** | ⚠️ "Guardar conciliación" no persiste en backend/localStorage (solo alert). ✅ Liquidaciones semanales bien enlazadas con métricas y auditoría. Recomendable exigir `financiero.conciliar` o `financiero.ver` para cargar la ruta. |

---

### 10.10 Auditoría

| Aspecto | Detalle |
|--------|---------|
| **Archivo** | `AdminAuditoriaMejorado.tsx` (exportado desde `AdminAuditoria.tsx`) |
| **Propósito** | Listar todos los eventos de auditoría con filtros (usuario, tipo usuario, acción, entidad, fechas, búsqueda). Estadísticas: total, hoy, por tipo (admin/cajero/jugador). Exportar CSV. |
| **Datos** | `auditLogs` de AdminDataContext (localStorage `admin_audit_logs`). |
| **Permisos** | **Sí comprueba** `auditoria.ver`. Si no tiene permiso, muestra mensaje "No tiene permisos para ver la auditoría". |
| **Acciones** | Filtrar y exportar CSV. Solo lectura. |
| **Hallazgos** | ✅ Único módulo que bloquea la pantalla completa por permiso. ✅ Filtros y exportación correctos. ⚠️ Los logs solo viven en localStorage; un usuario puede borrarlos (p. ej. con Datos de Ejemplo). |

---

### Resumen por módulo

| Módulo | Permiso de ruta/pantalla | Permisos en acciones | Observación |
|--------|---------------------------|----------------------|-------------|
| Dashboard | No | Sí (botones/ widgets) | Coherente |
| Jugadores | No | Sí | Ver lista sin permiso vía URL |
| Cajeros | No | Sí | Idem |
| Tickets | No | Sí | Idem |
| Reportes | No | **No** | Falta guard reportes.ver |
| Exposición y Alertas | No | **No** | Falta guard reportes.ver |
| Config. Pagos | No | Solo botones | Auditor ve toda la config |
| Restricciones | No | Solo botones | Idem |
| Financiero | No | Solo botones | Conciliación no persiste |
| Auditoría | **Sí** | N/A | Modelo a seguir |
