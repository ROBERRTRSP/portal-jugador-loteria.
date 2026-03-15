/**
 * Normaliza la cadena de números de una jugada (trim, espacios múltiples a uno).
 */
export function normalizeBetNumbers(numbers: string): string {
  return numbers.trim().replace(/\s+/g, ' ');
}
