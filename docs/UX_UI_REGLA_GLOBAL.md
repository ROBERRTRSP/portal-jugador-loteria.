# Regla global UX/UI: Sin scroll horizontal

## Regla obligatoria

**No debe existir scroll horizontal para ver información importante en ninguna pantalla de la app.**

**Objetivo:** El usuario debe poder ver y entender toda la información clave sin tener que deslizar de izquierda a derecha, tanto en escritorio como en laptop y tablet.

---

## Alcance

Aplicar esta regla a:

- Dashboard
- Nueva Venta
- Jugadores
- Cajeros
- Loterías
- Tickets
- Reportes
- Exposición Global y Alertas
- Config. Pagos
- Restricciones y Exposición
- Financiero
- Auditoría
- Datos de Ejemplo
- Configuración
- Modales
- Drawers
- Tablas
- Formularios

---

## Lineamientos obligatorios de diseño

### 1. Tablas

- No usar tablas gigantes que obliguen a desplazamiento horizontal.
- Priorizar columnas importantes y ocultar las secundarias en:
  - menús de "ver más"
  - drawers laterales
  - tooltips
  - vista expandible por fila

### 2. Pantallas con mucha información

Dividir el contenido en:

- tabs
- tarjetas
- bloques
- secciones expandibles

### 3. Tablas adaptativas

- Columnas prioritarias visibles.
- Columnas secundarias colapsables.
- Acciones agrupadas en menú contextual (tres puntos).
- Fila expandible para detalle.

### 4. Móvil o pantallas reducidas

- Convertir tablas en cards verticales.
- Mostrar datos clave arriba.
- Mover el detalle a una vista expandible o drawer.

### 5. Escritorio

- Grids bien distribuidos.
- Limitar el número de columnas visibles al mismo tiempo.
- Tipografía compacta pero legible.
- Jerarquía visual clara.

### 6. Layout

- No permitir que una tabla o bloque rompa el ancho del layout.
- Usar `min-w-0` y contenedores con ancho máximo donde corresponda.

### 7. Texto

- Evitar textos demasiado largos en columnas.
- Usar truncado con tooltip o detalle expandible.

### 8. Acciones

- Botones de acciones múltiples agrupados en dropdown o menú de tres puntos cuando sea necesario.

### 9. Formularios

- Formularios largos divididos en pasos, tabs o secciones, no en una fila interminable.

### 10. Contenedores

- Ningún elemento debe forzar scroll horizontal en el viewport principal. Si se usa `overflow-x-auto`, debe ser en un contenedor interno acotado (ej. tabla dentro de un card con ancho definido).

---

## Reglas por módulo

### Dashboard

- Métricas en tarjetas compactas.
- Rankings en listas o tablas cortas.
- Gráficos bien contenidos (no desborde lateral).
- Sin desborde lateral en ningún bloque.

### Cajeros

- Mostrar solo columnas clave en la tabla principal.
- Detalle financiero y liquidaciones en perfil o drawer.
- No meter todo en una sola fila.

### Jugadores

- Lista compacta.
- Historial y detalle en vista interna o expandible.

### Tickets

- Tabla resumida.
- Detalle completo al abrir el ticket (modal o drawer).

### Reportes

- Tabs por tipo de reporte.
- No mostrar demasiadas columnas al mismo tiempo.
- Permitir exportar para análisis detallado fuera del sistema.

### Financiero

- Separar resumen, conciliación, comisiones y liquidaciones por bloques.
- No intentar meter todo en una sola tabla gigante.

### Auditoría

- Tabla con columnas esenciales.
- Detalle completo en panel lateral o modal.

### Restricciones y Exposición

- Tabla principal con columnas críticas.
- Detalle de límites, jugadores y tickets relacionados en drawer o vista secundaria.

### Configuración / Config. Pagos

- Formularios en secciones o tabs.
- Sin tablas anchas que obliguen a scroll horizontal.

### Modales y Drawers

- Contenido que quepa en el ancho del modal/drawer.
- Scroll vertical permitido; scroll horizontal no permitido para información clave.
- Tablas dentro de modal con columnas prioritarias o vista en cards.

---

## Componentes recomendados

| Componente | Uso |
|------------|-----|
| Tablas responsivas sin scroll horizontal | Listados principales |
| Row expansion | Detalle por fila sin nueva página |
| Drawer de detalle | Detalle completo de un ítem |
| Cards responsivas | Reemplazo de tabla en móvil |
| Tabs | Dividir contenido denso |
| Acordeones | Secciones colapsables |
| Menú de acciones (dropdown) | Múltiples acciones por fila |
| Tooltips | Texto truncado, valores completos |
| Badges compactos | Estados, conteos |
| Vistas compacta y cómoda | Alternar densidad si el usuario lo prefiere |

---

## Implementación técnica (referencia)

- **Contenedor principal:** `overflow-x-hidden` o sin overflow en el layout raíz de la pantalla.
- **Tabla en wrapper:** `<div className="min-w-0 overflow-x-auto max-w-full">` solo si la tabla debe hacer scroll dentro de ese bloque, nunca en todo el body.
- **Grids:** `grid-cols-*` con número fijo o `minmax(0, 1fr)` para que las columnas no desborden.
- **Flex:** `min-w-0` en hijos flex para permitir que se encojan.
- **Tablas:** `table-fixed` con anchos en % o `min-w-0` en la celda que pueda crecer; preferir pocas columnas visibles y resto en detalle.

---

## Resultado esperado

Toda la aplicación debe sentirse **limpia, moderna, compacta y profesional**, sin obligar al usuario a deslizar horizontalmente para poder operar o entender datos importantes.

---

## Regla Cursor

La regla activa en el proyecto está en `.cursor/rules/ux-no-horizontal-scroll.mdc` y se aplica a todos los archivos de UI (`**/*.tsx`, `**/*.jsx`, `src/**/*.css`) para recordar estos criterios en cada cambio.
