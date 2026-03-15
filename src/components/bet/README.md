# Módulo de Apuesta - Portal del Jugador

## Descripción

Módulo completo y enfocado exclusivamente en el flujo de "hacer una apuesta". Diseñado mobile-first pero totalmente funcional en PC.

## Flujo de Usuario

El flujo sigue exactamente este orden:

1. **Elegir lotería** → Selecciona de la lista disponible
2. **Elegir sorteo** → Se muestran solo los sorteos disponibles (no cerrados)
3. **Elegir tipo de apuesta** → Quiniela, Palé, Tripleta o Super Palé
4. **Escribir números** → Campos dinámicos según el tipo (1, 2 o 3 números de 2 dígitos)
5. **Escribir monto** → Aparece solo cuando los números están completos
6. **Agregar jugada** → Se agrega al ticket temporal
7. **Revisar jugadas** → Lista de jugadas agregadas con opción de editar/eliminar
8. **Confirmar ticket** → Validación final y creación del ticket

## Componentes

### BetHeader
Encabezado informativo que muestra:
- Saldo disponible del jugador
- Lotería seleccionada (con color)
- Sorteo seleccionado
- Fecha del sorteo
- Hora de cierre de venta (calculada automáticamente)

### LotterySelector
Selector de lotería con validación y mensajes de error claros.

### DrawSelector
Selector de sorteo que:
- Solo muestra sorteos disponibles (no cerrados)
- Filtra por lotería seleccionada
- Calcula automáticamente si el sorteo está cerrado

### BetTypeSelector
Selector visual de tipo de apuesta con botones grandes y claros.

### BetInputForm
Formulario dinámico que:
- Muestra campos según el tipo de apuesta seleccionado
- Valida números en tiempo real
- Muestra monto solo cuando los números están completos
- Usa teclado numérico en móvil

### TemporaryTicketList
Lista de jugadas agregadas al ticket temporal con:
- Información completa de cada jugada
- Botones de editar y eliminar
- Visualización clara de números y montos

### BetSummary
Resumen final con:
- Cantidad de jugadas
- Total a pagar
- Validación de saldo
- Botón grande de confirmación

## Validaciones

Todas las validaciones tienen mensajes claros y específicos:

- **Lotería**: "Debes seleccionar una lotería"
- **Sorteo**: "Debes seleccionar un sorteo" o "El sorteo ya está cerrado"
- **Tipo de apuesta**: Validación implícita (no se puede continuar sin seleccionar)
- **Números**: Mensajes específicos según tipo:
  - "La quiniela requiere 1 número de 2 dígitos"
  - "El palé requiere 2 números de 2 dígitos"
  - "La tripleta requiere 3 números de 2 dígitos"
- **Monto**: "El monto debe ser mayor que cero", "El monto mínimo es de 10 puntos", etc.
- **Confirmación**: "No hay jugadas agregadas al ticket", "Saldo insuficiente"

## Diseño Responsivo

### Móvil (Mobile-First)
- Una sola columna
- Botones grandes y cómodos
- Inputs con teclado numérico
- Flujo vertical claro
- Resumen al final después de las jugadas

### PC (Desktop)
- Dos columnas cuando hay jugadas
- Formulario a la izquierda (2/3 del ancho)
- Ticket temporal y resumen a la derecha (1/3 del ancho)
- Mejor aprovechamiento del espacio horizontal

## Estado

El módulo maneja estos estados principales:

- `loteriaId`: ID de la lotería seleccionada
- `sorteoId`: ID del sorteo seleccionado
- `tipoApuesta`: Tipo de apuesta seleccionado
- `numeros`: Array de números ingresados
- `monto`: Monto ingresado
- `jugadas`: Array de jugadas agregadas al ticket temporal
- `jugadaEditando`: ID de la jugada que se está editando (null si no hay)
- `errores`: Objeto con mensajes de error por campo
- `isLoading`: Estado de carga al confirmar

## Hook de Validación

`useBetValidation` proporciona:
- `validarJugada()`: Valida una jugada antes de agregarla
- `validarConfirmacion()`: Valida antes de confirmar el ticket

## Integración

El módulo se integra con:
- `AuthContext`: Para obtener el saldo del jugador
- `DataContext`: Para crear tickets y actualizar saldo
- `mockLoterias` y `mockSorteos`: Datos de ejemplo

## Características Especiales

1. **Edición de jugadas**: Permite editar una jugada del ticket temporal
2. **Validación de cierre**: Calcula automáticamente si un sorteo está cerrado
3. **Limpieza inteligente**: Al agregar una jugada, limpia números y monto pero mantiene lotería/sorteo/tipo
4. **Feedback visual**: Estados claros para cada paso del proceso
5. **Mensajes específicos**: No hay mensajes genéricos, todos son específicos al contexto
