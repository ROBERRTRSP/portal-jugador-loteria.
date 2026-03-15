# Estudio: Mejoras al listado de Tickets (Admin)

## 1. Problemas detectados

### 1.1 Duplicados en la lista
- **Qué se ve:** El mismo número de ticket (ej. T-000030, T-000075, T-000152) aparece varias veces.
- **Causa:** Los tickets se cargan de varias fuentes (`tickets_${jugadorId}`, `admin_tickets`, `tickets_sistema`). La deduplicación solo usa `id`; si el mismo ticket se guardó con otro `id` en otra fuente, aparece duplicado.
- **Mejora:** Considerar un ticket duplicado si tiene el mismo `id` **o** el mismo `numero`. Al fusionar fuentes, quedarse con una sola entrada por `numero`.

### 1.2 Jugador "N/A"
- **Qué se ve:** Muchos tickets muestran "N/A" en la columna Jugador.
- **Causa:** El `jugadorId` del ticket no coincide con ningún jugador en `jugadores` (p. ej. tickets creados por cajero, datos de prueba o jugador eliminado).
- **Mejora:** Mostrar **"Sin asignar"** en lugar de "N/A" y, si aplica, permitir asignar el ticket a un jugador desde el detalle.

### 1.3 Lista muy larga y rendimiento
- **Qué se ve:** Cientos de filas sin límite; la página puede ir lenta.
- **Causa:** No hay paginación; se renderizan todos los tickets que pasan el filtro.
- **Mejora:** Paginación (p. ej. 25 o 50 por página) y, si en el futuro la lista crece mucho, valorar listado virtual (react-window).

### 1.4 Filtros por defecto
- **Qué se ve:** Al entrar se muestran "Todos" los tickets; con muchos datos la vista es poco útil.
- **Causa:** Filtros iniciales sin valor por defecto (o solo `fecha === 'hoy'` vía URL).
- **Mejora:** Por defecto **"Últimos 7 días"** (fecha desde/hasta) para reducir ruido y mejorar tiempo de uso.

### 1.5 Filtros colapsados
- **Qué se ve:** Los filtros ocupan mucho espacio y desplazan la lista.
- **Mejora (opcional):** Filtros en un bloque colapsable ("Mostrar filtros") con unos pocos filtros rápidos (estado, búsqueda) siempre visibles.

---

## 2. Mejoras ya implementadas (resumen)

- **Sin scroll horizontal:** En móvil/tablet se usan tarjetas; en desktop, tabla compacta con anchos en % y `truncate`.
- **Acciones claras:** Ver, Validar, Cancelar por ticket.
- **Exportar CSV** para reportes.

---

## 3. Plan de mejoras (prioridad)

| Prioridad | Mejora | Impacto | Esfuerzo |
|-----------|--------|---------|----------|
| Alta | Deduplicar tickets por `numero` al cargar | Elimina filas duplicadas | Bajo |
| Alta | Paginación (25/50 por página) | Menos DOM y mejor rendimiento | Medio |
| Alta | Filtro por defecto "Últimos 7 días" | Mejor experiencia al abrir la pantalla | Bajo |
| Media | Mostrar "Sin asignar" en lugar de "N/A" | Claridad y consistencia | Bajo |
| Media | Filtros colapsables | Más espacio para la lista | Bajo |
| Baja | Asignar jugador a ticket desde detalle | Menos "Sin asignar" | Medio |

---

## 4. Resumen

Las mejoras de **mayor impacto inmediato** son: deduplicar por `numero`, paginación y filtro por defecto "Últimos 7 días". Sustituir "N/A" por "Sin asignar" mejora la claridad sin coste relevante. El resto puede aplicarse en una segunda iteración.
