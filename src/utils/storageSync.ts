/**
 * Sincronización de datos entre los 3 paneles (Admin, Cajero, Jugador).
 * Regla: toda escritura que afecte a jugadores, cajeros, tickets o movimientos
 * debe actualizar TODAS las claves donde se use ese dato, para que la info fluya.
 */

export const STORAGE_KEYS = {
  // Jugadores (Admin y Cajero comparten lista; Jugador usa su sesión)
  ADMIN_JUGADORES: 'admin_jugadores',
  JUGADORES_SISTEMA: 'jugadores_sistema',
  JUGADOR_SESION: 'jugador',
  CREDENCIALES_JUGADORES: 'credenciales_jugadores',

  // Cajeros
  ADMIN_CAJEROS: 'admin_cajeros',
  CAJEROS_SISTEMA: 'cajeros_sistema',
  CAJERO_SESION: 'cajero',
  CREDENCIALES_CAJEROS: 'credenciales_cajeros',

  // Tickets (por jugador y global)
  TICKETS_SISTEMA: 'tickets_sistema',
  ADMIN_TICKETS: 'admin_tickets',

  // Movimientos
  MOVIMIENTOS_SISTEMA: 'movimientos_sistema',
  ADMIN_MOVIMIENTOS: 'admin_movimientos',
} as const;

/** Prefijo para tickets por jugador: tickets_${jugadorId} */
export const keyTicketsJugador = (jugadorId: string) => `tickets_${jugadorId}`;
/** Prefijo para movimientos por jugador: movimientos_${jugadorId} */
export const keyMovimientosJugador = (jugadorId: string) => `movimientos_${jugadorId}`;

/**
 * Sincroniza la lista de jugadores en admin_jugadores y jugadores_sistema.
 * Llamar desde Admin o Cajero cuando se actualice la lista.
 */
export function syncJugadoresToListStorage(jugadores: unknown[]): void {
  if (typeof window === 'undefined') return;
  const json = JSON.stringify(jugadores);
  localStorage.setItem(STORAGE_KEYS.ADMIN_JUGADORES, json);
  localStorage.setItem(STORAGE_KEYS.JUGADORES_SISTEMA, json);
}

/**
 * Sincroniza la lista de cajeros en admin_cajeros y cajeros_sistema.
 */
export function syncCajerosToListStorage(cajeros: unknown[]): void {
  if (typeof window === 'undefined') return;
  const json = JSON.stringify(cajeros);
  localStorage.setItem(STORAGE_KEYS.ADMIN_CAJEROS, json);
  localStorage.setItem(STORAGE_KEYS.CAJEROS_SISTEMA, json);
}

/**
 * Actualiza un solo jugador en admin_jugadores y jugadores_sistema.
 * Usar desde AuthContext (portal jugador) cuando se actualiza saldo/perfil.
 */
export function updateJugadorInListStorage(jugadorActualizado: { id: string; [k: string]: unknown }): void {
  if (typeof window === 'undefined') return;
  const updateList = (raw: string | null, key: string): void => {
    try {
      const list: { id: string }[] = raw ? JSON.parse(raw) : [];
      const idx = list.findIndex((j) => j.id === jugadorActualizado.id);
      if (idx >= 0) {
        list[idx] = { ...list[idx], ...jugadorActualizado };
        localStorage.setItem(key, JSON.stringify(list));
      }
    } catch {
      // ignore
    }
  };
  updateList(localStorage.getItem(STORAGE_KEYS.ADMIN_JUGADORES), STORAGE_KEYS.ADMIN_JUGADORES);
  updateList(localStorage.getItem(STORAGE_KEYS.JUGADORES_SISTEMA), STORAGE_KEYS.JUGADORES_SISTEMA);
}

/**
 * Añade un movimiento a movimientos_sistema (para que Admin/Cajero lo vean).
 */
export function appendMovimientoToSistema(movimiento: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MOVIMIENTOS_SISTEMA);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(movimiento);
    localStorage.setItem(STORAGE_KEYS.MOVIMIENTOS_SISTEMA, JSON.stringify(list));
  } catch {
    // ignore
  }
}

/**
 * Añade un movimiento a admin_movimientos.
 */
export function appendMovimientoToAdmin(movimiento: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ADMIN_MOVIMIENTOS);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(movimiento);
    localStorage.setItem(STORAGE_KEYS.ADMIN_MOVIMIENTOS, JSON.stringify(list));
  } catch {
    // ignore
  }
}

/**
 * Actualiza tickets_sistema reemplazando un ticket por id (ej. al cancelar).
 */
export function updateTicketInSistema(ticketId: string, actualizado: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TICKETS_SISTEMA);
    const list: { id: string }[] = raw ? JSON.parse(raw) : [];
    const idx = list.findIndex((t) => t.id === ticketId);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...actualizado } as { id: string };
      localStorage.setItem(STORAGE_KEYS.TICKETS_SISTEMA, JSON.stringify(list));
    }
  } catch {
    // ignore
  }
}

/**
 * Añade un ticket a tickets_sistema (para que Cajero/Admin lo vean).
 */
export function appendTicketToSistema(ticket: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TICKETS_SISTEMA);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(ticket);
    localStorage.setItem(STORAGE_KEYS.TICKETS_SISTEMA, JSON.stringify(list));
  } catch {
    // ignore
  }
}
