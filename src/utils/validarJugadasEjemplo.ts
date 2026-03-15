import type { Ticket, Jugada, TipoApuesta } from '../types';

/** Reglas por tipo: cantidad de números y formato (2 dígitos 00-99) */
const REGLAS: Record<TipoApuesta, { cantidad: number }> = {
  quiniela: { cantidad: 1 },
  pale: { cantidad: 2 },
  tripleta: { cantidad: 3 },
  superpale: { cantidad: 2 },
};

/**
 * Valida una jugada según su tipo: cantidad de números y formato (00-99).
 */
export function validarJugada(j: Jugada): { valido: boolean; motivo?: string } {
  const tipo = j.tipoApuesta;
  const numeros = Array.isArray(j.numeros) ? j.numeros : [];
  const regla = REGLAS[tipo];
  if (!regla) return { valido: false, motivo: `Tipo de jugada desconocido: ${tipo}` };
  if (numeros.length !== regla.cantidad) {
    return { valido: false, motivo: `${tipo}: se esperaban ${regla.cantidad} número(s), se encontraron ${numeros.length}` };
  }
  for (let i = 0; i < numeros.length; i++) {
    const n = String(numeros[i]).trim();
    const parsed = parseInt(n, 10);
    if (n.length === 0 || isNaN(parsed) || parsed < 0 || parsed > 99) {
      return { valido: false, motivo: `${tipo}: número en posición ${i + 1} inválido "${n}" (debe ser 00-99)` };
    }
  }
  return { valido: true };
}

export interface ResultadoValidacionTickets {
  valido: boolean;
  totalTickets: number;
  totalJugadas: number;
  jugadasValidas: number;
  jugadasInvalidas: number;
  errores: string[];
  resumen: string;
}

/**
 * Audita todos los números generados en los tickets y devuelve si son correctos.
 */
export function validarNumerosTickets(tickets: Ticket[]): ResultadoValidacionTickets {
  const errores: string[] = [];
  let totalJugadas = 0;
  let jugadasInvalidas = 0;

  const list = Array.isArray(tickets) ? tickets : [];
  for (const t of list) {
    const jugadas = Array.isArray(t.jugadas) ? t.jugadas : [];
    for (let idx = 0; idx < jugadas.length; idx++) {
      const j = jugadas[idx];
      totalJugadas++;
      const r = validarJugada(j);
      if (!r.valido) {
        jugadasInvalidas++;
        errores.push(`Ticket ${t.numero} (${t.id}), jugada ${idx + 1}: ${r.motivo}`);
      }
    }
  }

  const jugadasValidas = totalJugadas - jugadasInvalidas;
  const valido = jugadasInvalidas === 0;
  const resumen = valido
    ? `Todos los números generados son correctos (${totalJugadas} jugadas en ${list.length} tickets).`
    : `${jugadasInvalidas} jugada(s) con error de ${totalJugadas} en ${list.length} tickets.`;

  return {
    valido,
    totalTickets: list.length,
    totalJugadas,
    jugadasValidas,
    jugadasInvalidas,
    errores,
    resumen,
  };
}
