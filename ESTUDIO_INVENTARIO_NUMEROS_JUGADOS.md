# ESTUDIO: INVENTARIO DE NÚMEROS JUGADOS
## Análisis y Diseño para Gestión de Tickets Mejorada

**Fecha:** Marzo 2026  
**Objetivo:** Crear sistema de inventario de números jugados con estadísticas y organización de clientes

---

## 1. REQUERIMIENTOS IDENTIFICADOS

### Necesidades del Usuario

1. **Ver solo los números jugados** (no tickets completos)
2. **Ordenar de mayor a menor** (por cantidad de veces jugado o puntos vendidos)
3. **Inventario de números vendidos** (qué números se han jugado y cuántas veces)
4. **Puntos vendidos por número** (total de puntos apostados en cada número)
5. **Organizar clientes** (qué clientes jugaron qué números)

---

## 2. ANÁLISIS DE DATOS

### Estructura Actual

**Ticket contiene:**
- `jugadas[]` - Array de jugadas
- Cada `Jugada` tiene:
  - `numeros: string[]` - Array de números jugados
  - `monto: number` - Monto apostado
  - `tipoApuesta: TipoApuesta` - Tipo de apuesta
  - `loteriaId` - Lotería
  - `sorteoId` - Sorteo

### Tipos de Apuesta y Números

1. **Quiniela:** 1 número (2 dígitos: 00-99)
2. **Palé:** 2 números (2 dígitos cada uno)
3. **Tripleta:** 3 números (2 dígitos cada uno)
4. **Super Palé:** Combinaciones de palé

### Datos a Extraer

Para cada número jugado necesitamos:
- **Número:** El número específico (00-99)
- **Cantidad de veces jugado:** Cuántas veces aparece en tickets
- **Puntos totales vendidos:** Suma de montos donde aparece
- **Clientes únicos:** Cuántos jugadores diferentes lo jugaron
- **Lista de clientes:** Quiénes lo jugaron
- **Loterías:** En qué loterías se jugó
- **Sorteos:** En qué sorteos se jugó
- **Tipos de apuesta:** En qué tipos de apuesta aparece

---

## 3. DISEÑO DE LA SOLUCIÓN

### Vista Principal: Inventario de Números

**Estructura de Datos:**

```typescript
interface InventarioNumero {
  numero: string; // "00" a "99"
  cantidadVecesJugado: number;
  puntosTotalesVendidos: number;
  clientesUnicos: number;
  clientes: Array<{
    jugadorId: string;
    nombre: string;
    vecesJugado: number;
    puntosJugados: number;
  }>;
  loterias: string[]; // IDs de loterías
  sorteos: string[]; // IDs de sorteos
  tiposApuesta: TipoApuesta[];
  ultimaVezJugado: string; // Fecha
}
```

### Funcionalidades

1. **Tabla de Inventario**
   - Columna: Número
   - Columna: Veces Jugado (ordenable)
   - Columna: Puntos Vendidos (ordenable)
   - Columna: Clientes Únicos (ordenable)
   - Columna: Última Vez Jugado
   - Columna: Acciones (Ver Detalle)

2. **Filtros**
   - Por rango de números (ej: 00-50)
   - Por lotería
   - Por sorteo
   - Por tipo de apuesta
   - Por fecha
   - Por cantidad mínima de veces jugado
   - Por puntos mínimos vendidos

3. **Ordenamiento**
   - Por defecto: Mayor a menor (cantidad de veces jugado)
   - Opciones:
     - Veces jugado (mayor a menor)
     - Puntos vendidos (mayor a menor)
     - Clientes únicos (mayor a menor)
     - Número (ascendente/descendente)
     - Última vez jugado (más reciente primero)

4. **Vista de Detalle**
   - Al hacer clic en un número:
     - Lista de clientes que lo jugaron
     - Detalle de cada jugada (ticket, fecha, monto)
     - Gráfico de frecuencia por fecha
     - Estadísticas por lotería
     - Estadísticas por tipo de apuesta

### Organización de Clientes

**Vista de Clientes por Número:**

```typescript
interface ClienteNumero {
  jugadorId: string;
  nombre: string;
  telefono: string;
  numerosJugados: Array<{
    numero: string;
    vecesJugado: number;
    puntosTotales: number;
    ultimaVez: string;
  }>;
  totalPuntosJugados: number;
  totalVecesJugado: number;
}
```

**Funcionalidades:**
- Ver todos los números que jugó un cliente
- Ordenar clientes por:
  - Total de puntos jugados
  - Cantidad de números diferentes jugados
  - Frecuencia de juego
- Filtrar clientes por número específico

---

## 4. IMPLEMENTACIÓN TÉCNICA

### Algoritmo de Procesamiento

1. **Iterar todos los tickets**
2. **Para cada ticket:**
   - Iterar todas las jugadas
   - Para cada jugada:
     - Extraer números según tipo de apuesta
     - Agregar a inventario con:
       - Contador de veces jugado
       - Suma de puntos
       - Lista de clientes
       - Información de lotería/sorteo

3. **Agregar a estructura de inventario**
4. **Ordenar según criterio seleccionado**

### Funciones Necesarias

```typescript
// Extraer números de una jugada según tipo
function extraerNumeros(jugada: Jugada): string[] {
  // Quiniela: [numero]
  // Palé: [numero1, numero2]
  // Tripleta: [numero1, numero2, numero3]
  // Super Palé: todas las combinaciones
}

// Procesar tickets y generar inventario
function generarInventario(tickets: Ticket[]): InventarioNumero[] {
  const inventario: Map<string, InventarioNumero> = new Map();
  
  tickets.forEach(ticket => {
    ticket.jugadas.forEach(jugada => {
      const numeros = extraerNumeros(jugada);
      numeros.forEach(numero => {
        // Agregar o actualizar en inventario
      });
    });
  });
  
  return Array.from(inventario.values());
}

// Organizar clientes por número
function organizarClientesPorNumero(
  tickets: Ticket[],
  jugadores: Jugador[]
): ClienteNumero[] {
  // Procesar y agrupar
}
```

---

## 5. INTERFAZ DE USUARIO

### Layout Propuesto

**Pestañas o Secciones:**

1. **Inventario de Números** (Vista Principal)
   - Tabla con números y estadísticas
   - Filtros y ordenamiento
   - Exportar a Excel

2. **Detalle de Número**
   - Al hacer clic en un número
   - Lista de clientes
   - Historial de jugadas
   - Gráficos

3. **Clientes por Número**
   - Vista de clientes organizados
   - Filtros por número
   - Estadísticas por cliente

### Componentes Necesarios

1. `InventarioNumeros` - Componente principal
2. `TablaInventario` - Tabla con números
3. `FiltrosInventario` - Filtros avanzados
4. `DetalleNumero` - Vista de detalle
5. `ClientesPorNumero` - Vista de clientes
6. `GraficoFrecuencia` - Gráfico de frecuencia

---

## 6. PRIORIZACIÓN

### Fase 1: MVP (Implementar Primero)
- ✅ Tabla de inventario básica
- ✅ Extracción de números de jugadas
- ✅ Conteo de veces jugado
- ✅ Suma de puntos vendidos
- ✅ Ordenamiento por veces jugado (mayor a menor)
- ✅ Filtro básico por número

### Fase 2: Estadísticas Avanzadas
- ✅ Clientes únicos por número
- ✅ Lista de clientes que jugaron cada número
- ✅ Filtros avanzados (lotería, sorteo, fecha)
- ✅ Vista de detalle de número

### Fase 3: Organización de Clientes
- ✅ Vista de clientes por número
- ✅ Estadísticas por cliente
- ✅ Gráficos de frecuencia
- ✅ Exportar a Excel

---

## 7. CASOS DE USO

### Caso 1: Ver números más jugados
1. Admin va a Gestión de Tickets
2. Selecciona vista "Inventario de Números"
3. Ve tabla ordenada por "Veces Jugado" (mayor a menor)
4. Identifica números más populares

### Caso 2: Ver qué clientes jugaron un número
1. Admin hace clic en un número específico
2. Ve vista de detalle
3. Ve lista de clientes que lo jugaron
4. Ve detalles de cada jugada

### Caso 3: Analizar puntos vendidos por número
1. Admin ordena por "Puntos Vendidos"
2. Identifica números con más puntos apostados
3. Analiza tendencias

### Caso 4: Organizar clientes
1. Admin va a vista "Clientes por Número"
2. Selecciona un número específico
3. Ve todos los clientes que lo jugaron
4. Analiza patrones de juego

---

## 8. CONSIDERACIONES TÉCNICAS

### Performance

- **Problema:** Procesar muchos tickets puede ser lento
- **Solución:** 
  - Usar `useMemo` para cálculos
  - Procesar solo tickets visibles
  - Cachear resultados
  - Paginación

### Almacenamiento

- **Problema:** Inventario puede ser grande
- **Solución:**
  - Calcular on-demand
  - Cachear en localStorage
  - Indexar por número

### Escalabilidad

- **Problema:** Con muchos tickets, procesamiento puede ser pesado
- **Solución:**
  - Procesar en chunks
  - Usar Web Workers si es necesario
  - Backend debería hacer esto en producción

---

## 9. CONCLUSIÓN

La solución propuesta permite:
1. ✅ Ver solo números jugados (no tickets completos)
2. ✅ Ordenar de mayor a menor
3. ✅ Inventario completo de números vendidos
4. ✅ Puntos vendidos por número
5. ✅ Organización de clientes

**Próximo paso:** Implementar Fase 1 (MVP) con funcionalidades básicas.
