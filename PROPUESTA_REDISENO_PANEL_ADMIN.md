# PROPUESTA DE REDISEÑO: Panel Administrativo Banca de Lotería Online
## Documento Técnico y de Diseño - Versión 1.0

---

## 1. DIAGNÓSTICO DEL ESTADO ACTUAL

### Problemas Identificados

#### 1.1 Jerarquía Visual Débil
- **Problema**: Falta de contraste visual entre información crítica y secundaria
- **Impacto**: Dificulta escaneo rápido y toma de decisiones
- **Solución**: Implementar sistema de tipografía escalado, espaciado consistente, y uso estratégico de color

#### 1.2 Densidad de Información Insuficiente
- **Problema**: Las tablas muestran pocas columnas útiles
- **Impacto**: Requiere múltiples clicks para información completa
- **Solución**: Tablas densas con columnas configurables, congelación de columnas clave, y vistas expandibles

#### 1.3 Falta de Contexto Operativo
- **Problema**: No hay indicadores de riesgo, alertas, o estado operativo en tiempo real
- **Impacto**: Decisiones reactivas en lugar de proactivas
- **Solución**: Dashboard operativo con KPIs críticos, alertas contextuales, y widgets de actividad

#### 1.4 Flujos de Trabajo Fragmentados
- **Problema**: Acciones comunes requieren navegación entre múltiples pantallas
- **Impacto**: Fricción operativa, errores humanos
- **Solución**: Drawers laterales, modales contextuales, acciones rápidas inline

#### 1.5 Auditoría Superficial
- **Problema**: Logs básicos sin capacidad de análisis forense
- **Impacto**: Dificulta investigación de discrepancias
- **Solución**: Sistema de auditoría profunda con timeline, diffs visuales, y trazabilidad completa

#### 1.6 Ausencia de Control de Riesgo
- **Problema**: No hay límites configurables ni alertas de exposición
- **Impacto**: Riesgo financiero no controlado
- **Solución**: Módulo dedicado de riesgo con límites configurables y bloqueos automáticos

---

## 2. ARQUITECTURA DE NAVEGACIÓN MEJORADA

### 2.1 Estructura de Navegación Principal

```
┌─────────────────────────────────────────────────────────┐
│ HEADER (Fixed)                                          │
│ [Logo] [Breadcrumbs] [Search] [Notifications] [User]   │
└─────────────────────────────────────────────────────────┘
┌──────┬──────────────────────────────────────────────────┐
│      │                                                   │
│ SIDE │ CONTENT AREA                                     │
│ BAR  │                                                   │
│      │                                                   │
│      │                                                   │
└──────┴──────────────────────────────────────────────────┘
```

### 2.2 Menú Lateral (Sidebar)

**CAPA OPERATIVA** (Sección superior, iconos destacados)
- 🏠 Dashboard Operativo
- ➕ Nueva Venta
- 🎫 Tickets
- 💰 Pagos de Premios
- ⚠️ Alertas
- 🔒 Cierres / Liquidaciones

**CAPA ANALÍTICA** (Sección media)
- 👥 Jugadores
- 👤 Cajeros
- 📊 Reportes
- 💵 Financiero
- 🔍 Auditoría
- ⚙️ Configuración

**CAPA DE CONTROL** (Sección inferior)
- 🛡️ Control de Riesgo
- 🎲 Resultados
- 📈 Análisis Avanzado
- 🧪 Datos de Ejemplo

### 2.3 Breadcrumbs Inteligentes

```
Dashboard > Cajeros > Luis Pérez > Comisiones
Dashboard > Tickets > T-001234 > Detalle
```

### 2.4 Sistema de Búsqueda Global

- Búsqueda rápida (Cmd/Ctrl + K)
- Búsqueda por: jugador, cajero, ticket, número
- Resultados con preview contextual
- Navegación directa desde resultados

---

## 3. MAPA DE MÓDULOS Y SUS RESPONSABILIDADES

### 3.1 Dashboard Operativo
**Propósito**: Monitoreo en tiempo real del estado operativo
**Usuarios**: Todos los roles operativos
**Frecuencia de uso**: Constante durante operación

### 3.2 Nueva Venta
**Propósito**: Captura rápida de jugadas
**Usuarios**: Cajeros, Supervisores, Admins
**Frecuencia de uso**: Alta durante horas pico

### 3.3 Jugadores
**Propósito**: Gestión completa de base de jugadores
**Usuarios**: Admins, Supervisores
**Frecuencia de uso**: Media-alta

### 3.4 Cajeros
**Propósito**: Gestión de cajeros y comisiones
**Usuarios**: Admins
**Frecuencia de uso**: Media

### 3.5 Tickets
**Propósito**: Control y gestión de tickets
**Usuarios**: Todos los roles
**Frecuencia de uso**: Alta

### 3.6 Reportes
**Propósito**: Análisis y exportación de datos
**Usuarios**: Admins, Supervisores
**Frecuencia de uso**: Media (diaria/semanal)

### 3.7 Financiero
**Propósito**: Control financiero y conciliación
**Usuarios**: Admins, Contadores
**Frecuencia de uso**: Media (diaria)

### 3.8 Auditoría
**Propósito**: Trazabilidad y análisis forense
**Usuarios**: Admins, Auditores
**Frecuencia de uso**: Baja-media (según necesidad)

### 3.9 Control de Riesgo
**Propósito**: Configuración de límites y monitoreo de exposición
**Usuarios**: Admins
**Frecuencia de uso**: Baja-media (configuración inicial, monitoreo)

### 3.10 Resultados
**Propósito**: Carga de resultados y procesamiento de premios
**Usuarios**: Admins, Supervisores
**Frecuencia de uso**: Media (según frecuencia de sorteos)

---

## 4. DISEÑO DEL DASHBOARD OPERATIVO

### 4.1 Layout del Dashboard

```
┌─────────────────────────────────────────────────────────────┐
│ KPIs SUPERIORES (4 columnas)                                │
│ [Vendido Hoy] [Premios Pagados] [Ganancia Neta] [Tickets]  │
└─────────────────────────────────────────────────────────────┘
┌──────────────────┬──────────────────────────────────────────┐
│ ACTIVIDAD LIVE   │ PRÓXIMOS CIERRES                         │
│ (Scroll)         │ (Lista)                                  │
├──────────────────┼──────────────────────────────────────────┤
│ TOP CAJEROS HOY  │ TOP JUGADORES HOY                        │
│ (Tabla compacta) │ (Tabla compacta)                         │
└──────────────────┴──────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ RIESGO POR NÚMEROS (Top 10)                                 │
│ [Bar Chart]                                                  │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ ÚLTIMAS JUGADAS (Timeline)                                  │
│ [Feed en tiempo real]                                       │
└─────────────────────────────────────────────────────────────┘
```

### 4.2 KPIs Principales

#### KPI 1: Total Vendido Hoy
```typescript
{
  valor: "$45,230.00",
  cambio: "+12.5%",
  tendencia: "up",
  comparacion: "vs ayer",
  icono: "💰",
  color: "green"
}
```

#### KPI 2: Premios Pagados Hoy
```typescript
{
  valor: "$12,450.00",
  cambio: "-5.2%",
  tendencia: "down",
  comparacion: "vs ayer",
  icono: "🎁",
  color: "blue"
}
```

#### KPI 3: Ganancia Neta Estimada
```typescript
{
  valor: "$32,780.00",
  cambio: "+18.3%",
  tendencia: "up",
  comparacion: "vs ayer",
  icono: "📈",
  color: "purple"
}
```

#### KPI 4: Tickets Emitidos Hoy
```typescript
{
  valor: "1,234",
  cambio: "+8.1%",
  tendencia: "up",
  comparacion: "vs ayer",
  icono: "🎫",
  color: "orange"
}
```

### 4.3 Widget: Actividad en Tiempo Real

```typescript
interface ActividadLive {
  id: string;
  timestamp: string;
  tipo: 'jugada' | 'premio' | 'recarga' | 'ajuste';
  cajero: string;
  jugador: string;
  numero?: string;
  tipoJugada?: string;
  monto: number;
  loteria: string;
}
```

**Diseño Visual**:
- Lista vertical con scroll infinito
- Cada item con avatar, nombre, acción, monto destacado
- Color coding por tipo de actividad
- Timestamp relativo ("hace 2 min")
- Hover muestra detalles completos

### 4.4 Widget: Próximos Cierres

```typescript
interface ProximoCierre {
  loteria: string;
  sorteo: string;
  horaCierre: string;
  tiempoRestante: string;
  ticketsPendientes: number;
  montoPendiente: number;
  estado: 'normal' | 'urgente' | 'cerrado';
}
```

**Diseño Visual**:
- Lista ordenada por tiempo restante
- Badge de estado (verde/amarillo/rojo)
- Contador regresivo en tiempo real
- Click abre modal con tickets pendientes

### 4.5 Widget: Top Cajeros del Día

Tabla compacta con:
- Posición
- Nombre del cajero
- Ventas ($)
- Tickets vendidos
- Comisión generada
- Badge de estado
- Link rápido al perfil

### 4.6 Widget: Riesgo por Números

Gráfico de barras horizontal mostrando:
- Top 10 números más vendidos
- Monto vendido por número
- Pago potencial si sale
- Indicador de riesgo (verde/amarillo/rojo)
- Click abre modal con detalle completo

---

## 5. DISEÑO DEL MÓDULO DE CAJEROS (REDISEÑADO)

### 5.1 Vista Principal: Lista de Cajeros

#### Layout

```
┌─────────────────────────────────────────────────────────────┐
│ HEADER                                                      │
│ [Título] [Botón Crear Cajero] [Exportar] [Filtros]        │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ KPIs (6 tarjetas)                                          │
│ [Total] [Activos] [Ventas Hoy] [Comisiones] [Alertas] [Top]│
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ FILTROS PERSISTENTES                                        │
│ [Estado] [Rol] [Rango Ventas] [Comisión Pendiente] [Buscar]│
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ TABLA DE CAJEROS                                            │
│ [Columnas configurables] [Ordenamiento] [Paginación]        │
└─────────────────────────────────────────────────────────────┘
```

#### KPIs Superiores

1. **Total Cajeros**
   - Valor: 20
   - Subtítulo: "17 activos, 3 inactivos"

2. **Cajeros Activos Hoy**
   - Valor: 15
   - Subtítulo: "75% del total"
   - Indicador: Badge verde

3. **Ventas Generadas Hoy**
   - Valor: "$45,230.00"
   - Subtítulo: "+12.5% vs ayer"
   - Tendencia: ↑

4. **Comisiones Acumuladas**
   - Valor: "$8,450.00"
   - Subtítulo: "Pendientes de pago"
   - Indicador: Badge naranja

5. **Cajeros con Alertas**
   - Valor: 3
   - Subtítulo: "Revisar balance"
   - Indicador: Badge rojo

6. **Top Cajero del Día**
   - Valor: "Luis Pérez"
   - Subtítulo: "$5,230 vendido"
   - Link: Ver perfil

#### Estructura de Tabla

```typescript
interface ColumnaCajero {
  nombre: string;
  key: string;
  width: string;
  sortable: boolean;
  frozen?: boolean; // Columnas congeladas a la izquierda
  align?: 'left' | 'center' | 'right';
}
```

**Columnas Propuestas**:

| Columna | Key | Width | Sortable | Frozen | Align |
|---------|-----|-------|----------|--------|-------|
| Estado | estado | 80px | No | Yes | center |
| Nombre | nombre | 200px | Yes | Yes | left |
| Usuario | usuario | 150px | Yes | No | left |
| Teléfono | telefono | 130px | No | No | left |
| Rol | rol | 100px | Yes | No | center |
| Comisión % | porcentajeComision | 100px | Yes | No | right |
| Jugadores | jugadoresAsociados | 100px | Yes | No | right |
| Tickets Hoy | ticketsHoy | 100px | Yes | No | right |
| Vendido Hoy | vendidoHoy | 120px | Yes | No | right |
| Vendido Semana | vendidoSemana | 130px | Yes | No | right |
| Vendido Mes | vendidoMes | 120px | Yes | No | right |
| Premios Pagados | premiosPagados | 130px | Yes | No | right |
| Comisión Acum. | comisionAcumulada | 130px | Yes | No | right |
| Comisión Pagada | comisionPagada | 130px | Yes | No | right |
| Comisión Pendiente | comisionPendiente | 140px | Yes | No | right |
| Balance Entregar | balanceEntregar | 140px | Yes | No | right |
| Último Acceso | ultimoAcceso | 150px | Yes | No | center |
| Alertas | alertas | 100px | No | No | center |
| Acciones | acciones | 120px | No | No | center |

#### Filtros Avanzados

```typescript
interface FiltrosCajeros {
  estado: 'todos' | 'activo' | 'inactivo';
  rol: 'todos' | 'cajero' | 'supervisor' | 'admin';
  ventasMinimo: number;
  ventasMaximo: number;
  comisionPendienteMinimo: number;
  comisionPendienteMaximo: number;
  busqueda: string; // Nombre, usuario, teléfono
  fechaRegistroDesde: string;
  fechaRegistroHasta: string;
  ultimoAccesoDesde: string;
  ultimoAccesoHasta: string;
  tieneAlertas: boolean;
}
```

#### Estados y Badges

**Estado del Cajero**:
- 🟢 Activo (verde)
- ⚪ Inactivo (gris)
- 🟡 Suspendido (amarillo)
- 🔴 Bloqueado (rojo)

**Semáforo de Riesgo**:
- 🟢 Normal (verde) - Balance bajo, sin alertas
- 🟡 Atención (amarillo) - Balance medio, alguna alerta
- 🔴 Crítico (rojo) - Balance alto, múltiples alertas

**Badge de Alertas**:
- Sin alertas: Sin badge
- 1-2 alertas: Badge amarillo con número
- 3+ alertas: Badge rojo con número
- Click muestra tooltip con detalles

#### Acciones por Fila

Menu dropdown con:
- 👁️ Ver Perfil
- ✏️ Editar
- 💰 Pagar Comisión
- 📊 Ver Reportes
- 🔍 Ver Auditoría
- 👥 Ver Jugadores
- 🎫 Ver Tickets
- ⚠️ Ver Alertas
- 🔒 Suspender
- 🚫 Bloquear
- 📤 Exportar Datos

### 5.2 Perfil del Cajero (Vista Detallada)

#### Layout con Tabs

```
┌─────────────────────────────────────────────────────────────┐
│ HEADER DEL PERFIL                                          │
│ [Avatar] [Nombre] [Estado] [Rol] [Acciones Rápidas]        │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ KPIs DEL CAJERO (8 tarjetas)                               │
│ [Ventas Hoy] [Ventas Semana] [Ventas Mes] [Comisión] ...  │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ TABS                                                        │
│ [Resumen] [Jugadores] [Tickets] [Comisiones] [Auditoría]   │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ CONTENIDO DEL TAB ACTIVO                                   │
└─────────────────────────────────────────────────────────────┘
```

#### Tab: Resumen

**Información General**:
- Datos personales
- Credenciales de acceso
- Fecha de creación
- Último acceso
- Estado de sesión actual

**Métricas Clave**:
- Ventas totales históricas
- Tickets vendidos totales
- Jugadores creados
- Promedio por ticket
- Comisión total generada
- Comisión pagada
- Comisión pendiente
- Balance por entregar

**Gráficos**:
- Ventas por día (últimos 30 días)
- Ventas por semana (últimas 12 semanas)
- Ventas por mes (últimos 12 meses)
- Distribución por tipo de jugada
- Distribución por lotería

**Timeline Reciente**:
- Últimas 10 acciones del cajero
- Formato: "Hace 2 horas - Vendió ticket T-001234 por $100"

#### Tab: Jugadores

Tabla con jugadores asociados:
- Nombre
- Teléfono
- Fecha de creación
- Total jugado
- Total ganado
- Tickets emitidos
- Última jugada
- Estado
- Acciones (Ver perfil, Ver tickets)

#### Tab: Tickets

Tabla con tickets vendidos por el cajero:
- Ticket #
- Jugador
- Fecha/Hora
- Monto
- Estado
- Premio
- Acciones

Filtros:
- Por fecha
- Por estado
- Por jugador
- Por monto
- Por lotería

#### Tab: Comisiones

**Resumen de Comisiones**:
- Comisión acumulada total
- Comisión pagada total
- Comisión pendiente total
- Próximo pago sugerido

**Historial de Pagos**:
Tabla con:
- Fecha
- Monto pagado
- Método de pago
- Referencia
- Observación
- Usuario que autorizó
- Estado

**Gráfico**:
- Comisión acumulada vs pagada (timeline)
- Proyección de comisión mensual

**Acciones**:
- Botón "Pagar Comisión" prominente

#### Tab: Auditoría

Timeline completa de acciones del cajero:
- Filtros por tipo de acción
- Filtros por fecha
- Vista cronológica
- Detalles expandibles
- Exportación

### 5.3 Flow: Pagar Comisión

#### Modal/Drawer de Pago

```
┌─────────────────────────────────────────────────────────────┐
│ PAGAR COMISIÓN - Luis Pérez                                │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ Resumen de Comisiones                                       │
│ ┌─────────────────────────────────────────────────────┐   │
│ │ Comisión Acumulada:    $8,450.00                   │   │
│ │ Comisión Pagada:       $2,100.00                   │   │
│ │ Comisión Pendiente:    $6,350.00                   │   │
│ └─────────────────────────────────────────────────────┘   │
│                                                             │
│ Detalles del Pago                                          │
│ ┌─────────────────────────────────────────────────────┐   │
│ │ Monto a Pagar (USD) *                               │   │
│ │ [$6,350.00] [Pagar Todo] [Pagar Parcial]           │   │
│ │                                                     │   │
│ │ Método de Pago *                                    │   │
│ │ [Efectivo ▼]                                        │   │
│ │                                                     │   │
│ │ Fecha de Pago *                                     │   │
│ │ [2026-03-12]                                        │   │
│ │                                                     │   │
│ │ Referencia / Comprobante                            │   │
│ │ [________________]                                  │   │
│ │                                                     │   │
│ │ Observación                                         │   │
│ │ [________________________________]                  │   │
│ └─────────────────────────────────────────────────────┘   │
│                                                             │
│ [Cancelar] [Confirmar Pago]                                │
└─────────────────────────────────────────────────────────────┘
```

**Validaciones**:
- Monto no puede exceder comisión pendiente
- Monto mínimo: $1.00
- Método de pago requerido
- Fecha requerida
- Confirmación doble para montos > $1,000

**Después del Pago**:
- Registro automático en auditoría
- Actualización de comisión pagada
- Notificación al cajero (si aplica)
- Generación de comprobante (opcional)

---

## 6. DISEÑO DEL MÓDULO DE JUGADORES

### 6.1 Vista Principal: Lista de Jugadores

#### KPIs Superiores

1. **Total Jugadores**: 1,234 (1,100 activos, 134 bloqueados)
2. **Jugadores Activos Hoy**: 456
3. **Total Jugado Hoy**: "$12,450.00"
4. **Total Ganado Hoy**: "$3,200.00"
5. **Saldo Total**: "$45,670.00"
6. **Tickets Emitidos Hoy**: 234

#### Estructura de Tabla

**Columnas**:
- Estado (frozen)
- Nombre (frozen)
- Teléfono
- Usuario
- Cajero Asociado
- Fecha Registro
- Total Jugado
- Total Ganado
- Tickets Emitidos
- Última Jugada
- Último Acceso
- Balance
- Acciones

#### Filtros Avanzados

```typescript
interface FiltrosJugadores {
  estado: 'todos' | 'activo' | 'bloqueado' | 'suspendido';
  cajero: string; // ID del cajero
  fechaRegistroDesde: string;
  fechaRegistroHasta: string;
  totalJugadoMinimo: number;
  totalJugadoMaximo: number;
  totalGanadoMinimo: number;
  totalGanadoMaximo: number;
  nivelActividad: 'alto' | 'medio' | 'bajo' | 'inactivo';
  esGanadorFrecuente: boolean;
  busqueda: string; // Nombre, teléfono, usuario
}
```

### 6.2 Perfil del Jugador

#### Tabs del Perfil

1. **Resumen**
   - Información personal
   - Métricas clave
   - Gráficos de actividad
   - Timeline reciente

2. **Jugadas**
   - Lista completa de jugadas
   - Filtros avanzados
   - Exportación

3. **Tickets**
   - Lista de tickets
   - Estados
   - Premios

4. **Premios**
   - Premios ganados
   - Premios pagados
   - Premios pendientes

5. **Pagos**
   - Recargas
   - Retiros
   - Ajustes

6. **Auditoría**
   - Timeline completa
   - Acciones del jugador
   - Acciones sobre el jugador

7. **Seguridad**
   - Sesiones activas
   - Historial de accesos
   - Cambios de contraseña
   - Dispositivos

#### Timeline del Jugador

Vista cronológica con formato:
```
2026-03-12 14:30:25
💰 Recarga de $500.00
   Por: Luis Pérez (Cajero)
   Balance: $500.00 → $1,000.00

2026-03-12 15:45:10
🎫 Ticket T-001234 creado
   Quiniela 25 - RD$100
   Lotería: Nacional
   Balance: $1,000.00 → $900.00

2026-03-12 16:00:00
🎁 Premio ganado
   Ticket T-001234
   Monto: $5,000.00
   Balance: $900.00 → $5,900.00
```

---

## 7. DISEÑO DEL MÓDULO DE AUDITORÍA

### 7.1 Vista Principal: Auditoría General

#### Filtros Potentes

```typescript
interface FiltrosAuditoria {
  usuario: string; // ID del usuario
  rol: 'todos' | 'admin' | 'supervisor' | 'cajero';
  modulo: 'todos' | 'jugadores' | 'cajeros' | 'tickets' | 'financiero' | 'configuracion';
  accion: string; // Tipo de acción
  entidadAfectada: string; // ID de entidad
  fechaDesde: string;
  fechaHasta: string;
  horaDesde: string;
  horaHasta: string;
  montoMinimo: number;
  montoMaximo: number;
  resultado: 'todos' | 'exitoso' | 'fallido';
  eventosSospechosos: boolean;
  ipAddress: string;
  busqueda: string; // Búsqueda libre
}
```

#### Estructura de Tabla

**Columnas**:
- Timestamp
- Usuario
- Rol
- Módulo
- Acción
- Entidad Afectada
- Detalles
- Antes/Después
- Monto
- IP
- Resultado
- Acciones

#### Tipos de Eventos

**Autenticación**:
- login
- logout
- login_fallido
- cambio_password
- reset_password

**Jugadores**:
- crear_jugador
- editar_jugador
- bloquear_jugador
- desbloquear_jugador
- suspender_jugador
- ajustar_saldo

**Cajeros**:
- crear_cajero
- editar_cajero
- cambiar_comision
- pagar_comision
- suspender_cajero
- bloquear_cajero

**Tickets**:
- crear_ticket
- anular_ticket
- validar_premio
- marcar_perdedor
- pagar_premio

**Financiero**:
- recarga
- retiro
- ajuste_manual
- conciliacion
- liquidacion

**Configuración**:
- cambiar_limite
- cambiar_multiplicador
- cambiar_horario
- cambiar_permiso

### 7.2 Vista: Auditoría por Cajero

Timeline dedicada mostrando:
- Todas las acciones del cajero
- Filtros por tipo de acción
- Agrupación por fecha
- Exportación específica

### 7.3 Vista: Auditoría por Jugador

Timeline dedicada mostrando:
- Acciones del jugador
- Acciones sobre el jugador
- Cambios de estado
- Movimientos financieros

### 7.4 Vista: Diferencias Visuales (Diff View)

Para eventos de edición, mostrar:
```
┌─────────────────────────────────────────────────────────┐
│ Edición de Cajero - Luis Pérez                          │
├─────────────────────────────────────────────────────────┤
│ Campo          │ Antes        │ Después                 │
├────────────────┼──────────────┼─────────────────────────┤
│ Comisión %     │ 5%           │ 6%                     │
│ Estado         │ Activo       │ Activo                  │
│ Teléfono       │ 8091234567   │ 8091234568              │
└────────────────┴──────────────┴─────────────────────────┘
```

---

## 8. DISEÑO DEL MÓDULO FINANCIERO

### 8.1 Vista Principal: Resumen Financiero

#### KPIs Financieros

1. **Ventas Brutas**
   - Hoy: $45,230.00
   - Semana: $312,450.00
   - Mes: $1,234,560.00

2. **Premios Pagados**
   - Hoy: $12,450.00
   - Semana: $89,230.00
   - Mes: $345,670.00

3. **Premios Pendientes**
   - Total: $23,450.00
   - Urgentes: $5,600.00

4. **Comisiones Acumuladas**
   - Total: $8,450.00
   - Pagadas: $2,100.00
   - Pendientes: $6,350.00

5. **Ganancia Neta**
   - Hoy: $32,780.00
   - Semana: $223,220.00
   - Mes: $888,890.00

6. **Margen Operativo**
   - Hoy: 72.5%
   - Semana: 71.4%
   - Mes: 72.0%

#### Secciones

**Ingresos**:
- Ventas por día
- Ventas por cajero
- Ventas por lotería
- Gráfico de tendencia

**Egresos**:
- Premios pagados
- Comisiones pagadas
- Ajustes manuales
- Gráfico de tendencia

**Conciliación**:
- Estado de caja diario
- Diferencias encontradas
- Ajustes realizados
- Historial de conciliaciones

**Liquidaciones**:
- Liquidaciones por cajero
- Balances pendientes
- Pagos realizados
- Historial completo

---

## 9. DISEÑO DEL CONTROL DE RIESGO

### 9.1 Vista Principal: Límites y Exposición

#### Configuración de Límites

**Límites por Tipo**:
- Límite por número (quiniela)
- Límite por palé
- Límite por tripleta
- Límite por super palé

**Límites por Entidad**:
- Límite por jugador (diario/mensual)
- Límite por cajero (diario/mensual)
- Límite por lotería

**Límites Temporales**:
- Límite por horario
- Límite por día de semana

#### Dashboard de Riesgo

**Números con Mayor Exposición**:
Tabla con:
- Número
- Monto Vendido
- Pago Potencial
- % del Límite
- Estado (Normal/Atención/Crítico)
- Acción (Bloquear/Ver Detalle)

**Alertas de Riesgo**:
- Números cerca del límite (80%+)
- Números sobrevendidos
- Jugadores de alto volumen
- Cajeros con concentración

**Gráficos**:
- Distribución de exposición
- Tendencias de riesgo
- Heatmap de números más vendidos

---

## 10. DISEÑO DEL MÓDULO DE RESULTADOS

### 10.1 Vista Principal: Cargar Resultados

#### Formulario de Carga

```
┌─────────────────────────────────────────────────────────────┐
│ CARGAR RESULTADOS                                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ Lotería *                                                  │
│ [Nacional ▼]                                               │
│                                                             │
│ Sorteo *                                                   │
│ [1:00 PM ▼]                                                │
│                                                             │
│ Fecha del Sorteo *                                         │
│ [2026-03-12]                                               │
│                                                             │
│ Resultados *                                                │
│ ┌─────────────────────────────────────────────────────┐   │
│ │ 1er Premio:  [25]                                  │   │
│ │ 2do Premio:  [30]                                  │   │
│ │ 3er Premio:  [12]                                  │   │
│ │                                                     │   │
│ │ Para Palé:                                         │   │
│ │ Primer Número:  [25]                               │   │
│ │ Segundo Número: [30]                               │   │
│ └─────────────────────────────────────────────────────┘   │
│                                                             │
│ Observación                                                │
│ [________________________________]                         │
│                                                             │
│ [Cancelar] [Validar Resultados] [Cargar y Procesar]        │
└─────────────────────────────────────────────────────────────┘
```

#### Procesamiento Automático

Al cargar resultados:
1. Validar formato
2. Calcular tickets ganadores
3. Mostrar preview de impacto:
   - Tickets ganadores encontrados
   - Monto total de premios
   - Jugadores afectados
4. Confirmar procesamiento
5. Marcar tickets como ganadores
6. Generar movimientos de premio
7. Actualizar saldos
8. Registrar en auditoría
9. Enviar notificaciones (si aplica)

#### Historial de Resultados

Tabla con:
- Lotería
- Sorteo
- Fecha
- Resultados
- Tickets ganadores
- Monto total de premios
- Usuario que cargó
- Estado
- Acciones

---

## 11. COMPONENTES REUTILIZABLES SUGERIDOS

### 11.1 Componentes de UI Base

```typescript
// Componentes de shadcn/ui recomendados
- Button
- Input
- Select
- Table (TanStack Table)
- Dialog
- Drawer
- Tabs
- Badge
- Card
- Alert
- Tooltip
- Popover
- DropdownMenu
- DatePicker
- Skeleton
```

### 11.2 Componentes de Negocio

```typescript
// Componentes específicos del dominio
- KPICard
- StatsCard
- ActivityFeed
- Timeline
- RiskIndicator
- StatusBadge
- AmountDisplay
- DateRangePicker
- AdvancedFilters
- DataTable
- ExportButton
- AuditLogViewer
- DiffViewer
- PaymentModal
- ConfirmationDialog
```

### 11.3 Hooks Personalizados

```typescript
// Hooks de negocio
- useCajeros()
- useJugadores()
- useTickets()
- useAuditoria()
- useRiesgo()
- useFinanciero()
- useReportes()
- usePermissions()
- useRealTime()
```

---

## 12. ESTRUCTURA DE CARPETAS SUGERIDA

```
src/
├── app/                    # Next.js App Router
│   ├── (admin)/
│   │   ├── dashboard/
│   │   ├── jugadores/
│   │   ├── cajeros/
│   │   ├── tickets/
│   │   ├── reportes/
│   │   ├── financiero/
│   │   ├── auditoria/
│   │   ├── riesgo/
│   │   ├── resultados/
│   │   └── configuracion/
│   └── layout.tsx
├── components/
│   ├── admin/
│   │   ├── layout/
│   │   ├── dashboard/
│   │   ├── tables/
│   │   ├── forms/
│   │   ├── modals/
│   │   └── widgets/
│   └── ui/                 # shadcn/ui
├── lib/
│   ├── api/
│   ├── hooks/
│   ├── utils/
│   └── types/
├── store/                  # Zustand
└── styles/
```

---

## 13. ESTADOS Y ERRORES

### 13.1 Estados Vacíos

**Sin Datos**:
```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│              [Icono grande]                             │
│                                                         │
│         No hay cajeros registrados                      │
│                                                         │
│    Los cajeros aparecerán aquí cuando se creen         │
│                                                         │
│              [Crear Primer Cajero]                      │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

**Sin Resultados de Búsqueda**:
```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│              [Icono de búsqueda]                         │
│                                                         │
│      No se encontraron resultados                       │
│                                                         │
│    Intenta ajustar los filtros de búsqueda             │
│                                                         │
│              [Limpiar Filtros]                          │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### 13.2 Estados de Carga

**Skeleton Loaders**:
- Para tablas: Filas fantasma con animación
- Para cards: Rectángulos con shimmer
- Para gráficos: Placeholder con animación

### 13.3 Estados de Error

**Error de Carga**:
```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│              [Icono de error]                           │
│                                                         │
│      Error al cargar los datos                          │
│                                                         │
│    Por favor, intenta nuevamente                       │
│                                                         │
│              [Reintentar]                               │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## 14. DUMMY DATA REALISTA

### 14.1 Estructura de Datos de Ejemplo

```typescript
// Ejemplo de cajero completo
{
  id: "c1",
  nombre: "Luis Pérez",
  usuario: "luis.perez",
  telefono: "8095849217",
  email: "luis.perez@banca.com",
  rol: "cajero",
  estado: "activo",
  porcentajeComision: 6,
  comisionAcumulada: 845000, // en puntos (centavos)
  comisionPagada: 210000,
  fechaCreacion: "2025-01-15",
  ultimoAcceso: "2026-03-12T15:30:00Z",
  jugadoresAsociados: 45,
  ticketsHoy: 23,
  vendidoHoy: 523000,
  vendidoSemana: 3450000,
  vendidoMes: 12345000,
  premiosPagados: 890000,
  balanceEntregar: 635000,
  alertas: []
}
```

---

## 15. PRÓXIMOS PASOS DE IMPLEMENTACIÓN

### Fase 1: Fundación (Semana 1-2)
1. Configurar Next.js + TypeScript + Tailwind
2. Instalar shadcn/ui y dependencias
3. Crear layout base (Sidebar + Header)
4. Implementar sistema de rutas
5. Crear componentes base reutilizables

### Fase 2: Dashboard (Semana 3)
1. Dashboard operativo con KPIs
2. Widgets de actividad
3. Gráficos básicos
4. Integración de datos reales

### Fase 3: Módulos Core (Semana 4-6)
1. Rediseñar módulo de Cajeros
2. Mejorar módulo de Jugadores
3. Optimizar módulo de Tickets
4. Implementar Nueva Venta mejorada

### Fase 4: Módulos Avanzados (Semana 7-9)
1. Módulo de Auditoría profunda
2. Módulo Financiero completo
3. Módulo de Reportes avanzado
4. Control de Riesgo

### Fase 5: Pulido (Semana 10-11)
1. Optimizaciones de performance
2. Mejoras de UX
3. Testing
4. Documentación

---

**FIN DEL DOCUMENTO - PARTE 1**

*Continuará con detalles de implementación técnica, código de ejemplo, y especificaciones de componentes...*
