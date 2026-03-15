import { Cajero, Jugador, Movimiento, Ticket, LiquidacionSemanal, VentasPorTipoApuesta } from '../types';

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export function nombreDia(n: number): string {
  return DIAS[n] ?? String(n);
}

/** Próximo instante de cierre (dia 0-6, hora HH:mm) desde ref */
export function proximoCierre(diaCierre: number, horaCorte: string, ref: Date = new Date()): Date {
  const [h, m] = horaCorte.split(':').map(Number);
  const d = new Date(ref);
  d.setHours(h, m, 0, 0);
  const currentDow = d.getDay();
  let add = (diaCierre - currentDow + 7) % 7;
  if (add === 0 && d.getTime() <= ref.getTime()) add = 7;
  d.setDate(d.getDate() + add);
  return d;
}

/** Último instante de cierre (dia + hora) estrictamente antes de ref */
export function ultimoCierreAntes(diaCierre: number, horaCorte: string, ref: Date = new Date()): Date {
  const [h, m] = horaCorte.split(':').map(Number);
  const refT = ref.getTime();
  for (let back = 0; back < 400; back++) {
    const d = new Date(ref);
    d.setDate(d.getDate() - back);
    const dow = d.getDay();
    if (dow !== diaCierre) continue;
    d.setHours(h, m, 0, 0);
    if (d.getTime() < refT) return d;
  }
  const fallback = new Date(ref);
  fallback.setDate(fallback.getDate() - 7);
  fallback.setHours(h, m, 0, 0);
  return fallback;
}

/** Período de liquidación: (fin - 7d, fin] en fechas inclusivas para movimientos por fecha calendario */
export function periodoSemanaAnterior(diaCierre: number, horaCorte: string, ref: Date = new Date()) {
  const fin = ultimoCierreAntes(diaCierre, horaCorte, ref);
  const inicio = new Date(fin);
  inicio.setDate(inicio.getDate() - 6);
  return { inicio, fin, desdeStr: toYMD(inicio), hastaStr: toYMD(fin) };
}

function toYMD(d: Date): string {
  return d.toISOString().split('T')[0];
}

function movimientoEnRango(m: Movimiento, desde: string, hasta: string): boolean {
  if (m.fecha < desde || m.fecha > hasta) return false;
  return true;
}

function ticketEnRango(t: Ticket, desde: string, hasta: string): boolean {
  return t.fecha >= desde && t.fecha <= hasta;
}

export function agregarMetricasLiquidacion(
  cajero: Cajero,
  jugadorIds: string[],
  movimientos: Movimiento[],
  tickets: Ticket[],
  desde: string,
  hasta: string
): Omit<
  LiquidacionSemanal,
  | 'id'
  | 'cajeroId'
  | 'estado'
  | 'congelada'
  | 'fechaGeneracion'
  | 'horaGeneracion'
  | 'pagos'
  | 'ajustesLiquidacion'
  | 'fechaCierre'
  | 'diferenciaCaja'
  | 'saldoCajaDeclarado'
> & { ventasPorTipo: VentasPorTipoApuesta } {
  const setJ = new Set(jugadorIds);
  let totalRecargado = 0;
  let totalJugado = 0;
  let premiosPagados = 0;
  let ajustes = 0;
  const ventasPorTipo: VentasPorTipoApuesta = { quiniela: 0, pale: 0, tripleta: 0, superpale: 0 };

  for (const m of movimientos) {
    if (!setJ.has(m.jugadorId) && !(m.tipo === 'recarga' && m.cajeroId === cajero.id)) continue;
    if (!setJ.has(m.jugadorId)) continue;
    if (!movimientoEnRango(m, desde, hasta)) continue;
    if (m.tipo === 'recarga' && m.monto > 0) totalRecargado += m.monto;
    if (m.tipo === 'apuesta') totalJugado += Math.abs(m.monto);
    if (m.tipo === 'premio' && m.monto > 0) premiosPagados += m.monto;
    if (m.tipo === 'ajuste') ajustes += m.monto;
  }

  for (const t of tickets) {
    if (!setJ.has(t.jugadorId) || t.estado === 'cancelado') continue;
    if (!ticketEnRango(t, desde, hasta)) continue;
    for (const j of t.jugadas) {
      const tipo = j.tipoApuesta;
      if (tipo in ventasPorTipo) ventasPorTipo[tipo as keyof VentasPorTipoApuesta] += j.monto;
    }
  }

  const pct = cajero.porcentajeComision || 0;
  const comisionGenerada = Math.round(totalJugado * (pct / 100));
  const comisionPagadaLiq = 0;
  const comisionPendiente = Math.max(0, comisionGenerada - comisionPagadaLiq);
  const balancePorEntregar = totalRecargado - premiosPagados - comisionPagadaLiq + ajustes;

  return {
    periodoDesde: desde,
    periodoHasta: hasta,
    diaCierre: cajero.diaCierreSemanal ?? 0,
    horaCorte: cajero.horaCorteLiquidacion ?? '18:00',
    tipoLiquidacion: cajero.tipoLiquidacion ?? 'semanal',
    totalRecargado,
    totalJugado,
    ventasPorTipo,
    premiosPagados,
    comisionGenerada,
    comisionPagadaLiquidacion: comisionPagadaLiq,
    comisionPendiente,
    ajustes,
    balancePorEntregar,
    porcentajeComisionAplicado: pct,
  };
}

export function jugadoresDeCajero(jugadores: Jugador[], cajeroId: string): string[] {
  return jugadores.filter((j) => j.cajeroId === cajeroId).map((j) => j.id);
}
