import { Cajero, Jugador, Movimiento, Ticket, AuditLog } from '../types';

export type SemaforoCajero =
  | 'al_dia'
  | 'comision_alta'
  | 'balance_alto'
  | 'poca_actividad'
  | 'alerta';

export interface MetricasCajero {
  cajero: Cajero;
  jugadorIds: string[];
  totalRecargado: number;
  totalJugado: number;
  premiosPagados: number;
  ajustesNetos: number;
  porcentajeComision: number;
  comisionGenerada: number;
  comisionPagada: number;
  comisionPendiente: number;
  balancePorEntregar: number;
  ticketsVendidos: number;
  jugadoresAsociados: number;
  ultimaActividad: string | null;
  ultimaActividadTs: number;
  semaforos: SemaforoCajero[];
}

const MS_DIA = 86400000;

function ts(fecha: string, hora: string): number {
  const h = (hora || '00:00').slice(0, 5);
  return new Date(`${fecha}T${h}:00`).getTime();
}

export function calcularMetricasCajero(
  cajero: Cajero,
  jugadores: Jugador[],
  movimientos: Movimiento[],
  tickets: Ticket[],
  auditLogs: AuditLog[],
  opts?: {
    umbralComisionPendiente?: number;
    umbralBalance?: number;
    diasSinActividad?: number;
  }
): MetricasCajero {
  const umbralComision = opts?.umbralComisionPendiente ?? 25000;
  const umbralBalance = opts?.umbralBalance ?? 50000;
  const diasInactividad = opts?.diasSinActividad ?? 7;

  const jugadorIds = jugadores.filter((j) => j.cajeroId === cajero.id).map((j) => j.id);
  const setJug = new Set(jugadorIds);

  let totalRecargado = 0;
  let totalJugado = 0;
  let premiosPagados = 0;
  let ajustesNetos = 0;
  let maxTs = 0;

  for (const m of movimientos) {
    const atribuido =
      setJug.has(m.jugadorId) || (m.tipo === 'recarga' && m.cajeroId === cajero.id && m.monto > 0);
    if (!atribuido) continue;

    const t = ts(m.fecha, m.hora);
    if (t > maxTs) maxTs = t;

    if (m.tipo === 'recarga' && m.monto > 0) totalRecargado += m.monto;
    if (m.tipo === 'apuesta') totalJugado += Math.abs(m.monto);
    if (m.tipo === 'premio' && m.monto > 0) premiosPagados += m.monto;
    if (m.tipo === 'ajuste') ajustesNetos += m.monto;
  }

  let ticketsVendidos = 0;
  for (const t of tickets) {
    if (!setJug.has(t.jugadorId) || t.estado === 'cancelado') continue;
    ticketsVendidos += 1;
    const tt = ts(t.fecha, t.hora);
    if (tt > maxTs) maxTs = tt;
  }

  const pct = cajero.porcentajeComision || 0;
  const comisionGenerada = Math.round(totalJugado * (pct / 100));
  const comisionPagada = cajero.comisionPagada || 0;
  const comisionPendiente = Math.max(0, comisionGenerada - comisionPagada);
  const balancePorEntregar = totalRecargado - premiosPagados - comisionPagada + ajustesNetos;

  const ahora = Date.now();
  const semaforos: SemaforoCajero[] = [];

  if (comisionPendiente >= umbralComision) semaforos.push('comision_alta');
  if (balancePorEntregar >= umbralBalance) semaforos.push('balance_alto');
  if (maxTs === 0 || ahora - maxTs > diasInactividad * MS_DIA) semaforos.push('poca_actividad');
  if (balancePorEntregar < -umbralBalance) semaforos.push('alerta');

  if (!semaforos.includes('alerta') && !semaforos.includes('comision_alta') && !semaforos.includes('balance_alto'))
    semaforos.push('al_dia');
  if (semaforos.includes('poca_actividad') && semaforos.includes('al_dia')) {
    const i = semaforos.indexOf('al_dia');
    if (i >= 0) semaforos.splice(i, 1);
  }

  for (const l of auditLogs) {
    if (l.entidadId !== cajero.id && l.usuarioId !== cajero.usuario) continue;
    const t = ts(l.fecha, l.hora);
    if (t > maxTs) maxTs = t;
  }

  const ultimaActividad = maxTs
    ? new Date(maxTs).toLocaleString('es-DO', { dateStyle: 'short', timeStyle: 'short' })
    : null;

  return {
    cajero,
    jugadorIds,
    totalRecargado,
    totalJugado,
    premiosPagados,
    ajustesNetos,
    porcentajeComision: pct,
    comisionGenerada,
    comisionPagada,
    comisionPendiente,
    balancePorEntregar,
    ticketsVendidos,
    jugadoresAsociados: jugadorIds.length,
    ultimaActividad,
    ultimaActividadTs: maxTs,
    semaforos: [...new Set(semaforos)],
  };
}

export function resumenPeriodo(
  jugadorIds: string[],
  movimientos: Movimiento[],
  tickets: Ticket[],
  inicio: string,
  fin: string
) {
  const setJ = new Set(jugadorIds);
  let recargas = 0,
    jugado = 0,
    premios = 0,
    ajustes = 0;
  const recargasList: Movimiento[] = [];
  const jugadasList: Movimiento[] = [];
  const premiosList: Movimiento[] = [];

  for (const m of movimientos) {
    if (!setJ.has(m.jugadorId)) continue;
    if (m.fecha < inicio || m.fecha > fin) continue;
    if (m.tipo === 'recarga' && m.monto > 0) {
      recargas += m.monto;
      recargasList.push(m);
    }
    if (m.tipo === 'apuesta') {
      jugado += Math.abs(m.monto);
      jugadasList.push(m);
    }
    if (m.tipo === 'premio' && m.monto > 0) {
      premios += m.monto;
      premiosList.push(m);
    }
    if (m.tipo === 'ajuste') ajustes += m.monto;
  }

  const ticketsList = tickets.filter(
    (t) => setJ.has(t.jugadorId) && t.fecha >= inicio && t.fecha <= fin && t.estado !== 'cancelado'
  );

  return {
    recargas,
    jugado,
    premios,
    ajustes,
    tickets: ticketsList.length,
    recargasList,
    jugadasList,
    premiosList,
    ticketsList,
  };
}

export function auditFinancieraCajero(cajero: Cajero, auditLogs: AuditLog[]): AuditLog[] {
  return auditLogs.filter(
    (l) =>
      l.usuarioId === cajero.usuario ||
      l.entidadId === cajero.id ||
      l.accion.includes('comision') ||
      l.accion.includes('cajero')
  );
}
