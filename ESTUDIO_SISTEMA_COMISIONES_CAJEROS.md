# ESTUDIO: SISTEMA DE COMISIONES POR PORCENTAJE PARA CAJEROS

## 1. INTRODUCCIÓN

En el sistema de lotería, los cajeros trabajan bajo un modelo de comisión por porcentaje sobre las recargas que procesan. Este documento detalla cómo debe funcionar este sistema.

---

## 2. MODELO DE COMISIONES

### 2.1 Concepto Básico

**Definición**: Los cajeros reciben un porcentaje del monto de cada recarga que procesan como su comisión.

**Ejemplo**:
- Recarga procesada: 1,000 pts ($1,000 USD)
- Porcentaje de comisión del cajero: 5%
- Comisión ganada: 50 pts ($50 USD)

### 2.2 Tipos de Comisión

**A. Comisión Fija por Cajero**
- Cada cajero tiene un porcentaje asignado
- Ejemplo: Cajero A = 5%, Cajero B = 7%
- Ventaja: Simple de calcular y gestionar
- Desventaja: No permite flexibilidad

**B. Comisión Variable según Monto**
- Porcentaje cambia según el monto de la recarga
- Ejemplo: 
  - Recargas < 500 pts: 3%
  - Recargas 500-2000 pts: 5%
  - Recargas > 2000 pts: 7%
- Ventaja: Incentiva recargas grandes
- Desventaja: Más complejo de calcular

**C. Comisión Variable según Método de Pago**
- Diferentes porcentajes según método
- Ejemplo:
  - Efectivo: 5%
  - Transferencia: 4%
  - Tarjeta: 3%
- Ventaja: Refleja costos reales
- Desventaja: Más complejo

**Recomendación Inicial**: Comisión fija por cajero (más simple para MVP)

---

## 3. ESTRUCTURA DE DATOS NECESARIA

### 3.1 Actualización del Modelo de Cajero

```typescript
export interface Cajero {
  id: string;
  nombre: string;
  usuario: string;
  telefono?: string;
  email?: string;
  estado: 'activo' | 'inactivo';
  rol: 'cajero' | 'supervisor' | 'admin';
  bancaId?: string;
  fechaCreacion: string;
  porcentajeComision: number; // Nuevo campo: porcentaje de comisión (ej: 5 para 5%)
  comisionAcumulada?: number; // Comisión total ganada (opcional, puede calcularse)
}
```

### 3.2 Nuevo Modelo: Comisión de Cajero

```typescript
export interface ComisionCajero {
  id: string;
  cajeroId: string;
  recargaId: string; // ID de la recarga que generó la comisión
  jugadorId: string;
  montoRecarga: number; // Monto de la recarga original
  porcentajeAplicado: number; // Porcentaje que se aplicó
  montoComision: number; // Monto de la comisión calculada
  fecha: string;
  hora: string;
  estado: 'pendiente' | 'pagada' | 'cancelada';
  fechaPago?: string; // Fecha en que se pagó la comisión
  metodoPagoRecarga?: 'efectivo' | 'transferencia' | 'tarjeta' | 'otro';
}
```

---

## 4. CÁLCULO DE COMISIONES

### 4.1 Fórmula Básica

```
Comisión = Monto de Recarga × (Porcentaje de Comisión / 100)
```

**Ejemplo**:
- Monto de recarga: 1,000 pts
- Porcentaje de comisión: 5%
- Comisión = 1,000 × (5 / 100) = 50 pts

### 4.2 Proceso de Cálculo

**Cuando se procesa una recarga**:
1. Obtener porcentaje de comisión del cajero
2. Calcular comisión: `montoRecarga × (porcentajeComision / 100)`
3. Redondear a 2 decimales (si es necesario)
4. Crear registro de comisión
5. Actualizar comisión acumulada del cajero (opcional)

### 4.3 Validaciones

- Porcentaje debe estar entre 0 y 100
- Monto de recarga debe ser mayor a 0
- Cajero debe estar activo
- Comisión calculada debe ser >= 0

---

## 5. REGISTRO Y SEGUIMIENTO

### 5.1 Registro de Comisiones

**Cada vez que se procesa una recarga**:
- Crear registro de `ComisionCajero`
- Estado inicial: 'pendiente'
- Vincular con la recarga correspondiente
- Registrar fecha y hora exacta

### 5.2 Actualización de Comisión Acumulada

**Opciones**:
- **Opción A**: Calcular en tiempo real desde registros
  - Ventaja: Siempre actualizado
  - Desventaja: Puede ser lento con muchos registros

- **Opción B**: Mantener campo acumulado y actualizar en cada recarga
  - Ventaja: Rápido de consultar
  - Desventaja: Requiere sincronización

**Recomendación**: Opción B (campo acumulado) con cálculo de verificación periódica

---

## 6. VISUALIZACIÓN Y REPORTES

### 6.1 Dashboard del Cajero

**Información a Mostrar**:
- Comisión del día actual
- Comisión de la semana
- Comisión del mes
- Total acumulado de comisiones
- Número de recargas procesadas
- Promedio de comisión por recarga

### 6.2 Reportes de Comisiones

**Reportes Disponibles**:
1. **Reporte Diario**: Comisiones del día
2. **Reporte Semanal**: Comisiones de la semana
3. **Reporte Mensual**: Comisiones del mes
4. **Reporte por Período**: Comisiones entre fechas
5. **Reporte de Recargas**: Detalle de recargas y comisiones

**Información en Reportes**:
- Fecha y hora de cada recarga
- Monto de la recarga
- Porcentaje aplicado
- Comisión ganada
- Método de pago
- Jugador
- Estado de la comisión

---

## 7. PAGO DE COMISIONES

### 7.1 Estados de Comisión

- **Pendiente**: Comisión ganada pero no pagada
- **Pagada**: Comisión ya fue pagada al cajero
- **Cancelada**: Comisión cancelada (si se cancela la recarga)

### 7.2 Proceso de Pago

**Cuando se paga una comisión**:
1. Seleccionar comisiones a pagar (por período o individuales)
2. Confirmar monto total a pagar
3. Registrar método de pago
4. Actualizar estado a 'pagada'
5. Registrar fecha de pago
6. Generar comprobante de pago

**Validaciones**:
- Solo se pueden pagar comisiones pendientes
- Verificar que el monto sea correcto
- Requerir confirmación para pagos grandes

---

## 8. CASOS ESPECIALES

### 8.1 Cancelación de Recarga

**Si se cancela una recarga**:
- La comisión asociada debe cancelarse
- Estado cambiar a 'cancelada'
- No debe contar en acumulados
- Registrar razón de cancelación

### 8.2 Ajustes Manuales

**Si se ajusta el saldo manualmente**:
- No genera comisión (no es una recarga real)
- Solo las recargas procesadas generan comisión

### 8.3 Cambio de Porcentaje de Comisión

**Si se cambia el porcentaje de un cajero**:
- Las comisiones ya registradas no cambian
- El nuevo porcentaje aplica a recargas futuras
- Registrar fecha del cambio en auditoría

---

## 9. IMPLEMENTACIÓN TÉCNICA

### 9.1 Flujo de Procesamiento de Recarga

```
1. Cajero procesa recarga
2. Validar datos de recarga
3. Obtener porcentaje de comisión del cajero
4. Calcular comisión
5. Crear registro de recarga
6. Crear registro de comisión (estado: pendiente)
7. Actualizar saldo del jugador
8. Actualizar comisión acumulada del cajero
9. Registrar en auditoría
```

### 9.2 Funciones Necesarias

**En CajeroDataContext**:
- `calcularComision(monto: number, porcentaje: number): number`
- `obtenerComisionesCajero(cajeroId: string, fechaInicio?: string, fechaFin?: string): ComisionCajero[]`
- `obtenerComisionAcumulada(cajeroId: string): number`
- `marcarComisionPagada(comisionId: string, fechaPago: string): void`
- `cancelarComision(comisionId: string, razon: string): void`

---

## 10. INTERFAZ DE USUARIO

### 10.1 Dashboard del Cajero

**Sección de Comisiones**:
- Card destacado con comisión del día
- Gráfico de comisiones últimos 7 días
- Lista de últimas comisiones ganadas
- Botón para ver reporte completo

### 10.2 Vista de Comisiones

**Información Mostrada**:
- Tabla con todas las comisiones
- Filtros por fecha, estado
- Totales por período
- Opción de exportar

### 10.3 En Procesamiento de Recarga

**Mostrar en tiempo real**:
- Monto de la recarga
- Porcentaje de comisión del cajero
- Comisión que ganará (antes de confirmar)
- Confirmación visual después de procesar

---

## 11. CONSIDERACIONES DE NEGOCIO

### 11.1 Porcentajes Típicos

**Rangos Comunes**:
- Mínimo: 2-3% (recargas pequeñas o métodos costosos)
- Estándar: 5-7% (mayoría de casos)
- Máximo: 10-15% (recargas grandes o incentivos)

### 11.2 Límites y Controles

**Límites Recomendados**:
- Porcentaje mínimo: 0%
- Porcentaje máximo: 20% (configurable)
- Comisión mínima por recarga: 0 pts (o configurable)
- Comisión máxima por recarga: Sin límite (o configurable)

### 11.3 Auditoría

**Registrar**:
- Todas las comisiones calculadas
- Cambios en porcentajes de comisión
- Pagos de comisiones
- Cancelaciones de comisiones

---

## CONCLUSIÓN

El sistema de comisiones por porcentaje es esencial para motivar a los cajeros y gestionar los costos operativos. La implementación debe ser clara, transparente y fácil de auditar.

**Prioridades de Implementación**:
1. ✅ Agregar campo de porcentaje al modelo de Cajero
2. ✅ Calcular comisión al procesar recarga
3. ✅ Registrar comisiones en base de datos
4. ✅ Mostrar comisiones en dashboard
5. ✅ Generar reportes de comisiones
6. ⚠️ Sistema de pago de comisiones (fase 2)
