import type {
  Ticket,
  Jugada,
  Jugador,
  Cajero,
  Lotería,
  NivelRiesgo,
  UmbralesRiesgo,
  AlertaRiesgo,
  AlertaRiesgoBase,
  AlertaApuestaIndividual,
  AlertaTicketAlto,
  AlertaPagoPotencial,
  ExposicionNumero,
  TipoApuesta,
} from '../types';
import { getMultiplicadorPago } from './configPagosStorage';

export const UMBRALES_DEFAULT: UmbralesRiesgo = {
  apuestaIndividualMax: 50000,   // 500 USD en pts
  ticketMax: 100000,             // 1000 USD
  pagoPotencialMax: 500000,      // 5000 USD
  exposicionNumeroMax: 200000,   // 2000 USD
};

function getRangoDia(): { desde: string; hasta: string } {
  const h = new Date();
  const hoy = h.toISOString().split('T')[0];
  return { desde: hoy, hasta: hoy };
}

function getRangoSemana(): { desde: string; hasta: string } {
  const h = new Date();
  const hasta = h.toISOString().split('T')[0];
  const d = new Date(h);
  d.setDate(d.getDate() - 7);
  const desde = d.toISOString().split('T')[0];
  return { desde, hasta };
}

function getRangoMes(): { desde: string; hasta: string } {
  const h = new Date();
  const hasta = h.toISOString().split('T')[0];
  const d = new Date(h);
  d.setMonth(d.getMonth() - 1);
  const desde = d.toISOString().split('T')[0];
  return { desde, hasta };
}

function enRango(fecha: string, desde: string, hasta: string): boolean {
  return fecha >= desde && fecha <= hasta;
}

function calcularNivelRiesgo(
  valor: number,
  umbralAtencion: number,
  umbralAlto: number,
  umbralCritico: number
): NivelRiesgo {
  if (valor >= umbralCritico) return 'critico';
  if (valor >= umbralAlto) return 'alto';
  if (valor >= umbralAtencion) return 'atencion';
  return 'atencion'; // por defecto mostrar si se supera algo
}

export function filtrarTicketsPorRango(
  tickets: Ticket[],
  periodo: 'dia' | 'semana' | 'mes'
): Ticket[] {
  const list = Array.isArray(tickets) ? tickets : [];
  const rango = periodo === 'dia' ? getRangoDia() : periodo === 'semana' ? getRangoSemana() : getRangoMes();
  return list.filter((t) => t && enRango(t.fecha, rango.desde, rango.hasta));
}

interface Contexto {
  jugadores: Jugador[];
  cajeros: Cajero[];
  loterias: Lotería[];
}

function ctx(
  jugadorId: string,
  cajeroId: string | undefined,
  loteriaId: string,
  c: Contexto
): { jugadorNombre: string; cajeroNombre: string; loteriaNombre: string } {
  const jugadores = Array.isArray(c.jugadores) ? c.jugadores : [];
  const cajeros = Array.isArray(c.cajeros) ? c.cajeros : [];
  const loterias = Array.isArray(c.loterias) ? c.loterias : [];
  const jugador = jugadores.find((j) => j.id === jugadorId);
  const cajero = cajeroId ? cajeros.find((x) => x.id === cajeroId) : null;
  const loteria = loterias.find((l) => l.id === loteriaId);
  return {
    jugadorNombre: jugador?.nombre ?? jugadorId,
    cajeroNombre: cajero?.nombre ?? (cajeroId ?? 'N/A'),
    loteriaNombre: loteria?.nombre ?? loteriaId,
  };
}

/** Apuesta individual más alta en el período (por jugada) */
export function apuestaIndividualMasAlta(
  tickets: Ticket[],
  periodo: 'dia' | 'semana' | 'mes',
  contexto: Contexto
): { monto: number; ticket: Ticket; jugada: Jugada; jugadorNombre: string; cajeroNombre: string; loteriaNombre: string } | null {
  const filtrados = filtrarTicketsPorRango(tickets, periodo);
  let maxMonto = 0;
  let best: { ticket: Ticket; jugada: Jugada } | null = null;
  for (const t of filtrados) {
    for (const j of t.jugadas) {
      if (j.monto > maxMonto) {
        maxMonto = j.monto;
        best = { ticket: t, jugada: j };
      }
    }
  }
  if (!best) return null;
  const cajeroId = contexto.jugadores.find((j) => j.id === best!.ticket.jugadorId)?.cajeroId;
  const names = ctx(best.ticket.jugadorId, cajeroId, best.jugada.loteriaId, contexto);
  return {
    monto: maxMonto,
    ticket: best.ticket,
    jugada: best.jugada,
    ...names,
  };
}

/** Ticket más alto del período (monto total) */
export function ticketMasAlto(
  tickets: Ticket[],
  periodo: 'dia' | 'semana' | 'mes',
  contexto: Contexto
): { montoTotal: number; ticket: Ticket; jugadorNombre: string; cajeroNombre: string; loteriaNombre: string } | null {
  const filtrados = filtrarTicketsPorRango(tickets, periodo);
  if (filtrados.length === 0) return null;
  const best = filtrados.reduce((a, t) => (t.montoTotal > a.montoTotal ? t : a), filtrados[0]);
  const cajeroId = contexto.jugadores.find((j) => j.id === best.jugadorId)?.cajeroId;
  const primeraJugada = Array.isArray(best.jugadas) ? best.jugadas[0] : undefined;
  const names = ctx(best.jugadorId, cajeroId, primeraJugada?.loteriaId ?? '', contexto);
  return {
    montoTotal: best.montoTotal,
    ticket: best,
    ...names,
  };
}

/** Mayor pago potencial del período */
export function mayorPagoPotencial(
  tickets: Ticket[],
  periodo: 'dia' | 'semana' | 'mes',
  contexto: Contexto
): { pagoPotencial: number; ticket: Ticket; jugadorNombre: string; cajeroNombre: string; loteriaNombre: string } | null {
  const filtrados = filtrarTicketsPorRango(tickets, periodo).filter(
    (t) => t.posiblePremio != null && t.posiblePremio > 0
  );
  if (filtrados.length === 0) return null;
  const best = filtrados.reduce(
    (a, t) => ((t.posiblePremio ?? 0) > (a.posiblePremio ?? 0) ? t : a),
    filtrados[0]
  );
  const cajeroId = contexto.jugadores.find((j) => j.id === best.jugadorId)?.cajeroId;
  const primeraJugada = Array.isArray(best.jugadas) ? best.jugadas[0] : undefined;
  const names = ctx(best.jugadorId, cajeroId, primeraJugada?.loteriaId ?? '', contexto);
  return {
    pagoPotencial: best.posiblePremio ?? 0,
    ticket: best,
    ...names,
  };
}

/** Números/combinaciones con mayor exposición (monto apostado + pago potencial asociado) */
export function numerosMayorExposicion(
  tickets: Ticket[],
  contexto: Contexto,
  umbrales: UmbralesRiesgo,
  topN: number = 20
): ExposicionNumero[] {
  type Key = string;
  const map = new Map<
    Key,
    { numero: string; loteriaId: string; tipoApuesta: TipoApuesta; monto: number; pagoPotencial: number; count: number }
  >();
  const listTickets = Array.isArray(tickets) ? tickets : [];
  for (const t of listTickets) {
    const jugadas = Array.isArray(t.jugadas) ? t.jugadas : [];
    for (const j of jugadas) {
      const key = `${j.loteriaId}|${j.tipoApuesta}|${(j.numeros || []).slice().sort().join('-')}`;
      const prev = map.get(key);
      const monto = j.monto ?? 0;
      const factor = getMultiplicadorPago(j.tipoApuesta, j.loteriaId);
      const pp = Math.round(monto * factor);
      if (prev) {
        prev.monto += monto;
        prev.pagoPotencial += pp;
        prev.count += 1;
      } else {
        const numerosOrdenados = (j.numeros || []).slice().sort();
        map.set(key, {
          numero: numerosOrdenados.join(' - '),
          loteriaId: j.loteriaId,
          tipoApuesta: j.tipoApuesta,
          monto,
          pagoPotencial: pp,
          count: 1,
        });
      }
    }
  }
  const list: ExposicionNumero[] = Array.from(map.entries()).map(([_, v]) => {
    const exposicionMonto = v.monto;
    const exposicionPagoPotencial = v.pagoPotencial;
    const totalExposicion = exposicionMonto + exposicionPagoPotencial;
    let nivelRiesgo: NivelRiesgo = 'atencion';
    if (totalExposicion >= umbrales.exposicionNumeroMax * 2) nivelRiesgo = 'critico';
    else if (totalExposicion >= umbrales.exposicionNumeroMax) nivelRiesgo = 'alto';
    const loteria = contexto.loterias.find((l) => l.id === v.loteriaId);
    return {
      numero: v.numero,
      loteriaId: v.loteriaId,
      loteriaNombre: loteria?.nombre ?? `Lotería ${v.loteriaId}`,
      tipoApuesta: v.tipoApuesta,
      exposicionMonto: v.monto,
      exposicionPagoPotencial: v.pagoPotencial,
      cantidadApuestas: v.count,
      nivelRiesgo,
    };
  });
  list.sort((a, b) => b.exposicionMonto + b.exposicionPagoPotencial - (a.exposicionMonto + a.exposicionPagoPotencial));
  return list.slice(0, topN);
}

/** Combinaciones más riesgosas por tipo de jugada (quiniela, pale, tripleta, superpale) */
export function combinacionesRiesgosasPorTipo(
  tickets: Ticket[],
  contexto: Contexto,
  umbrales: UmbralesRiesgo,
  topPorTipo: number = 10
): Record<TipoApuesta, ExposicionNumero[]> {
  const todos = numerosMayorExposicion(tickets, contexto, umbrales, 500);
  const resultado: Record<TipoApuesta, ExposicionNumero[]> = {
    quiniela: [],
    pale: [],
    tripleta: [],
    superpale: [],
  };
  for (const tipo of ['quiniela', 'pale', 'tripleta', 'superpale'] as TipoApuesta[]) {
    resultado[tipo] = todos
      .filter((e) => e.tipoApuesta === tipo)
      .slice(0, topPorTipo);
  }
  return resultado;
}

/** Generar alertas automáticas según umbrales */
export function generarAlertas(
  tickets: Ticket[],
  periodo: 'dia' | 'semana' | 'mes',
  contexto: Contexto,
  umbrales: UmbralesRiesgo
): AlertaRiesgo[] {
  const alertas: AlertaRiesgo[] = [];
  const filtrados = filtrarTicketsPorRango(tickets, periodo);

  const base = (t: Ticket, j: Jugada): Omit<AlertaRiesgoBase, 'nivelRiesgo'> => {
    const cajeroId = contexto.jugadores.find((x) => x.id === t.jugadorId)?.cajeroId;
    const names = ctx(t.jugadorId, cajeroId, j.loteriaId, contexto);
    return {
      jugadorId: t.jugadorId,
      jugadorNombre: names.jugadorNombre,
      cajeroId: cajeroId ?? '',
      cajeroNombre: names.cajeroNombre,
      ticketId: t.id,
      ticketNumero: t.numero,
      loteriaId: j.loteriaId,
      loteriaNombre: names.loteriaNombre,
      tipoApuesta: j.tipoApuesta,
      numerosJugados: Array.isArray(j.numeros) ? j.numeros : [],
      montoApostado: j.monto,
      pagoPotencial: t.posiblePremio ?? 0,
      fecha: t.fecha,
      hora: t.hora,
    };
  };

  for (const t of filtrados) {
    const jugadas = Array.isArray(t.jugadas) ? t.jugadas : [];
    for (const j of jugadas) {
      if (j.monto >= umbrales.apuestaIndividualMax) {
        const nivel = calcularNivelRiesgo(
          j.monto,
          umbrales.apuestaIndividualMax,
          umbrales.apuestaIndividualMax * 2,
          umbrales.apuestaIndividualMax * 3
        );
        alertas.push({
          ...base(t, j),
          tipo: 'apuesta_individual',
          periodo,
          nivelRiesgo: nivel,
        } as AlertaApuestaIndividual);
      }
    }
    if (t.montoTotal >= umbrales.ticketMax) {
      const j = (Array.isArray(t.jugadas) ? t.jugadas : [])[0];
      if (j) {
        const nivel = calcularNivelRiesgo(
          t.montoTotal,
          umbrales.ticketMax,
          umbrales.ticketMax * 2,
          umbrales.ticketMax * 3
        );
        alertas.push({
          ...base(t, j),
          montoApostado: t.montoTotal,
          tipo: 'ticket_alto',
          periodo,
          nivelRiesgo: nivel,
        } as AlertaTicketAlto);
      }
    }
    const pp = t.posiblePremio ?? 0;
    if (pp >= umbrales.pagoPotencialMax) {
      const j = (Array.isArray(t.jugadas) ? t.jugadas : [])[0];
      if (j) {
        const nivel = calcularNivelRiesgo(
          pp,
          umbrales.pagoPotencialMax,
          umbrales.pagoPotencialMax * 2,
          umbrales.pagoPotencialMax * 3
        );
        alertas.push({
          ...base(t, j),
          pagoPotencial: pp,
          tipo: 'pago_potencial',
          periodo,
          nivelRiesgo: nivel,
        } as AlertaPagoPotencial);
      }
    }
  }

  return alertas;
}


/** Top apuestas individuales (para reporte) */
export function topApuestasIndividuales(
  tickets: Ticket[],
  periodo: 'dia' | 'semana' | 'mes',
  contexto: Contexto,
  topN: number
): Array<{
  jugadorNombre: string;
  cajeroNombre: string;
  ticketNumero: string;
  loteriaNombre: string;
  tipoApuesta: TipoApuesta;
  numeros: string[];
  monto: number;
  fecha: string;
  hora: string;
}> {
  const filtrados = filtrarTicketsPorRango(tickets, periodo);
  const list: Array<{ monto: number; ticket: Ticket; jugada: Jugada }> = [];
  for (const t of filtrados) {
    const jugadas = Array.isArray(t.jugadas) ? t.jugadas : [];
    for (const j of jugadas) {
      list.push({ monto: j.monto, ticket: t, jugada: j });
    }
  }
  list.sort((a, b) => b.monto - a.monto);
  const jugadores = Array.isArray(contexto.jugadores) ? contexto.jugadores : [];
  return list.slice(0, topN).map(({ ticket, jugada }) => {
    const cajeroId = jugadores.find((j) => j.id === ticket.jugadorId)?.cajeroId;
    const names = ctx(ticket.jugadorId, cajeroId, jugada.loteriaId, contexto);
    return {
      jugadorNombre: names.jugadorNombre,
      cajeroNombre: names.cajeroNombre,
      ticketNumero: ticket.numero,
      loteriaNombre: names.loteriaNombre,
      tipoApuesta: jugada.tipoApuesta,
      numeros: jugada.numeros,
      monto: jugada.monto,
      fecha: ticket.fecha,
      hora: ticket.hora,
    };
  });
}

/** Top tickets por monto total */
export function topTicketsAltos(
  tickets: Ticket[],
  periodo: 'dia' | 'semana' | 'mes',
  contexto: Contexto,
  topN: number
): Array<{
  jugadorNombre: string;
  cajeroNombre: string;
  ticketNumero: string;
  loteriaNombre: string;
  montoTotal: number;
  pagoPotencial: number;
  fecha: string;
  hora: string;
}> {
  const filtrados = filtrarTicketsPorRango(tickets, periodo);
  const sorted = [...filtrados].sort((a, b) => b.montoTotal - a.montoTotal).slice(0, topN);
  const jugadores = Array.isArray(contexto.jugadores) ? contexto.jugadores : [];
  return sorted.map((t) => {
    const cajeroId = jugadores.find((j) => j.id === t.jugadorId)?.cajeroId;
    const j = (Array.isArray(t.jugadas) ? t.jugadas : [])[0];
    const names = ctx(t.jugadorId, cajeroId, j?.loteriaId ?? '', contexto);
    return {
      jugadorNombre: names.jugadorNombre,
      cajeroNombre: names.cajeroNombre,
      ticketNumero: t.numero,
      loteriaNombre: names.loteriaNombre,
      montoTotal: t.montoTotal,
      pagoPotencial: t.posiblePremio ?? 0,
      fecha: t.fecha,
      hora: t.hora,
    };
  });
}

/** Top pagos potenciales */
export function topPagosPotenciales(
  tickets: Ticket[],
  periodo: 'dia' | 'semana' | 'mes',
  contexto: Contexto,
  topN: number
): Array<{
  jugadorNombre: string;
  cajeroNombre: string;
  ticketNumero: string;
  loteriaNombre: string;
  montoTicket: number;
  pagoPotencial: number;
  fecha: string;
  hora: string;
}> {
  const filtrados = filtrarTicketsPorRango(tickets, periodo).filter(
    (t) => t.posiblePremio != null && t.posiblePremio > 0
  );
  const sorted = [...filtrados].sort((a, b) => (b.posiblePremio ?? 0) - (a.posiblePremio ?? 0)).slice(0, topN);
  const jugadores = Array.isArray(contexto.jugadores) ? contexto.jugadores : [];
  return sorted.map((t) => {
    const cajeroId = jugadores.find((j) => j.id === t.jugadorId)?.cajeroId;
    const j = (Array.isArray(t.jugadas) ? t.jugadas : [])[0];
    const names = ctx(t.jugadorId, cajeroId, j?.loteriaId ?? '', contexto);
    return {
      jugadorNombre: names.jugadorNombre,
      cajeroNombre: names.cajeroNombre,
      ticketNumero: t.numero,
      loteriaNombre: names.loteriaNombre,
      montoTicket: t.montoTotal,
      pagoPotencial: t.posiblePremio ?? 0,
      fecha: t.fecha,
      hora: t.hora,
    };
  });
}
