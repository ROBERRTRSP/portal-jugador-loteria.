/**
 * Convención: montos en backend/estado están en puntos (1 USD = 100 puntos).
 * Estas funciones centralizan la conversión para evitar errores.
 */

/** Convierte dólares (usuario) a puntos (estado). */
export function usdToPts(usd: number): number {
  return Math.round(usd * 100);
}

/** Convierte puntos a dólares para mostrar. */
export function ptsToUsd(pts: number): number {
  return pts / 100;
}

/** Formato para mostrar: "12.50" (USD). */
export function ptsToUsdFormatted(pts: number, decimals = 2): string {
  return (pts / 100).toFixed(decimals);
}
