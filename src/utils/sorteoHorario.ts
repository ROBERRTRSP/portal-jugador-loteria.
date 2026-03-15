import { Sorteo } from '../types';

/** Hora efectiva del sorteo según el día (p. ej. Leidsa domingo). */
export function horaEfectivaSorteo(sorteo: Sorteo, fechaRef: Date = new Date()): string {
  const domingo = fechaRef.getDay() === 0;
  if (domingo && sorteo.horaDomingo) return sorteo.horaDomingo;
  return sorteo.hora;
}

/** ¿El sorteo aplica en este día de la semana? 0=domingo … 6=sábado */
export function sorteoAplicaHoy(sorteo: Sorteo, fechaRef: Date = new Date()): boolean {
  if (!sorteo.diasActivo || sorteo.diasActivo.length === 0) return true;
  return sorteo.diasActivo.includes(fechaRef.getDay());
}

/**
 * Próximo instante de cierre de venta (hora del sorteo − cierreAntesMinutos).
 * Sorteos 00:xx (madrugada): el sorteo es “esta madrugada que viene” (día siguiente).
 */
export function fechaHoraCierreSorteo(sorteo: Sorteo, fechaRef: Date = new Date()): Date {
  const horaStr = horaEfectivaSorteo(sorteo, fechaRef);
  const [h, m] = horaStr.split(':').map(Number);
  const cierre = new Date(fechaRef);
  cierre.setHours(h, m, 0, 0);
  cierre.setMinutes(cierre.getMinutes() - (sorteo.cierreAntesMinutos ?? 15));

  // Madrugada (00:00–05:59): sorteo del “día siguiente” en la misma noche
  if (h < 6) {
    const draw = new Date(fechaRef);
    draw.setDate(draw.getDate() + 1);
    draw.setHours(h, m, 0, 0);
    const c = new Date(draw);
    c.setMinutes(c.getMinutes() - (sorteo.cierreAntesMinutos ?? 15));
    return c;
  }

  // Si ya pasó el cierre hoy, no re-programar (disponible = false por otra vía)
  return cierre;
}

export function sorteoDisponibleAhora(sorteo: Sorteo, fechaRef: Date = new Date()): boolean {
  if (!sorteo.activo) return false;
  if (!sorteoAplicaHoy(sorteo, fechaRef)) return false;
  const cierre = fechaHoraCierreSorteo(sorteo, fechaRef);
  return cierre > fechaRef;
}
