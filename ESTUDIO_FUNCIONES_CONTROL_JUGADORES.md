# ESTUDIO PROFESIONAL: FUNCIONES PRIMORDIALES PARA CONTROL DE JUGADORES POR CAJERO

## 1. INTRODUCCIÓN

Este documento identifica y detalla las funciones esenciales que un cajero necesita para ejercer control efectivo sobre los jugadores en el sistema de lotería. Estas funciones son críticas para la operación diaria, seguridad financiera y cumplimiento normativo.

---

## 2. FUNCIONES PRIMORDIALES IDENTIFICADAS

### 2.1 FUNCIÓN 1: BÚSQUEDA Y CONSULTA DE JUGADORES

**Prioridad**: CRÍTICA ⭐⭐⭐⭐⭐

**Descripción**: Capacidad de localizar rápidamente cualquier jugador en el sistema mediante múltiples criterios de búsqueda.

**Funcionalidades Requeridas**:
- ✅ Búsqueda por nombre (completo o parcial)
- ✅ Búsqueda por usuario
- ✅ Búsqueda por teléfono
- ✅ Búsqueda por ID de jugador
- ✅ Búsqueda con autocompletado en tiempo real
- ✅ Búsqueda con debounce para optimizar rendimiento
- ✅ Resultados con información clave visible (nombre, saldo, estado)

**Información a Mostrar en Resultados**:
- Nombre completo
- Usuario
- Teléfono
- Saldo actual (en puntos y USD)
- Estado (activo/bloqueado) con indicador visual
- Última actividad (fecha/hora)

**Casos de Uso**:
- Cajero necesita verificar saldo antes de recargar
- Verificar estado del jugador antes de procesar transacción
- Consultar historial de jugador
- Validar identidad del jugador

**Estado Actual**: ✅ Implementado básicamente, necesita mejoras en UX

---

### 2.2 FUNCIÓN 2: VISUALIZACIÓN DETALLADA DE INFORMACIÓN DEL JUGADOR

**Prioridad**: CRÍTICA ⭐⭐⭐⭐⭐

**Descripción**: Acceso completo a toda la información relevante de un jugador seleccionado.

**Información Requerida**:

**A. Datos Personales**
- Nombre completo
- Usuario
- Teléfono
- Email (si disponible)
- Fecha de registro
- Estado de cuenta (activo/bloqueado/suspendido)

**B. Información Financiera**
- Saldo actual (puntos y USD)
- Saldo disponible
- Saldo bloqueado (si aplica)
- Límite de crédito (si aplica)
- Historial de saldos (últimos cambios)

**C. Actividad del Jugador**
- Última recarga (fecha, monto, método)
- Última apuesta (fecha, monto, ticket)
- Último acceso al sistema
- Total de recargas (cantidad y monto)
- Total de apuestas (cantidad y monto)
- Total de premios ganados

**D. Estadísticas**
- Promedio de recarga
- Promedio de apuesta
- Frecuencia de juego
- Días activos en el último mes
- Tickets pendientes
- Tickets ganadores/perdedores

**Estado Actual**: ⚠️ Parcialmente implementado, falta información detallada

---

### 2.3 FUNCIÓN 3: GESTIÓN DE ESTADO DEL JUGADOR (BLOQUEAR/DESBLOQUEAR)

**Prioridad**: CRÍTICA ⭐⭐⭐⭐⭐

**Descripción**: Capacidad de cambiar el estado de un jugador entre activo y bloqueado, con control de razones y auditoría.

**Funcionalidades Requeridas**:

**A. Bloquear Jugador**
- Botón/acción para bloquear jugador activo
- Campo obligatorio para razón del bloqueo
- Opciones predefinidas de razones:
  - Incumplimiento de pago
  - Comportamiento sospechoso
  - Solicitud del jugador
  - Orden administrativa
  - Otro (con campo de texto)
- Confirmación con resumen antes de bloquear
- Notificación al jugador (opcional)
- Efecto inmediato: No puede hacer apuestas ni recargas

**B. Desbloquear Jugador**
- Botón/acción para desbloquear jugador bloqueado
- Campo obligatorio para razón del desbloqueo
- Confirmación antes de desbloquear
- Restauración inmediata de funcionalidades

**C. Validaciones**
- No permitir recargar a jugadores bloqueados
- No permitir apuestas a jugadores bloqueados
- Mostrar estado claramente en todas las vistas
- Alertas visuales cuando se intenta operar con jugador bloqueado

**D. Auditoría**
- Registrar quién bloqueó/desbloqueó
- Registrar fecha y hora
- Registrar razón proporcionada
- Mantener historial de cambios de estado

**Estado Actual**: ❌ NO IMPLEMENTADO - CRÍTICO PARA IMPLEMENTAR

---

### 2.4 FUNCIÓN 4: AJUSTE MANUAL DE SALDO

**Prioridad**: ALTA ⭐⭐⭐⭐

**Descripción**: Capacidad de ajustar el saldo de un jugador manualmente, con justificación y control.

**Funcionalidades Requeridas**:

**A. Tipos de Ajuste**
- Ajuste positivo (agregar saldo)
- Ajuste negativo (quitar saldo)
- Corrección de error
- Reembolso manual
- Compensación

**B. Proceso de Ajuste**
- Seleccionar jugador
- Seleccionar tipo de ajuste
- Ingresar monto (con validación)
- Campo obligatorio de razón/justificación
- Campo opcional de referencia (número de ticket, transacción, etc.)
- Confirmación con resumen:
  - Jugador
  - Saldo anterior
  - Monto de ajuste
  - Nuevo saldo
  - Razón
- Requerir aprobación para montos grandes (configurable)

**C. Validaciones**
- Monto debe ser positivo
- Monto máximo por ajuste (configurable)
- Razón obligatoria
- Verificar que cajero tenga permisos
- Para ajustes negativos: Verificar que saldo resultante no sea negativo (o permitir saldo negativo con justificación)

**D. Límites y Controles**
- Límite diario de ajustes por cajero
- Límite de monto por ajuste
- Requerir aprobación de supervisor para ajustes grandes
- Alertas automáticas para ajustes inusuales

**E. Auditoría**
- Registrar todos los ajustes con:
  - Cajero responsable
  - Fecha y hora
  - Monto y tipo
  - Razón
  - Saldo anterior y nuevo
  - Referencia (si aplica)

**Estado Actual**: ❌ NO IMPLEMENTADO - IMPORTANTE PARA IMPLEMENTAR

---

### 2.5 FUNCIÓN 5: CONSULTA DE HISTORIAL DE TRANSACCIONES

**Prioridad**: CRÍTICA ⭐⭐⭐⭐⭐

**Descripción**: Visualización completa del historial de transacciones de un jugador.

**Funcionalidades Requeridas**:

**A. Visualización de Movimientos**
- Lista completa de movimientos ordenados por fecha (más recientes primero)
- Información mostrada:
  - Fecha y hora
  - Tipo de transacción (recarga, apuesta, premio, ajuste, reembolso)
  - Monto (con indicador positivo/negativo)
  - Saldo anterior
  - Saldo resultante
  - Descripción/razón
  - Método de pago (si aplica)
  - Cajero responsable (si aplica)
  - Número de ticket (si aplica)

**B. Filtros**
- Por tipo de transacción
- Por rango de fechas
- Por monto (mínimo/máximo)
- Por método de pago
- Por cajero responsable

**C. Paginación**
- Mostrar 20-50 movimientos por página
- Navegación entre páginas
- Opción de ver todos (con límite razonable)

**D. Exportación**
- Exportar historial a CSV
- Exportar historial a PDF
- Imprimir historial

**E. Estadísticas del Historial**
- Total de recargas
- Total de apuestas
- Total de premios
- Promedio de recarga
- Promedio de apuesta
- Frecuencia de transacciones

**Estado Actual**: ⚠️ Implementado básicamente, necesita mejoras

---

### 2.6 FUNCIÓN 6: CONSULTA DE TICKETS DEL JUGADOR

**Prioridad**: ALTA ⭐⭐⭐⭐

**Descripción**: Visualización de todos los tickets de apuestas de un jugador.

**Funcionalidades Requeridas**:

**A. Lista de Tickets**
- Todos los tickets del jugador ordenados por fecha
- Información mostrada:
  - Número de ticket
  - Fecha y hora
  - Lotería(s)
  - Sorteo(s)
  - Tipo de apuesta
  - Números jugados
  - Monto apostado
  - Estado (pendiente, ganador, perdedor, cancelado)
  - Premio (si ganador)

**B. Filtros**
- Por estado
- Por lotería
- Por rango de fechas
- Por monto
- Por tipo de apuesta

**C. Vista Detallada**
- Al hacer clic en un ticket, ver detalles completos:
  - Información completa del ticket
  - Todas las jugadas incluidas
  - Resultados del sorteo (si ya se realizó)
  - Estado de cada jugada
  - Premios correspondientes

**D. Estadísticas de Tickets**
- Total de tickets
- Tickets pendientes
- Tickets ganadores
- Tickets perdedores
- Monto total apostado
- Monto total ganado
- Tasa de ganancia

**Estado Actual**: ❌ NO IMPLEMENTADO - IMPORTANTE PARA IMPLEMENTAR

---

### 2.7 FUNCIÓN 7: CREACIÓN Y REGISTRO DE NUEVOS JUGADORES

**Prioridad**: ALTA ⭐⭐⭐⭐

**Descripción**: Capacidad de registrar nuevos jugadores en el sistema desde el panel de cajero.

**Funcionalidades Requeridas**:

**A. Formulario de Registro**
- Nombre completo (obligatorio)
- Usuario único (obligatorio, con validación de disponibilidad)
- Teléfono (obligatorio, con validación de formato)
- Email (opcional)
- Contraseña inicial (obligatorio, con requisitos de seguridad)
- Confirmar contraseña
- Saldo inicial (opcional, por defecto 0)
- Estado inicial (activo por defecto)

**B. Validaciones**
- Usuario único en el sistema
- Teléfono válido (formato)
- Email válido (si se proporciona)
- Contraseña segura (mínimo 8 caracteres)
- Confirmación de contraseña coincide

**C. Proceso**
- Validar todos los campos
- Verificar que usuario no exista
- Crear cuenta con estado activo
- Asignar saldo inicial (si se proporciona)
- Generar movimiento de saldo inicial (si aplica)
- Enviar credenciales al jugador (opcional: SMS/Email)

**D. Confirmación**
- Mostrar resumen del nuevo jugador
- Opción de imprimir credenciales
- Opción de enviar credenciales por SMS/Email

**Estado Actual**: ❌ NO IMPLEMENTADO - IMPORTANTE PARA IMPLEMENTAR

---

### 2.8 FUNCIÓN 8: EDICIÓN DE DATOS DEL JUGADOR

**Prioridad**: MEDIA ⭐⭐⭐

**Descripción**: Capacidad de actualizar información personal del jugador.

**Funcionalidades Requeridas**:

**A. Campos Editables**
- Nombre (con validación)
- Teléfono (con validación)
- Email (con validación)
- NOTA: Usuario NO debe ser editable (es identificador único)

**B. Proceso**
- Formulario de edición con datos actuales
- Validaciones de formato
- Confirmación antes de guardar
- Actualización inmediata
- Registro en auditoría

**C. Restricciones**
- Solo ciertos campos editables
- Requerir razón para cambios importantes
- Notificar al jugador de cambios (opcional)

**Estado Actual**: ❌ NO IMPLEMENTADO

---

### 2.9 FUNCIÓN 9: REPORTES Y ESTADÍSTICAS DEL JUGADOR

**Prioridad**: MEDIA ⭐⭐⭐

**Descripción**: Generación de reportes específicos sobre un jugador.

**Funcionalidades Requeridas**:

**A. Reportes Disponibles**
- Reporte de actividad (últimos 30 días)
- Reporte financiero (ingresos vs egresos)
- Reporte de apuestas (por tipo, por lotería)
- Reporte de premios ganados
- Reporte completo del jugador

**B. Parámetros Configurables**
- Rango de fechas
- Tipo de transacciones a incluir
- Formato de salida (pantalla, PDF, CSV)

**C. Visualización**
- Gráficos de actividad
- Tablas de datos
- Resumen ejecutivo
- Detalles completos

**Estado Actual**: ⚠️ Parcialmente implementado en dashboard general

---

### 2.10 FUNCIÓN 10: NOTAS Y OBSERVACIONES DEL JUGADOR

**Prioridad**: MEDIA ⭐⭐⭐

**Descripción**: Sistema de notas internas sobre jugadores para comunicación entre cajeros y administradores.

**Funcionalidades Requeridas**:

**A. Gestión de Notas**
- Agregar nota nueva
- Ver todas las notas del jugador
- Editar nota propia (si es reciente)
- Eliminar nota propia (con confirmación)
- Marcar nota como importante

**B. Información de Nota**
- Fecha y hora
- Cajero que creó la nota
- Contenido de la nota
- Tipo (información, advertencia, importante)

**C. Visualización**
- Mostrar notas en vista del jugador
- Indicador visual si hay notas importantes
- Búsqueda dentro de notas

**Estado Actual**: ❌ NO IMPLEMENTADO

---

## 3. PRIORIZACIÓN DE IMPLEMENTACIÓN

### Fase 1: Funciones Críticas (Implementar Inmediatamente)
1. ✅ Búsqueda y consulta de jugadores (mejorar)
2. ✅ Visualización detallada (mejorar)
3. ❌ **Gestión de estado (bloquear/desbloquear)** - IMPLEMENTAR
4. ✅ Consulta de historial de transacciones (mejorar)
5. ❌ **Consulta de tickets del jugador** - IMPLEMENTAR

### Fase 2: Funciones Importantes (Implementar Próximamente)
6. ❌ **Ajuste manual de saldo** - IMPLEMENTAR
7. ❌ **Creación de nuevos jugadores** - IMPLEMENTAR
8. ⚠️ Reportes y estadísticas (mejorar)

### Fase 3: Funciones Complementarias (Implementar Después)
9. Edición de datos del jugador
10. Notas y observaciones

---

## 4. REQUISITOS DE SEGURIDAD Y AUDITORÍA

### Para Todas las Funciones de Control:

**Auditoría Obligatoria**:
- Registrar quién realizó la acción
- Registrar fecha y hora exacta
- Registrar datos antes y después del cambio
- Registrar razón/justificación (si aplica)
- Registrar IP desde donde se realizó

**Validaciones de Seguridad**:
- Verificar que cajero esté autenticado
- Verificar permisos del cajero
- Validar todos los datos de entrada
- Prevenir acciones duplicadas
- Confirmación para acciones críticas

**Límites y Controles**:
- Límites de monto según rol
- Requerir aprobación para acciones grandes
- Alertas para acciones inusuales
- Bloqueo temporal después de múltiples intentos

---

## 5. DISEÑO DE INTERFAZ

### Principios de Diseño:
- **Claridad**: Información importante visible de inmediato
- **Accesibilidad**: Fácil acceso a funciones frecuentes
- **Feedback**: Confirmación clara de acciones realizadas
- **Prevención de Errores**: Validaciones antes de confirmar
- **Consistencia**: Mismo patrón en todas las funciones

### Componentes de UI Necesarios:
- Botones de acción claramente identificados
- Modales de confirmación para acciones críticas
- Formularios con validación en tiempo real
- Indicadores visuales de estado
- Mensajes de éxito/error claros

---

## 6. INTEGRACIÓN CON OTROS MÓDULOS

### Módulos que Deben Integrarse:
- **Módulo de Recargas**: Verificar estado antes de recargar
- **Módulo de Apuestas**: Bloquear apuestas de jugadores bloqueados
- **Módulo de Transacciones**: Registrar todas las acciones
- **Módulo de Reportes**: Incluir datos de control de jugadores
- **Módulo de Auditoría**: Registrar todas las acciones

---

## CONCLUSIÓN

Las funciones primordiales identificadas son esenciales para que el cajero pueda ejercer control efectivo sobre los jugadores. La implementación debe priorizarse según la criticidad, comenzando con las funciones de bloqueo/desbloqueo y consulta de tickets, que son críticas para la operación diaria.

La seguridad y auditoría deben estar presentes en todas las funciones, garantizando trazabilidad completa y prevención de fraudes.
