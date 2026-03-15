# Alcance del proyecto

Escala objetivo del sistema de lotería:

| Rol | Cantidad | Descripción |
|-----|----------|-------------|
| **Administrador** | 1 | Acceso total al panel admin: configuración, reportes, auditoría, jugadores, cajeros, tickets, financiero, restricciones, etc. |
| **Cajeros** | 20 | Atienden jugadores, realizan ventas, recargas y reportes desde el panel cajero. Cada cajero tiene sus jugadores asignados. |
| **Jugadores activos** | 500 | Usuarios que pueden apostar, ver tickets, movimientos, recargar saldo y consultar resultados desde el portal del jugador. |

## Implicaciones

- **Distribución de jugadores:** Con 20 cajeros y 500 jugadores, hay un promedio de ~25 jugadores por cajero. Cada jugador tiene un `cajeroId` asignado.
- **Datos de ejemplo:** Al generar “Datos de ejemplo” desde el panel admin, se crean 500 jugadores y 20 cajeros para reflejar esta escala.
- **Backend:** Para producción con esta carga, se recomienda una API que gestione usuarios, sesiones, tickets y movimientos en base de datos (no depender solo de localStorage).
- **Rendimiento:** Listados (jugadores, tickets) usan paginación y filtros para manejar 500+ registros sin problemas.
