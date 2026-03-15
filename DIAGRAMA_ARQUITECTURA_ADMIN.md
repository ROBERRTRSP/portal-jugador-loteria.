# DIAGRAMA DE ARQUITECTURA - PANEL DE ADMINISTRACIÓN

## Vista General del Sistema

```
┌─────────────────────────────────────────────────────────────────────┐
│                         APLICACIÓN WEB                               │
│                    (React + TypeScript + Vite)                      │
└─────────────────────────────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
        ▼                     ▼                     ▼
┌───────────────┐    ┌───────────────┐    ┌───────────────┐
│   PORTAL     │    │   PANEL       │    │   PANEL       │
│  JUGADORES   │    │   CAJEROS     │    │   ADMIN       │
│              │    │               │    │               │
│  /login      │    │  /cajero/login│    │  /admin/login │
│  /dashboard  │    │  /cajero/... │    │  /admin/...   │
│  /apostar    │    │               │    │               │
│  /tickets    │    │               │    │               │
└───────────────┘    └───────────────┘    └───────────────┘
        │                     │                     │
        │                     │                     │
        ▼                     ▼                     ▼
┌───────────────┐    ┌───────────────┐    ┌───────────────┐
│ AuthContext   │    │CajeroAuthContext│    │AdminAuthContext│
│ DataContext   │    │CajeroDataContext│    │AdminDataContext│
└───────────────┘    └───────────────┘    └───────────────┘
        │                     │                     │
        └─────────────────────┼─────────────────────┘
                              │
                              ▼
                    ┌──────────────────┐
                    │   BACKEND API    │
                    │   (Futuro)      │
                    └──────────────────┘
                              │
                              ▼
                    ┌──────────────────┐
                    │   BASE DE DATOS  │
                    │   (PostgreSQL)   │
                    └──────────────────┘
```

## Estructura del Panel Admin

```
/admin
│
├── /login                    → AdminLogin.tsx
│
└── / (protegido)
    │
    ├── /dashboard            → AdminDashboard.tsx
    │   ├── Métricas principales
    │   ├── Gráficos
    │   └── Acciones rápidas
    │
    ├── /usuarios
    │   ├── /jugadores        → AdminJugadores.tsx
    │   │   └── /:id          → AdminJugadorDetalle.tsx
    │   ├── /cajeros          → AdminCajeros.tsx
    │   │   └── /:id          → AdminCajeroDetalle.tsx
    │   └── /admins            → AdminAdmins.tsx
    │
    ├── /loterias
    │   ├── /                 → AdminLoterias.tsx
    │   ├── /nueva            → AdminLoteriaForm.tsx
    │   ├── /:id/editar       → AdminLoteriaForm.tsx
    │   └── /:id/sorteos      → AdminSorteos.tsx
    │
    ├── /tickets
    │   ├── /                 → AdminTickets.tsx
    │   └── /:id              → AdminTicketDetalle.tsx
    │
    ├── /reportes
    │   ├── /                 → AdminReportes.tsx
    │   ├── /ventas           → AdminReporteVentas.tsx
    │   ├── /financiero       → AdminReporteFinanciero.tsx
    │   └── /jugadores        → AdminReporteJugadores.tsx
    │
    ├── /configuracion
    │   ├── /                 → AdminConfiguracion.tsx
    │   ├── /limites          → AdminLimites.tsx
    │   └── /horarios         → AdminHorarios.tsx
    │
    ├── /auditoria
    │   ├── /                 → AdminAuditoria.tsx
    │   └── /:id              → AdminAuditoriaDetalle.tsx
    │
    └── /bancas
        ├── /                 → AdminBancas.tsx
        └── /:id              → AdminBancaDetalle.tsx
```

## Flujo de Autenticación

```
Usuario accede a /admin/login
        │
        ▼
Ingresa credenciales
        │
        ▼
AdminAuthContext.login()
        │
        ▼
POST /api/admin/login
        │
        ├─── Éxito ────► Guarda token en localStorage
        │                Redirige a /admin/dashboard
        │
        └─── Error ────► Muestra mensaje de error
```

## Flujo de Datos

```
Componente Admin
        │
        ▼
useAdminData() hook
        │
        ▼
AdminDataContext
        │
        ├─── Datos en memoria (mock)
        │    └─── localStorage (persistencia)
        │
        └─── API Calls (futuro)
             └─── Backend API
                  └─── Base de Datos
```

## Sistema de Permisos

```
Admin intenta acción
        │
        ▼
usePermissions() hook
        │
        ▼
Verifica permisos del admin
        │
        ├─── Tiene permiso ────► Ejecuta acción
        │                        Registra en auditoría
        │
        └─── No tiene permiso ──► Muestra error
                                  Bloquea acción
```

## Componentes Reutilizables

```
AdminLayout
├── AdminSidebar (navegación)
├── AdminHeader (usuario, logout)
└── {children} (contenido)

AdminTable
├── Columnas configurables
├── Ordenamiento
├── Paginación
└── Acciones por fila

AdminStatsCard
├── Título
├── Valor principal
├── Valor secundario
└── Icono y color

AdminModal
├── Título
├── Contenido
└── Acciones (Cancelar, Guardar)
```

## Integración con Paneles Existentes

```
┌─────────────────────────────────────────┐
│         COMPARTIDO ENTRE PANELES        │
├─────────────────────────────────────────┤
│ • Tipos (types/index.ts)                │
│ • Utilidades (utils/)                   │
│ • Componentes UI básicos               │
│ • Estilos (Tailwind)                   │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│         ESPECÍFICO POR PANEL           │
├─────────────────────────────────────────┤
│ Portal Jugadores:                       │
│ • AuthContext                           │
│ • DataContext                           │
│ • Layout                                │
│                                         │
│ Panel Cajeros:                          │
│ • CajeroAuthContext                     │
│ • CajeroDataContext                     │
│ • CajeroLayout                          │
│                                         │
│ Panel Admin:                            │
│ • AdminAuthContext                      │
│ • AdminDataContext                      │
│ • AdminLayout                           │
└─────────────────────────────────────────┘
```

## Jerarquía de Roles

```
Super Admin
    │
    ├─── Acceso total
    ├─── Crear/editar admins
    └─── Configuración del sistema
         │
         ▼
Admin
    │
    ├─── Gestión de usuarios
    ├─── Gestión de loterías/sorteos
    ├─── Reportes y auditoría
    └─── Ajustes financieros
         │
         ▼
Supervisor
    │
    ├─── Gestión de jugadores
    ├─── Validación de tickets
    ├─── Reportes (solo lectura)
    └─── Conciliación
         │
         ▼
Auditor
    │
    ├─── Ver reportes
    ├─── Ver auditoría
    └─── Exportar datos
```

## Flujo de Gestión de Ticket (Ejemplo)

```
Admin accede a /admin/tickets
        │
        ▼
AdminTickets.tsx carga lista
        │
        ▼
useAdminData().obtenerTickets()
        │
        ▼
AdminDataContext filtra y retorna
        │
        ▼
AdminTable muestra tickets
        │
        ├─── Click en ticket ────► Navega a /admin/tickets/:id
        │                            AdminTicketDetalle.tsx
        │
        ├─── Click en Cancelar ───► AdminConfirmDialog
        │                            Confirma acción
        │                            useAdminData().cancelarTicket()
        │                            Registra en auditoría
        │
        └─── Click en Validar ────► useAdminData().validarTicketGanador()
                                     Actualiza estado
                                     Registra en auditoría
```

## Estructura de Contextos

```
AdminAuthContext
├── admin: Admin | null
├── isAuthenticated: boolean
├── login()
├── logout()
├── tienePermiso()
└── tieneRol()

AdminDataContext
├── jugadores: Jugador[]
├── cajeros: Cajero[]
├── loterias: Lotería[]
├── sorteos: Sorteo[]
├── tickets: Ticket[]
├── obtenerJugadores()
├── crearJugador()
├── actualizarJugador()
├── bloquearJugador()
└── ... (más métodos)
```
