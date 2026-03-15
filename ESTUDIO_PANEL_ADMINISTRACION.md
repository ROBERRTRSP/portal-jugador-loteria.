# ESTUDIO: PANEL DE ADMINISTRACIÓN - SISTEMA DE LOTERÍA

## 📋 ÍNDICE

1. [Resumen Ejecutivo](#resumen-ejecutivo)
2. [Análisis del Estado Actual](#análisis-del-estado-actual)
3. [Arquitectura Propuesta](#arquitectura-propuesta)
4. [Sistema de Roles y Permisos](#sistema-de-roles-y-permisos)
5. [Estructura de Carpetas](#estructura-de-carpetas)
6. [Funcionalidades Detalladas](#funcionalidades-detalladas)
7. [Componentes y Páginas](#componentes-y-páginas)
8. [Contextos y Estado](#contextos-y-estado)
9. [Rutas y Navegación](#rutas-y-navegación)
10. [Integración con Paneles Existentes](#integración-con-paneles-existentes)
11. [Base de Datos y API](#base-de-datos-y-api)
12. [Seguridad](#seguridad)
13. [Plan de Implementación](#plan-de-implementación)
14. [Consideraciones Técnicas](#consideraciones-técnicas)

---

## 1. RESUMEN EJECUTIVO

### Objetivo
Crear un panel de administración centralizado que permita controlar y gestionar toda la aplicación, incluyendo:
- Portal de Jugadores
- Panel de Cajeros
- Configuración del sistema
- Reportes y análisis
- Auditoría y trazabilidad

### Alcance
El panel de administración será un sistema completo que incluye:
- Gestión de usuarios (jugadores, cajeros, administradores)
- Gestión de loterías y sorteos
- Control de tickets y transacciones
- Reportes financieros y estadísticos
- Configuración de límites y reglas
- Auditoría completa del sistema

### Tecnologías Base
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS
- React Router DOM
- Context API (para estado global)

---

## 2. ANÁLISIS DEL ESTADO ACTUAL

### 2.1 Estructura Existente

#### Portal de Jugadores (`/`)
- **Rutas:**
  - `/login` - Login de jugadores
  - `/dashboard` - Dashboard del jugador
  - `/apostar` - Crear nueva apuesta
  - `/tickets` - Lista de tickets
  - `/tickets/:id` - Detalle de ticket
  - `/movimientos` - Historial de movimientos
  - `/perfil` - Perfil del jugador
  - `/resultados` - Resultados de sorteos
  - `/recargar` - Solicitar recarga

- **Contextos:**
  - `AuthContext` - Autenticación de jugadores
  - `DataContext` - Datos de tickets y movimientos

#### Panel de Cajeros (`/cajero`)
- **Rutas:**
  - `/cajero/login` - Login de cajeros
  - `/cajero/dashboard` - Dashboard del cajero
  - `/cajero/jugadores` - Gestión de jugadores
  - `/cajero/recargar` - Procesar recargas
  - `/cajero/venta` - Panel de venta
  - `/cajero/transacciones` - Historial de transacciones
  - `/cajero/reportes` - Reportes del cajero

- **Contextos:**
  - `CajeroAuthContext` - Autenticación de cajeros
  - `CajeroDataContext` - Datos del cajero

### 2.2 Tipos de Datos Existentes

Ya definidos en `src/types/index.ts`:
- `Jugador`
- `Cajero` (con rol: 'cajero' | 'supervisor' | 'admin')
- `Lotería`
- `Sorteo`
- `Ticket`
- `Movimiento`
- `Banca`
- `ResumenVenta`
- `CierreVenta`

### 2.3 Puntos de Integración

1. **Autenticación:** Sistema separado para cada tipo de usuario
2. **Datos:** Contextos separados por tipo de usuario
3. **Rutas:** Prefijos diferentes (`/` para jugadores, `/cajero` para cajeros)
4. **Layouts:** Componentes separados (`Layout.tsx` y `CajeroLayout.tsx`)

---

## 3. ARQUITECTURA PROPUESTA

### 3.1 Visión General

```
┌─────────────────────────────────────────────────────────┐
│              PANEL DE ADMINISTRACIÓN                   │
│                  (/admin)                               │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │  Dashboard   │  │  Usuarios    │  │  Configuración│ │
│  │  Admin       │  │  (Jugadores, │  │  (Loterías,   │ │
│  │              │  │   Cajeros)   │  │   Sorteos)    │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
│                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │  Tickets     │  │  Reportes    │  │  Auditoría   │ │
│  │  (Todos)     │  │  Financieros │  │  y Logs      │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
│                                                         │
│  ┌──────────────┐  ┌──────────────┐                    │
│  │  Control     │  │  Bancas y    │                    │
│  │  Financiero  │  │  Sucursales  │                    │
│  └──────────────┘  └──────────────┘                    │
│                                                         │
└─────────────────────────────────────────────────────────┘
         │                    │                    │
         ▼                    ▼                    ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│  Portal      │    │  Panel       │    │  Backend API │
│  Jugadores   │    │  Cajeros     │    │  (Futuro)    │
└──────────────┘    └──────────────┘    └──────────────┘
```

### 3.2 Principios de Diseño

1. **Separación de Responsabilidades:** Panel admin independiente pero integrado
2. **Reutilización:** Compartir componentes comunes cuando sea posible
3. **Escalabilidad:** Estructura que permita agregar funcionalidades fácilmente
4. **Seguridad:** Control de acceso estricto basado en roles
5. **Consistencia:** Mismo diseño visual que los paneles existentes

---

## 4. SISTEMA DE ROLES Y PERMISOS

### 4.1 Roles Definidos

```typescript
type RolAdmin = 'super_admin' | 'admin' | 'supervisor' | 'auditor';

interface Admin {
  id: string;
  nombre: string;
  usuario: string;
  email: string;
  rol: RolAdmin;
  estado: 'activo' | 'inactivo';
  permisos: Permiso[];
  fechaCreacion: string;
  ultimoAcceso?: string;
}
```

### 4.2 Matriz de Permisos

| Funcionalidad | Super Admin | Admin | Supervisor | Auditor |
|--------------|-------------|-------|------------|---------|
| **Gestión de Usuarios** |
| Crear/Editar Jugadores | ✅ | ✅ | ✅ | ❌ |
| Bloquear Jugadores | ✅ | ✅ | ✅ | ❌ |
| Crear/Editar Cajeros | ✅ | ✅ | ❌ | ❌ |
| Crear/Editar Admins | ✅ | ❌ | ❌ | ❌ |
| **Gestión de Loterías** |
| Crear/Editar Loterías | ✅ | ✅ | ❌ | ❌ |
| Activar/Desactivar | ✅ | ✅ | ❌ | ❌ |
| **Gestión de Sorteos** |
| Crear/Editar Sorteos | ✅ | ✅ | ✅ | ❌ |
| Cambiar Horarios | ✅ | ✅ | ❌ | ❌ |
| **Gestión de Tickets** |
| Ver Todos los Tickets | ✅ | ✅ | ✅ | ✅ |
| Cancelar Tickets | ✅ | ✅ | ✅ | ❌ |
| Validar Ganadores | ✅ | ✅ | ✅ | ❌ |
| **Control Financiero** |
| Ver Reportes | ✅ | ✅ | ✅ | ✅ |
| Ajustar Saldos | ✅ | ✅ | ❌ | ❌ |
| Conciliación | ✅ | ✅ | ✅ | ❌ |
| **Configuración** |
| Límites Globales | ✅ | ✅ | ❌ | ❌ |
| Horarios y Reglas | ✅ | ✅ | ❌ | ❌ |
| **Auditoría** |
| Ver Logs | ✅ | ✅ | ✅ | ✅ |
| Exportar Datos | ✅ | ✅ | ✅ | ✅ |
| **Bancas** |
| Crear/Editar Bancas | ✅ | ✅ | ❌ | ❌ |
| Asignar Cajeros | ✅ | ✅ | ✅ | ❌ |

### 4.3 Tipos de Permisos

```typescript
type TipoPermiso = 
  | 'usuarios.crear'
  | 'usuarios.editar'
  | 'usuarios.eliminar'
  | 'usuarios.bloquear'
  | 'loterias.crear'
  | 'loterias.editar'
  | 'loterias.eliminar'
  | 'sorteos.crear'
  | 'sorteos.editar'
  | 'tickets.ver'
  | 'tickets.cancelar'
  | 'tickets.validar'
  | 'reportes.ver'
  | 'reportes.exportar'
  | 'financiero.ajustar'
  | 'financiero.conciliar'
  | 'configuracion.editar'
  | 'auditoria.ver'
  | 'bancas.crear'
  | 'bancas.editar';

interface Permiso {
  tipo: TipoPermiso;
  nombre: string;
  descripcion: string;
}
```

---

## 5. ESTRUCTURA DE CARPETAS

### 5.1 Estructura Propuesta

```
src/
├── pages/
│   ├── admin/                          # Nuevas páginas admin
│   │   ├── AdminLogin.tsx              # Login de administradores
│   │   ├── AdminDashboard.tsx          # Dashboard principal
│   │   ├── usuarios/
│   │   │   ├── AdminJugadores.tsx      # Lista de jugadores
│   │   │   ├── AdminJugadorDetalle.tsx # Detalle de jugador
│   │   │   ├── AdminCajeros.tsx        # Lista de cajeros
│   │   │   ├── AdminCajeroDetalle.tsx  # Detalle de cajero
│   │   │   └── AdminAdmins.tsx         # Gestión de admins
│   │   ├── loterias/
│   │   │   ├── AdminLoterias.tsx       # Lista de loterías
│   │   │   ├── AdminLoteriaForm.tsx    # Crear/Editar lotería
│   │   │   └── AdminSorteos.tsx         # Gestión de sorteos
│   │   ├── tickets/
│   │   │   ├── AdminTickets.tsx         # Lista de todos los tickets
│   │   │   └── AdminTicketDetalle.tsx  # Detalle completo
│   │   ├── reportes/
│   │   │   ├── AdminReportes.tsx        # Dashboard de reportes
│   │   │   ├── AdminReporteVentas.tsx   # Reporte de ventas
│   │   │   ├── AdminReporteFinanciero.tsx # Reporte financiero
│   │   │   └── AdminReporteJugadores.tsx # Reporte de jugadores
│   │   ├── configuracion/
│   │   │   ├── AdminConfiguracion.tsx   # Configuración general
│   │   │   ├── AdminLimites.tsx         # Gestión de límites
│   │   │   └── AdminHorarios.tsx        # Gestión de horarios
│   │   ├── auditoria/
│   │   │   ├── AdminAuditoria.tsx       # Logs de auditoría
│   │   │   └── AdminAuditoriaDetalle.tsx # Detalle de evento
│   │   └── bancas/
│   │       ├── AdminBancas.tsx          # Lista de bancas
│   │       └── AdminBancaDetalle.tsx    # Detalle de banca
│   │
│   ├── Login.tsx                        # Existente - Jugadores
│   ├── Dashboard.tsx                    # Existente - Jugadores
│   ├── cajero/                          # Existente - Cajeros
│   │   └── ...
│
├── components/
│   ├── admin/                           # Componentes específicos admin
│   │   ├── AdminLayout.tsx              # Layout del panel admin
│   │   ├── AdminSidebar.tsx             # Barra lateral de navegación
│   │   ├── AdminHeader.tsx              # Encabezado con usuario y logout
│   │   ├── AdminStatsCard.tsx           # Tarjeta de estadísticas
│   │   ├── AdminTable.tsx               # Tabla reutilizable
│   │   ├── AdminFilters.tsx             # Filtros reutilizables
│   │   ├── AdminPagination.tsx           # Paginación
│   │   ├── AdminModal.tsx               # Modal reutilizable
│   │   ├── AdminConfirmDialog.tsx       # Diálogo de confirmación
│   │   ├── charts/
│   │   │   ├── SalesChart.tsx           # Gráfico de ventas
│   │   │   ├── UsersChart.tsx          # Gráfico de usuarios
│   │   │   └── TicketsChart.tsx         # Gráfico de tickets
│   │   └── forms/
│   │       ├── JugadorForm.tsx          # Formulario de jugador
│   │       ├── CajeroForm.tsx           # Formulario de cajero
│   │       ├── LoteriaForm.tsx          # Formulario de lotería
│   │       └── SorteoForm.tsx           # Formulario de sorteo
│   │
│   ├── Layout.tsx                        # Existente - Jugadores
│   ├── cajero/
│   │   └── CajeroLayout.tsx              # Existente - Cajeros
│   └── bet/                              # Existente - Componentes de apuesta
│       └── ...
│
├── context/
│   ├── AdminAuthContext.tsx              # Nuevo - Autenticación admin
│   ├── AdminDataContext.tsx              # Nuevo - Datos admin
│   ├── AuthContext.tsx                   # Existente - Jugadores
│   ├── CajeroAuthContext.tsx             # Existente - Cajeros
│   ├── DataContext.tsx                   # Existente - Jugadores
│   └── CajeroDataContext.tsx             # Existente - Cajeros
│
├── types/
│   └── index.ts                          # Extender con tipos admin
│
├── hooks/
│   ├── useAdminAuth.ts                   # Hook para autenticación admin
│   ├── useAdminData.ts                   # Hook para datos admin
│   ├── usePermissions.ts                 # Hook para verificar permisos
│   └── useAudit.ts                       # Hook para auditoría
│
├── utils/
│   ├── permissions.ts                    # Utilidades de permisos
│   ├── formatters.ts                     # Formateo de datos
│   ├── validators.ts                     # Validaciones
│   └── export.ts                         # Exportación de datos
│
└── App.tsx                               # Extender con rutas admin
```

---

## 6. FUNCIONALIDADES DETALLADAS

### 6.1 Dashboard Administrativo

**Objetivo:** Vista general del estado del sistema

**Métricas Principales:**
- Total de jugadores activos/bloqueados
- Total de cajeros activos
- Tickets del día/semana/mes
- Ventas totales del día/semana/mes
- Recargas procesadas
- Premios pagados
- Balance general
- Tickets pendientes de validación

**Gráficos:**
- Ventas por día (últimos 7 días)
- Ventas por lotería
- Top 10 jugadores por volumen
- Tickets por estado
- Recargas vs Apuestas

**Acciones Rápidas:**
- Ver tickets pendientes
- Validar tickets ganadores
- Crear nuevo jugador
- Crear nuevo cajero
- Generar reporte del día

### 6.2 Gestión de Usuarios

#### 6.2.1 Gestión de Jugadores

**Funcionalidades:**
- Listar todos los jugadores (con filtros y búsqueda)
- Crear nuevo jugador
- Editar información del jugador
- Bloquear/Desbloquear jugador
- Ver historial completo del jugador:
  - Todos los tickets
  - Todos los movimientos
  - Estadísticas de apuestas
- Ajustar saldo manualmente (con razón y auditoría)
- Establecer límites personalizados
- Ver tickets activos del jugador
- Exportar datos del jugador

**Filtros:**
- Por estado (activo/bloqueado)
- Por banca
- Por rango de saldo
- Por fecha de creación
- Por actividad (últimos X días)

**Campos del Formulario:**
- Nombre completo
- Usuario (único)
- Teléfono
- Email (opcional)
- Banca asignada
- Estado inicial
- Saldo inicial
- Límites personalizados

#### 6.2.2 Gestión de Cajeros

**Funcionalidades:**
- Listar todos los cajeros
- Crear nuevo cajero
- Editar información del cajero
- Activar/Desactivar cajero
- Asignar a banca
- Configurar porcentaje de comisión
- Ver estadísticas del cajero:
  - Recargas procesadas
  - Comisión acumulada
  - Tickets vendidos
  - Actividad por día
- Ver historial de transacciones
- Resetear contraseña

**Campos del Formulario:**
- Nombre completo
- Usuario (único)
- Contraseña
- Teléfono
- Email
- Rol (cajero/supervisor)
- Banca asignada
- Porcentaje de comisión
- Estado inicial

#### 6.2.3 Gestión de Administradores

**Funcionalidades:**
- Listar todos los administradores
- Crear nuevo administrador
- Editar información
- Asignar permisos
- Activar/Desactivar
- Ver historial de actividad
- Cambiar contraseña

**Seguridad:**
- Solo Super Admin puede crear/editar admins
- Logs de todas las acciones sobre admins
- Doble autenticación para cambios críticos

### 6.3 Gestión de Loterías

**Funcionalidades:**
- Listar todas las loterías
- Crear nueva lotería
- Editar lotería existente
- Activar/Desactivar lotería
- Configurar color distintivo
- Establecer tipos de apuesta permitidos
- Configurar límites por lotería:
  - Monto mínimo/máximo por apuesta
  - Límite diario por jugador
  - Límite total por sorteo
- Ver estadísticas:
  - Tickets vendidos
  - Ventas totales
  - Sorteos activos

**Campos del Formulario:**
- Nombre
- Código único
- Color (selector de color)
- Estado (activa/inactiva)
- Tipos de apuesta permitidos (checkboxes)
- Límites configurables

### 6.4 Gestión de Sorteos

**Funcionalidades:**
- Listar todos los sorteos (filtrados por lotería)
- Crear nuevo sorteo
- Editar sorteo existente
- Activar/Desactivar sorteo
- Cambiar fecha/hora (con validación)
- Configurar tiempo de cierre (minutos antes)
- Ver tickets del sorteo
- Ver resultados del sorteo
- Validar tickets ganadores

**Campos del Formulario:**
- Lotería (selector)
- Nombre del sorteo
- Fecha
- Hora
- Minutos antes del cierre
- Estado (activo/inactivo)

**Validaciones:**
- No permitir editar sorteos ya cerrados
- Validar que no haya conflictos de horarios
- Notificar si hay tickets pendientes

### 6.5 Gestión de Tickets

**Funcionalidades:**
- Ver todos los tickets del sistema
- Filtrar por:
  - Jugador
  - Cajero (si aplica)
  - Lotería
  - Sorteo
  - Estado
  - Fecha
  - Rango de monto
- Buscar por número de ticket
- Ver detalle completo del ticket
- Cancelar ticket (con razón obligatoria)
- Validar ticket ganador
- Marcar como pagado
- Exportar lista de tickets

**Vista de Detalle:**
- Información completa del ticket
- Todas las jugadas
- Información del jugador
- Historial de cambios de estado
- Botones de acción según permisos

### 6.6 Control Financiero

**Funcionalidades:**
- Dashboard financiero con métricas clave
- Reportes por período:
  - Diario
  - Semanal
  - Mensual
  - Personalizado
- Conciliación diaria:
  - Balance inicial vs final
  - Ventas vs recargas
  - Premios pagados
  - Descuadres detectados
- Ajustes de saldo:
  - Por jugador
  - Por banca
  - Con razón y auditoría
- Exportar reportes a Excel/PDF

**Métricas:**
- Ventas totales
- Recargas totales
- Premios pagados
- Comisiones pagadas
- Balance neto
- Tickets pendientes (valor)
- Tickets ganadores pendientes de pago

### 6.7 Reportes

#### 6.7.1 Reporte de Ventas

**Filtros:**
- Período (día/semana/mes/personalizado)
- Lotería
- Sorteo
- Cajero
- Banca

**Datos:**
- Total de tickets vendidos
- Monto total vendido
- Promedio por ticket
- Ticket más alto/más bajo
- Distribución por tipo de apuesta
- Distribución por lotería
- Gráficos de tendencias

#### 6.7.2 Reporte Financiero

**Datos:**
- Balance inicial
- Ingresos (recargas)
- Egresos (apuestas, premios)
- Balance final
- Comisiones
- Descuadres
- Conciliación

#### 6.7.3 Reporte de Jugadores

**Datos:**
- Total de jugadores activos
- Nuevos jugadores en período
- Jugadores bloqueados
- Top jugadores por volumen
- Jugadores por banca
- Estadísticas de actividad

#### 6.7.4 Reporte de Cajeros

**Datos:**
- Recargas procesadas por cajero
- Comisiones ganadas
- Tickets vendidos
- Actividad por día
- Comparativa entre cajeros

### 6.8 Configuración del Sistema

#### 6.8.1 Límites Globales

**Configuraciones:**
- Monto mínimo/máximo por apuesta (global)
- Límite diario por jugador (global)
- Límite por tipo de apuesta
- Límites por lotería (heredados o personalizados)
- Límites por jugador (personalizados)

#### 6.8.2 Horarios y Reglas

**Configuraciones:**
- Horarios de operación
- Días hábiles
- Feriados
- Reglas especiales por fecha
- Tiempo de cierre estándar (minutos antes)

### 6.9 Auditoría

**Funcionalidades:**
- Ver todos los logs del sistema
- Filtrar por:
  - Usuario (quién hizo la acción)
  - Tipo de acción
  - Entidad afectada
  - Fecha
- Ver detalle de cada evento:
  - Usuario
  - Acción
  - Entidad
  - Cambios realizados (antes/después)
  - Fecha y hora
  - IP de origen
- Exportar logs
- Buscar en logs

**Eventos Auditados:**
- Creación/edición/eliminación de usuarios
- Cambios de estado (bloqueos, activaciones)
- Ajustes de saldo
- Cancelación de tickets
- Cambios en configuración
- Cambios en loterías/sorteos
- Accesos al sistema
- Cambios de permisos

### 6.10 Gestión de Bancas

**Funcionalidades:**
- Listar todas las bancas
- Crear nueva banca
- Editar información de banca
- Activar/Desactivar banca
- Asignar cajeros a banca
- Ver estadísticas de banca:
  - Jugadores asignados
  - Ventas totales
  - Recargas procesadas
  - Balance
- Ver reportes por banca

**Campos del Formulario:**
- Nombre
- Código único
- Dirección
- Teléfono
- Estado
- Porcentaje de comisión

---

## 7. COMPONENTES Y PÁGINAS

### 7.1 Componentes Principales

#### AdminLayout.tsx
Layout principal del panel admin con sidebar y header.

```typescript
interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  // Sidebar con navegación
  // Header con usuario y logout
  // Contenido principal
}
```

#### AdminSidebar.tsx
Barra lateral de navegación con menú colapsable.

**Secciones:**
- Dashboard
- Usuarios (Jugadores, Cajeros, Admins)
- Loterías y Sorteos
- Tickets
- Reportes
- Configuración
- Auditoría
- Bancas

#### AdminTable.tsx
Tabla reutilizable con:
- Ordenamiento
- Paginación
- Filtros
- Acciones por fila
- Selección múltiple

#### AdminStatsCard.tsx
Tarjeta de estadísticas con:
- Título
- Valor principal
- Valor secundario (opcional)
- Icono
- Color personalizable
- Acción opcional

### 7.2 Páginas Principales

#### AdminDashboard.tsx
Dashboard principal con:
- Métricas principales (cards)
- Gráficos de ventas
- Lista de tickets pendientes
- Acciones rápidas
- Alertas y notificaciones

#### AdminJugadores.tsx
Lista de jugadores con:
- Tabla con todos los jugadores
- Filtros y búsqueda
- Botón para crear nuevo
- Acciones: Ver, Editar, Bloquear

#### AdminTickets.tsx
Lista de todos los tickets con:
- Tabla completa
- Filtros avanzados
- Búsqueda por número
- Acciones: Ver detalle, Cancelar, Validar

---

## 8. CONTEXTOS Y ESTADO

### 8.1 AdminAuthContext.tsx

```typescript
interface AdminAuthContextType {
  admin: Admin | null;
  login: (usuario: string, contraseña: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  tienePermiso: (permiso: TipoPermiso) => boolean;
  tieneRol: (rol: RolAdmin) => boolean;
}

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Estado del admin autenticado
  // Funciones de login/logout
  // Verificación de permisos
};
```

### 8.2 AdminDataContext.tsx

```typescript
interface AdminDataContextType {
  // Jugadores
  jugadores: Jugador[];
  obtenerJugadores: (filtros?: FiltrosJugadores) => Jugador[];
  crearJugador: (datos: NuevoJugador) => Promise<Jugador>;
  actualizarJugador: (id: string, datos: Partial<Jugador>) => Promise<void>;
  bloquearJugador: (id: string, razon: string) => Promise<void>;
  
  // Cajeros
  cajeros: Cajero[];
  obtenerCajeros: (filtros?: FiltrosCajeros) => Cajero[];
  crearCajero: (datos: NuevoCajero) => Promise<Cajero>;
  actualizarCajero: (id: string, datos: Partial<Cajero>) => Promise<void>;
  
  // Loterías
  loterias: Lotería[];
  crearLoteria: (datos: NuevaLoteria) => Promise<Lotería>;
  actualizarLoteria: (id: string, datos: Partial<Lotería>) => Promise<void>;
  
  // Sorteos
  sorteos: Sorteo[];
  crearSorteo: (datos: NuevoSorteo) => Promise<Sorteo>;
  actualizarSorteo: (id: string, datos: Partial<Sorteo>) => Promise<void>;
  
  // Tickets
  tickets: Ticket[];
  obtenerTickets: (filtros?: FiltrosTickets) => Ticket[];
  cancelarTicket: (id: string, razon: string) => Promise<void>;
  validarTicketGanador: (id: string) => Promise<void>;
  
  // Reportes
  generarReporteVentas: (filtros: FiltrosReporte) => Promise<ReporteVentas>;
  generarReporteFinanciero: (filtros: FiltrosReporte) => Promise<ReporteFinanciero>;
  
  // Estadísticas
  obtenerEstadisticas: () => EstadisticasAdmin;
}
```

---

## 9. RUTAS Y NAVEGACIÓN

### 9.1 Estructura de Rutas

```typescript
// En App.tsx
<Route path="/admin/login" element={<AdminLogin />} />
<Route
  path="/admin"
  element={
    <AdminPrivateRoute>
      <AdminLayout>
        <Routes>
          <Route path="dashboard" element={<AdminDashboard />} />
          
          {/* Usuarios */}
          <Route path="usuarios/jugadores" element={<AdminJugadores />} />
          <Route path="usuarios/jugadores/:id" element={<AdminJugadorDetalle />} />
          <Route path="usuarios/cajeros" element={<AdminCajeros />} />
          <Route path="usuarios/cajeros/:id" element={<AdminCajeroDetalle />} />
          <Route path="usuarios/admins" element={<AdminAdmins />} />
          
          {/* Loterías */}
          <Route path="loterias" element={<AdminLoterias />} />
          <Route path="loterias/nueva" element={<AdminLoteriaForm />} />
          <Route path="loterias/:id/editar" element={<AdminLoteriaForm />} />
          <Route path="loterias/:id/sorteos" element={<AdminSorteos />} />
          
          {/* Tickets */}
          <Route path="tickets" element={<AdminTickets />} />
          <Route path="tickets/:id" element={<AdminTicketDetalle />} />
          
          {/* Reportes */}
          <Route path="reportes" element={<AdminReportes />} />
          <Route path="reportes/ventas" element={<AdminReporteVentas />} />
          <Route path="reportes/financiero" element={<AdminReporteFinanciero />} />
          <Route path="reportes/jugadores" element={<AdminReporteJugadores />} />
          
          {/* Configuración */}
          <Route path="configuracion" element={<AdminConfiguracion />} />
          <Route path="configuracion/limites" element={<AdminLimites />} />
          <Route path="configuracion/horarios" element={<AdminHorarios />} />
          
          {/* Auditoría */}
          <Route path="auditoria" element={<AdminAuditoria />} />
          <Route path="auditoria/:id" element={<AdminAuditoriaDetalle />} />
          
          {/* Bancas */}
          <Route path="bancas" element={<AdminBancas />} />
          <Route path="bancas/:id" element={<AdminBancaDetalle />} />
        </Routes>
      </AdminLayout>
    </AdminPrivateRoute>
  }
/>
```

### 9.2 Componente AdminPrivateRoute

```typescript
const AdminPrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, tieneRol } = useAdminAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" />;
  }
  
  // Verificar que tenga rol de admin
  if (!tieneRol('super_admin') && !tieneRol('admin') && !tieneRol('supervisor') && !tieneRol('auditor')) {
    return <Navigate to="/admin/login" />;
  }
  
  return <>{children}</>;
};
```

---

## 10. INTEGRACIÓN CON PANELES EXISTENTES

### 10.1 Compartir Componentes

**Componentes que se pueden compartir:**
- Formularios de validación
- Componentes de UI (botones, inputs, cards)
- Utilidades de formateo
- Tipos comunes

**Componentes específicos:**
- Layouts (cada panel tiene su propio layout)
- Contextos de autenticación (separados por tipo de usuario)
- Contextos de datos (separados pero pueden compartir lógica)

### 10.2 Flujo de Datos

```
Backend API (Futuro)
        │
        ├─── Portal Jugadores ──── AuthContext + DataContext
        │
        ├─── Panel Cajeros ─────── CajeroAuthContext + CajeroDataContext
        │
        └─── Panel Admin ────────── AdminAuthContext + AdminDataContext
                                    (Puede acceder a datos de ambos)
```

### 10.3 Navegación entre Paneles

- Los paneles son independientes
- Cada uno tiene su propio login
- El admin puede "ver como" otro usuario (funcionalidad futura)
- Links directos desde admin a tickets/jugadores específicos

---

## 11. BASE DE DATOS Y API

### 11.1 Modelos de Datos Necesarios

#### Tabla: admins
```sql
CREATE TABLE admins (
  id UUID PRIMARY KEY,
  nombre VARCHAR(255) NOT NULL,
  usuario VARCHAR(100) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  rol VARCHAR(50) NOT NULL, -- super_admin, admin, supervisor, auditor
  estado VARCHAR(20) NOT NULL, -- activo, inactivo
  permisos JSONB, -- Array de permisos
  fecha_creacion TIMESTAMP DEFAULT NOW(),
  ultimo_acceso TIMESTAMP,
  creado_por UUID REFERENCES admins(id)
);
```

#### Tabla: audit_logs
```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY,
  usuario_id UUID NOT NULL,
  usuario_tipo VARCHAR(50) NOT NULL, -- admin, cajero, jugador
  accion VARCHAR(100) NOT NULL,
  entidad_tipo VARCHAR(100) NOT NULL, -- jugador, ticket, loteria, etc.
  entidad_id UUID,
  cambios_anteriores JSONB,
  cambios_nuevos JSONB,
  ip_address VARCHAR(45),
  user_agent TEXT,
  fecha TIMESTAMP DEFAULT NOW()
);
```

#### Tabla: limites_configuracion
```sql
CREATE TABLE limites_configuracion (
  id UUID PRIMARY KEY,
  tipo VARCHAR(50) NOT NULL, -- global, loteria, jugador, tipo_apuesta
  entidad_id UUID, -- ID de la entidad específica (NULL si es global)
  monto_minimo INTEGER,
  monto_maximo INTEGER,
  limite_diario INTEGER,
  activo BOOLEAN DEFAULT TRUE,
  fecha_creacion TIMESTAMP DEFAULT NOW(),
  creado_por UUID REFERENCES admins(id)
);
```

### 11.2 Endpoints API Necesarios

#### Autenticación
```
POST /api/admin/login
POST /api/admin/logout
GET  /api/admin/me
POST /api/admin/refresh-token
```

#### Usuarios
```
GET    /api/admin/jugadores
GET    /api/admin/jugadores/:id
POST   /api/admin/jugadores
PUT    /api/admin/jugadores/:id
POST   /api/admin/jugadores/:id/bloquear
GET    /api/admin/cajeros
POST   /api/admin/cajeros
PUT    /api/admin/cajeros/:id
GET    /api/admin/admins
POST   /api/admin/admins
PUT    /api/admin/admins/:id
```

#### Loterías y Sorteos
```
GET    /api/admin/loterias
POST   /api/admin/loterias
PUT    /api/admin/loterias/:id
DELETE /api/admin/loterias/:id
GET    /api/admin/sorteos
POST   /api/admin/sorteos
PUT    /api/admin/sorteos/:id
```

#### Tickets
```
GET    /api/admin/tickets
GET    /api/admin/tickets/:id
POST   /api/admin/tickets/:id/cancelar
POST   /api/admin/tickets/:id/validar
```

#### Reportes
```
GET    /api/admin/reportes/ventas
GET    /api/admin/reportes/financiero
GET    /api/admin/reportes/jugadores
GET    /api/admin/reportes/cajeros
GET    /api/admin/reportes/exportar
```

#### Configuración
```
GET    /api/admin/configuracion/limites
PUT    /api/admin/configuracion/limites
GET    /api/admin/configuracion/horarios
PUT    /api/admin/configuracion/horarios
```

#### Auditoría
```
GET    /api/admin/auditoria
GET    /api/admin/auditoria/:id
```

#### Bancas
```
GET    /api/admin/bancas
POST   /api/admin/bancas
PUT    /api/admin/bancas/:id
```

---

## 12. SEGURIDAD

### 12.1 Autenticación

- **JWT Tokens:** Tokens de acceso cortos (15 min) + refresh tokens
- **Hash de Contraseñas:** bcrypt con mínimo 10 rounds
- **Rate Limiting:** Máximo 5 intentos de login por IP cada 15 minutos
- **Sesiones:** Timeout automático después de inactividad
- **2FA:** Opcional para Super Admins (futuro)

### 12.2 Autorización

- **Verificación de Permisos:** En cada endpoint del backend
- **Middleware de Permisos:** Verificar antes de ejecutar acción
- **No confiar en frontend:** Validar todo en backend
- **Principio de Menor Privilegio:** Usuarios solo tienen permisos necesarios

### 12.3 Protección de Datos

- **HTTPS Obligatorio:** Todas las comunicaciones encriptadas
- **Datos Sensibles:** Encriptar información crítica
- **Sanitización:** Limpiar todos los inputs
- **Validación:** Validar en frontend Y backend
- **SQL Injection:** Usar prepared statements
- **XSS:** Escapar datos en frontend

### 12.4 Auditoría

- **Logs Completos:** Registrar todas las acciones críticas
- **No Modificables:** Los logs no se pueden editar
- **Retención:** Mantener logs mínimo 1 año
- **Alertas:** Notificar acciones sospechosas

### 12.5 Mejores Prácticas

1. **Validación en Múltiples Capas:** Frontend + Backend
2. **CORS Configurado:** Solo dominios permitidos
3. **Headers de Seguridad:** CSP, X-Frame-Options, etc.
4. **Backups Regulares:** Base de datos y logs
5. **Monitoreo:** Alertas de seguridad y errores

---

## 13. PLAN DE IMPLEMENTACIÓN

### Fase 1: Fundamentos (Semana 1-2)

**Objetivos:**
- Estructura básica del panel admin
- Autenticación de administradores
- Layout y navegación básica
- Dashboard con métricas básicas

**Tareas:**
1. Crear estructura de carpetas
2. Implementar `AdminAuthContext`
3. Crear `AdminLayout` y `AdminSidebar`
4. Implementar `AdminLogin`
5. Crear `AdminDashboard` básico
6. Configurar rutas en `App.tsx`
7. Crear tipos necesarios en `types/index.ts`

**Entregables:**
- Login funcional
- Dashboard básico con estadísticas mock
- Navegación entre secciones

### Fase 2: Gestión de Usuarios (Semana 3-4)

**Objetivos:**
- CRUD completo de jugadores
- CRUD completo de cajeros
- Gestión básica de administradores

**Tareas:**
1. Crear `AdminDataContext`
2. Implementar `AdminJugadores` (lista y detalle)
3. Implementar formularios de jugador
4. Implementar `AdminCajeros`
5. Implementar formularios de cajero
6. Implementar `AdminAdmins` (solo Super Admin)
7. Agregar funcionalidad de bloqueo/desbloqueo

**Entregables:**
- Gestión completa de jugadores
- Gestión completa de cajeros
- Gestión básica de admins

### Fase 3: Gestión de Loterías y Sorteos (Semana 5)

**Objetivos:**
- CRUD de loterías
- CRUD de sorteos
- Configuración de límites

**Tareas:**
1. Implementar `AdminLoterias`
2. Crear formulario de lotería
3. Implementar `AdminSorteos`
4. Crear formulario de sorteo
5. Agregar validaciones de horarios

**Entregables:**
- Gestión completa de loterías
- Gestión completa de sorteos

### Fase 4: Gestión de Tickets (Semana 6)

**Objetivos:**
- Vista de todos los tickets
- Filtros y búsqueda avanzada
- Cancelación y validación

**Tareas:**
1. Implementar `AdminTickets`
2. Agregar filtros avanzados
3. Implementar detalle de ticket
4. Agregar funcionalidad de cancelación
5. Agregar validación de ganadores

**Entregables:**
- Vista completa de tickets
- Funcionalidades de gestión

### Fase 5: Reportes (Semana 7-8)

**Objetivos:**
- Reportes de ventas
- Reportes financieros
- Reportes de jugadores y cajeros
- Exportación de datos

**Tareas:**
1. Implementar `AdminReportes`
2. Crear reporte de ventas con gráficos
3. Crear reporte financiero
4. Crear reporte de jugadores
5. Crear reporte de cajeros
6. Implementar exportación a Excel/PDF

**Entregables:**
- Todos los reportes funcionales
- Exportación de datos

### Fase 6: Configuración y Auditoría (Semana 9)

**Objetivos:**
- Configuración de límites
- Configuración de horarios
- Sistema de auditoría

**Tareas:**
1. Implementar `AdminConfiguracion`
2. Crear gestión de límites
3. Crear gestión de horarios
4. Implementar `AdminAuditoria`
5. Agregar logs de todas las acciones

**Entregables:**
- Configuración completa del sistema
- Auditoría funcional

### Fase 7: Gestión de Bancas y Ajustes Finales (Semana 10)

**Objetivos:**
- Gestión de bancas
- Ajustes finales
- Testing completo

**Tareas:**
1. Implementar `AdminBancas`
2. Integrar gestión de bancas con cajeros
3. Testing de todas las funcionalidades
4. Ajustes de UI/UX
5. Optimización de rendimiento
6. Documentación

**Entregables:**
- Panel admin completo y funcional
- Documentación actualizada

---

## 14. CONSIDERACIONES TÉCNICAS

### 14.1 Rendimiento

- **Lazy Loading:** Cargar componentes bajo demanda
- **Paginación:** Paginar listas grandes
- **Caché:** Cachear datos frecuentes
- **Debounce:** En búsquedas y filtros
- **Virtualización:** Para listas muy grandes

### 14.2 Experiencia de Usuario

- **Feedback Visual:** Loading states, mensajes de éxito/error
- **Confirmaciones:** Para acciones destructivas
- **Validación en Tiempo Real:** En formularios
- **Navegación Intuitiva:** Breadcrumbs, menús claros
- **Responsive:** Funcional en móvil y tablet

### 14.3 Mantenibilidad

- **Código Modular:** Componentes reutilizables
- **Tipos Fuertes:** TypeScript en todo
- **Documentación:** Comentarios y READMEs
- **Tests:** Unitarios e integración (futuro)
- **Estándares:** Seguir convenciones del proyecto

### 14.4 Escalabilidad

- **Arquitectura Flexible:** Fácil agregar funcionalidades
- **API Design:** Endpoints bien diseñados
- **Base de Datos:** Índices en campos de búsqueda
- **Caché:** Redis para datos frecuentes (futuro)

### 14.5 Integración con Backend

**Estrategia de Implementación:**
1. **Fase Actual:** Usar datos mock en contextos
2. **Fase Intermedia:** Crear servicios que simulan API
3. **Fase Final:** Reemplazar con llamadas reales a API

**Servicios de API:**
```typescript
// src/services/api/admin.ts
export const adminAPI = {
  login: async (usuario: string, password: string) => { ... },
  obtenerJugadores: async (filtros?: FiltrosJugadores) => { ... },
  crearJugador: async (datos: NuevoJugador) => { ... },
  // ... más endpoints
};
```

---

## 15. CONCLUSIÓN

Este estudio proporciona una guía completa para implementar un panel de administración robusto y escalable que controle toda la aplicación de lotería. La arquitectura propuesta:

✅ **Separa responsabilidades** entre los diferentes paneles  
✅ **Mantiene consistencia** con el diseño existente  
✅ **Proporciona seguridad** mediante roles y permisos  
✅ **Es escalable** para futuras funcionalidades  
✅ **Es mantenible** con código modular y bien estructurado  

### Próximos Pasos

1. Revisar y aprobar este estudio
2. Crear issues/tareas en el sistema de gestión de proyectos
3. Comenzar con la Fase 1 (Fundamentos)
4. Implementar iterativamente siguiendo el plan

### Notas Finales

- Este estudio es una guía, puede ajustarse según necesidades específicas
- La implementación puede hacerse de forma incremental
- Priorizar funcionalidades según importancia del negocio
- Mantener comunicación constante durante el desarrollo

---

**Documento creado:** 2026-03-14  
**Versión:** 1.0  
**Autor:** Sistema de Análisis
