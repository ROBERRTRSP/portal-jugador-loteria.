# ESTUDIO PROFUNDO: Perfiles de Cajeros y Jugadores
## Análisis y Diseño de Perfiles Detallados con Edición y Reportes

---

## 1. ANÁLISIS DEL PROBLEMA ACTUAL

### Estado Actual de Perfiles

#### Perfiles de Jugadores
- ✅ Existe vista de detalle básica
- ✅ Muestra información personal
- ✅ Muestra estadísticas básicas
- ❌ No tiene sistema de tabs
- ❌ No permite edición desde el perfil
- ❌ Reportes limitados
- ❌ Timeline básica
- ❌ Falta información financiera detallada
- ❌ No hay gráficos de actividad

#### Perfiles de Cajeros
- ❌ NO existe vista de perfil detallada
- ❌ Solo se puede editar desde modal básico
- ❌ No hay reportes específicos del cajero
- ❌ No hay timeline de actividad
- ❌ No hay vista de jugadores asociados
- ❌ No hay vista de tickets vendidos
- ❌ No hay historial de comisiones

---

## 2. REQUISITOS FUNCIONALES

### 2.1 Perfil de Cajero

#### Navegación al Perfil
- Click en "Ver Perfil" desde la tabla
- Click en nombre del cajero
- URL: `/admin/cajeros/:id`
- Breadcrumb: Dashboard > Cajeros > [Nombre del Cajero]

#### Estructura del Perfil con Tabs

**Tab 1: Resumen**
- Información personal (editable)
- Credenciales de acceso
- Estado y rol
- KPIs principales:
  - Ventas hoy/semana/mes
  - Tickets vendidos
  - Comisión generada/pagada/pendiente
  - Jugadores asociados
  - Balance por entregar
- Gráficos:
  - Ventas por día (últimos 30 días)
  - Ventas por semana (últimas 12 semanas)
  - Distribución por tipo de jugada
  - Distribución por lotería
- Timeline reciente (últimas 10 acciones)

**Tab 2: Jugadores**
- Lista completa de jugadores asociados
- Tabla con:
  - Nombre
  - Teléfono
  - Fecha de creación
  - Total jugado
  - Total ganado
  - Tickets emitidos
  - Última jugada
  - Estado
- Filtros: nombre, estado, fecha
- Acciones: Ver perfil del jugador

**Tab 3: Tickets**
- Lista de tickets vendidos por el cajero
- Tabla con:
  - Ticket #
  - Jugador
  - Fecha/Hora
  - Monto
  - Estado
  - Premio
- Filtros: fecha, estado, jugador, monto
- Acciones: Ver ticket, Exportar

**Tab 4: Comisiones**
- Resumen de comisiones:
  - Acumulada total
  - Pagada total
  - Pendiente total
- Historial de pagos:
  - Fecha
  - Monto
  - Método
  - Referencia
  - Observación
  - Usuario que autorizó
- Gráfico: Comisión acumulada vs pagada (timeline)
- Botón prominente: "Pagar Comisión"

**Tab 5: Auditoría**
- Timeline completa de acciones del cajero
- Filtros: tipo de acción, fecha
- Vista cronológica
- Detalles expandibles
- Exportación

**Tab 6: Configuración** (Solo Admin)
- Editar información personal
- Cambiar comisión %
- Cambiar rol
- Cambiar estado
- Resetear contraseña
- Forzar cierre de sesión

#### Funcionalidad de Edición

**Modal/Drawer de Edición**:
- Campos editables:
  - Nombre
  - Teléfono
  - Email
  - Rol
  - Comisión %
  - Estado
- Validaciones
- Confirmación de cambios
- Registro en auditoría

### 2.2 Perfil de Jugador

#### Navegación al Perfil
- Click en "Ver" desde la tabla
- Click en nombre del jugador
- URL: `/admin/jugadores/:id`
- Breadcrumb: Dashboard > Jugadores > [Nombre del Jugador]

#### Estructura del Perfil con Tabs

**Tab 1: Resumen**
- Información personal (editable)
- Cajero asociado
- Estado
- KPIs principales:
  - Total jugado
  - Total ganado
  - Tickets emitidos
  - Premios recibidos
  - Balance actual
  - Promedio por ticket
- Gráficos:
  - Actividad por día (últimos 30 días)
  - Distribución por tipo de jugada
  - Distribución por lotería
  - Evolución de saldo
- Timeline reciente (últimas 10 acciones)

**Tab 2: Jugadas**
- Lista completa de jugadas
- Tabla con:
  - Fecha/Hora
  - Tipo de jugada
  - Números
  - Lotería
  - Monto
  - Ticket
  - Estado
- Filtros: fecha, tipo, lotería, estado
- Exportación

**Tab 3: Tickets**
- Lista de tickets del jugador
- Tabla con:
  - Ticket #
  - Fecha/Hora
  - Cantidad de jugadas
  - Monto total
  - Estado
  - Premio
- Filtros: fecha, estado
- Acciones: Ver ticket completo

**Tab 4: Premios**
- Premios ganados
- Tabla con:
  - Ticket #
  - Fecha
  - Monto del premio
  - Estado (pagado/pendiente)
  - Fecha de pago
- Resumen: Total ganado, Total pagado, Pendiente

**Tab 5: Pagos**
- Movimientos financieros
- Tabla con:
  - Fecha/Hora
  - Tipo (recarga/apuesta/premio/ajuste)
  - Monto
  - Balance anterior
  - Balance resultante
  - Descripción
- Filtros: tipo, fecha, monto
- Exportación

**Tab 6: Auditoría**
- Timeline completa del jugador
- Acciones del jugador
- Acciones sobre el jugador
- Filtros: tipo, fecha
- Vista cronológica

**Tab 7: Seguridad** (Solo Admin)
- Sesiones activas
- Historial de accesos
- Cambios de contraseña
- Dispositivos
- IPs utilizadas

#### Funcionalidad de Edición

**Modal/Drawer de Edición**:
- Campos editables:
  - Nombre
  - Teléfono
  - Usuario
  - Cajero asociado
  - Estado
- Validaciones
- Confirmación de cambios
- Registro en auditoría

---

## 3. DISEÑO DE INTERFAZ

### 3.1 Layout del Perfil

```
┌─────────────────────────────────────────────────────────────┐
│ HEADER DEL PERFIL                                          │
│ [← Volver] [Avatar] [Nombre] [Estado] [Badge Rol] [Acciones]│
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ KPIs (4-6 tarjetas)                                        │
│ [KPI 1] [KPI 2] [KPI 3] [KPI 4]                            │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ TABS                                                        │
│ [Resumen] [Jugadores/Tickets] [Comisiones/Premios] [Audit] │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ CONTENIDO DEL TAB ACTIVO                                    │
│ [Gráficos/Tablas/Información]                               │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Componentes Reutilizables

- `ProfileHeader`: Header con avatar, nombre, estado, acciones
- `ProfileKPIs`: Tarjetas de KPIs
- `ProfileTabs`: Sistema de tabs
- `ProfileTimeline`: Timeline de actividad
- `ProfileEditModal`: Modal de edición
- `ProfileStatsChart`: Gráficos de estadísticas

---

## 4. FLUJOS DE USUARIO

### 4.1 Flujo: Ver Perfil de Cajero

1. Usuario está en lista de cajeros
2. Click en "Ver Perfil" o nombre del cajero
3. Navega a `/admin/cajeros/:id`
4. Ve perfil con tab "Resumen" activo
5. Puede cambiar de tab
6. Puede editar desde tab "Configuración"
7. Puede pagar comisión desde tab "Comisiones"
8. Puede volver a lista con botón "← Volver"

### 4.2 Flujo: Editar Perfil

1. Usuario está en perfil
2. Click en "Editar" o tab "Configuración"
3. Se abre modal/drawer de edición
4. Modifica campos
5. Click en "Guardar"
6. Confirmación
7. Actualización en tiempo real
8. Registro en auditoría

### 4.3 Flujo: Ver Reportes del Perfil

1. Usuario está en perfil
2. Selecciona tab de reportes (Tickets, Comisiones, etc.)
3. Ve tabla con datos filtrados
4. Puede aplicar filtros adicionales
5. Puede exportar datos
6. Puede hacer drill-down a detalles

---

## 5. DATOS Y ESTADÍSTICAS

### 5.1 Estadísticas de Cajero

```typescript
interface EstadisticasCajero {
  // Ventas
  ventasHoy: number;
  ventasSemana: number;
  ventasMes: number;
  ventasTotal: number;
  
  // Tickets
  ticketsHoy: number;
  ticketsSemana: number;
  ticketsMes: number;
  ticketsTotal: number;
  
  // Comisiones
  comisionAcumulada: number;
  comisionPagada: number;
  comisionPendiente: number;
  
  // Jugadores
  jugadoresAsociados: number;
  jugadoresActivos: number;
  
  // Premios
  premiosPagados: number;
  
  // Balance
  balanceEntregar: number;
  
  // Promedios
  promedioPorTicket: number;
  promedioPorDia: number;
}
```

### 5.2 Estadísticas de Jugador

```typescript
interface EstadisticasJugador {
  // Jugadas
  totalJugado: number;
  totalGanado: number;
  ticketsEmitidos: number;
  
  // Premios
  premiosTotales: number;
  premiosPagados: number;
  premiosPendientes: number;
  
  // Balance
  balanceActual: number;
  balanceMaximo: number;
  balanceMinimo: number;
  
  // Actividad
  primeraJugada: string;
  ultimaJugada: string;
  diasActivos: number;
  
  // Promedios
  promedioPorTicket: number;
  frecuenciaJuego: number; // tickets por día
  
  // Preferencias
  tipoApuestaFavorito: string;
  loteriaFavorita: string;
  numerosFavoritos: string[];
}
```

---

## 6. GRÁFICOS Y VISUALIZACIONES

### 6.1 Gráficos para Cajero

1. **Ventas por Día** (Línea)
   - Últimos 30 días
   - Eje X: Fecha
   - Eje Y: Monto en USD

2. **Ventas por Semana** (Barras)
   - Últimas 12 semanas
   - Comparativa semana a semana

3. **Distribución por Tipo de Jugada** (Donut)
   - Quiniela, Palé, Tripleta, Super Palé
   - Porcentajes y montos

4. **Distribución por Lotería** (Barras horizontales)
   - Top 5 loterías
   - Monto por lotería

5. **Comisión Acumulada vs Pagada** (Línea doble)
   - Timeline de comisiones
   - Línea de acumulada y línea de pagada

### 6.2 Gráficos para Jugador

1. **Actividad por Día** (Línea)
   - Últimos 30 días
   - Tickets por día

2. **Evolución de Saldo** (Área)
   - Timeline del saldo
   - Puntos de recarga y premios destacados

3. **Distribución por Tipo de Jugada** (Donut)
   - Preferencias de juego

4. **Distribución por Lotería** (Barras)
   - Loterías más usadas

5. **Ganancias vs Pérdidas** (Barras agrupadas)
   - Comparativa mensual

---

## 7. TIMELINE DE ACTIVIDAD

### 7.1 Formato de Timeline

```
┌─────────────────────────────────────────────────────────────┐
│ 2026-03-12                                                 │
├─────────────────────────────────────────────────────────────┤
│ 14:30:25                                                   │
│ 💰 Recarga de $500.00                                      │
│    Por: Luis Pérez (Cajero)                               │
│    Balance: $500.00 → $1,000.00                           │
├─────────────────────────────────────────────────────────────┤
│ 15:45:10                                                   │
│ 🎫 Ticket T-001234 creado                                 │
│    Quiniela 25 - RD$100                                    │
│    Lotería: Nacional                                        │
│    Balance: $1,000.00 → $900.00                           │
├─────────────────────────────────────────────────────────────┤
│ 16:00:00                                                   │
│ 🎁 Premio ganado                                           │
│    Ticket T-001234                                          │
│    Monto: $5,000.00                                        │
│    Balance: $900.00 → $5,900.00                           │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 Tipos de Eventos

**Para Cajero**:
- Creación de jugador
- Venta de ticket
- Pago de premio
- Recarga procesada
- Cambio de comisión
- Pago de comisión recibido

**Para Jugador**:
- Recarga
- Apuesta (ticket creado)
- Premio ganado
- Premio pagado
- Ajuste de saldo
- Bloqueo/Desbloqueo

---

## 8. IMPLEMENTACIÓN TÉCNICA

### 8.1 Rutas Propuestas

```typescript
// Cajeros
/admin/cajeros                    // Lista
/admin/cajeros/:id                // Perfil
/admin/cajeros/:id/editar         // Edición (opcional, puede ser modal)

// Jugadores
/admin/jugadores                  // Lista
/admin/jugadores/:id              // Perfil
/admin/jugadores/:id/editar       // Edición (opcional)
```

### 8.2 Componentes a Crear

```
src/pages/admin/usuarios/
├── cajeros/
│   ├── AdminCajerosMejorado.tsx      // Lista (ya existe)
│   ├── PerfilCajero.tsx              // NUEVO - Perfil completo
│   └── EditarCajero.tsx              // NUEVO - Componente de edición
└── jugadores/
    ├── AdminJugadoresMejorado.tsx     // Lista (ya existe)
    ├── PerfilJugador.tsx              // NUEVO - Perfil completo mejorado
    └── EditarJugador.tsx              // NUEVO - Componente de edición
```

### 8.3 Hooks Personalizados

```typescript
// usePerfilCajero.ts
export function usePerfilCajero(cajeroId: string) {
  // Cargar datos del cajero
  // Calcular estadísticas
  // Cargar jugadores asociados
  // Cargar tickets
  // Cargar comisiones
  // Cargar auditoría
}

// usePerfilJugador.ts
export function usePerfilJugador(jugadorId: string) {
  // Cargar datos del jugador
  // Calcular estadísticas
  // Cargar jugadas
  // Cargar tickets
  // Cargar premios
  // Cargar movimientos
  // Cargar auditoría
}
```

---

## 9. PRIORIDADES DE IMPLEMENTACIÓN

### Fase 1: Perfil de Cajero (Alta Prioridad)
1. Crear componente PerfilCajero.tsx
2. Implementar tabs (Resumen, Jugadores, Tickets, Comisiones, Auditoría)
3. Agregar KPIs y gráficos
4. Implementar edición
5. Agregar timeline

### Fase 2: Perfil de Jugador Mejorado (Alta Prioridad)
1. Mejorar componente existente
2. Agregar sistema de tabs
3. Mejorar timeline
4. Agregar gráficos
5. Implementar edición

### Fase 3: Reportes Avanzados (Media Prioridad)
1. Exportación de reportes por perfil
2. Comparativas temporales
3. Análisis de tendencias

---

## 10. ESPECIFICACIONES DETALLADAS

### 10.1 Tab Resumen - Cajero

**Información Personal**:
- Nombre (editable)
- Usuario
- Teléfono (editable)
- Email (editable)
- Rol (editable)
- Estado (editable)
- Fecha de creación
- Último acceso

**KPIs**:
- Ventas Hoy: $X.XX
- Ventas Semana: $X.XX
- Ventas Mes: $X.XX
- Tickets Vendidos: X
- Comisión Pendiente: $X.XX
- Jugadores Asociados: X

**Gráficos**:
- Ventas por día (últimos 30 días)
- Distribución por tipo de jugada
- Distribución por lotería

**Timeline Reciente**:
- Últimas 10 acciones

### 10.2 Tab Jugadores - Cajero

**Tabla de Jugadores**:
- Nombre
- Teléfono
- Fecha de creación
- Total jugado
- Total ganado
- Tickets emitidos
- Última jugada
- Estado
- Acciones (Ver perfil)

**Filtros**:
- Nombre
- Estado
- Fecha de creación
- Total jugado (rango)

### 10.3 Tab Tickets - Cajero

**Tabla de Tickets**:
- Ticket #
- Jugador
- Fecha/Hora
- Monto
- Estado
- Premio
- Acciones (Ver ticket)

**Filtros**:
- Fecha
- Estado
- Jugador
- Monto (rango)

### 10.4 Tab Comisiones - Cajero

**Resumen**:
- Comisión Acumulada: $X.XX
- Comisión Pagada: $X.XX
- Comisión Pendiente: $X.XX

**Historial de Pagos**:
- Fecha
- Monto
- Método
- Referencia
- Observación
- Usuario que autorizó

**Gráfico**:
- Comisión acumulada vs pagada (timeline)

**Acción**:
- Botón "Pagar Comisión" (abre modal)

---

## 11. CONSIDERACIONES DE UX

### 11.1 Navegación
- Breadcrumbs claros
- Botón "Volver" prominente
- URL compartible
- Estado preservado al navegar

### 11.2 Carga de Datos
- Skeleton loaders mientras carga
- Carga progresiva (KPIs primero, luego gráficos)
- Manejo de errores

### 11.3 Edición
- Validación en tiempo real
- Confirmación de cambios
- Feedback visual
- Rollback si hay error

### 11.4 Responsive
- Tabs apilables en móvil
- Tablas con scroll horizontal
- Gráficos adaptativos

---

## 12. SEGURIDAD Y PERMISOS

### 12.1 Permisos Requeridos

**Ver Perfil**:
- `usuarios.ver` (cajeros/jugadores)

**Editar Perfil**:
- `usuarios.editar` (cajeros/jugadores)

**Ver Reportes**:
- `reportes.ver`

**Pagar Comisión**:
- `financiero.conciliar`

**Ver Auditoría**:
- `auditoria.ver`

### 12.2 Validaciones

- Solo admins pueden cambiar roles
- Solo admins pueden cambiar comisiones
- Validar que comisión no exceda límites
- Validar formato de datos
- Registrar todos los cambios

---

**FIN DEL ESTUDIO**

*Continuará con implementación técnica...*
