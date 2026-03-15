import type { Ticket, Lotería, NivelRiesgo, TipoApuesta, ExposicionGlobalJugada, ExposicionGlobalJugadaConLimite, FactoresPagoPorTipo, UmbralesExposicionGlobal, EstadoRestriccion } from '../types';
import type { RestriccionExposicion } from '../types';
import { getMultiplicadorPago } from './configPagosStorage';
import { getRestricciones, calcularEstadoRestriccion } from './restriccionesExposicionStorage';

export const FACTORES_PAGO_DEFAULT: FactoresPagoPorTipo = {
  quiniela: 60,
  pale: 300,
  tripleta: 5000,
  superpale: 100,
};

export const UMBRALES_EXPOSICION_GLOBAL_DEFAULT: UmbralesExposicionGlobal = {
  exposicionNetaMax: 500000,   // 5000 USD en pts
  pagoPotencialMax: 1000000,   // 10000 USD
  limiteRiesgoPorcentaje: 80,
};

function getRango(periodo: 'dia' | 'semana' | 'mes'): { desde: string; hasta: string } {
  const h = new Date();
  const hasta = h.toISOString().split('T')[0];
  if (periodo === 'dia') return { desde: hasta, hasta };
  const d = new Date(h);
  if (periodo === 'semana') d.setDate(d.getDate() - 7);
  else d.setMonth(d.getMonth() - 1);
  const desde = d.toISOString().split('T')[0];
  return { desde, hasta };
}

export function filtrarTicketsPorPeriodoYLoteria(
  tickets: Ticket[],
  periodo: 'dia' | 'semana' | 'mes',
  loteriaId?: string
): Ticket[] {
  const list = Array.isArray(tickets) ? tickets : [];
  const rango = getRango(periodo);
  return list.filter((t) => {
    if (!t || t.fecha < rango.desde || t.fecha > rango.hasta) return false;
    if (loteriaId) {
      const jugadas = Array.isArray(t.jugadas) ? t.jugadas : [];
      if (!jugadas.some((j) => j.loteriaId === loteriaId)) return false;
    }
    return true;
  });
}

/** Clave única para agrupar: quiniela = número; pale/tripleta/superpale = números ordenados */
function claveJugada(tipo: TipoApuesta, numeros: string[]): string {
  const n = (numeros || []).slice();
  if (tipo === 'quiniela') return (n[0] ?? '').padStart(2, '0');
  n.sort();
  return n.join('-');
}

/** Representación para mostrar */
function jugadaDisplay(tipo: TipoApuesta, numeros: string[]): string {
  const n = (numeros || []).slice();
  if (tipo === 'quiniela') return n[0] ?? '—';
  n.sort();
  return n.join(' - ');
}

function calcularNivelRiesgo(
  exposicionNeta: number,
  pagoPotencial: number,
  umbrales: UmbralesExposicionGlobal
): NivelRiesgo {
  const uExp = umbrales.exposicionNetaMax;
  const uPago = umbrales.pagoPotencialMax;
  if (exposicionNeta >= uExp * 2 || pagoPotencial >= uPago * 2) return 'critico';
  if (exposicionNeta >= uExp || pagoPotencial >= uPago) return 'alto';
  if (exposicionNeta >= uExp * 0.5 || pagoPotencial >= uPago * 0.5) return 'atencion';
  return 'atencion';
}

interface Opciones {
  periodo: 'dia' | 'semana' | 'mes';
  loteriaId?: string;
  factoresPago?: FactoresPagoPorTipo;
  umbrales?: UmbralesExposicionGlobal;
  topN?: number;
  loterias: Lotería[];
}

/**
 * Agrupa todas las jugadas del sistema por tipo y por combinación (global, no por ticket).
 * total_apostado_global = suma de montos a esa misma jugada
 * pago_potencial = total_apostado_global × factor del tipo
 * exposición_neta = pago_potencial - total_apostado_global
 */
export function calcularExposicionGlobalPorTipo(
  tickets: Ticket[],
  tipo: TipoApuesta,
  opciones: Opciones
): ExposicionGlobalJugada[] {
  const {
    periodo,
    loteriaId,
    factoresPago,
    umbrales = UMBRALES_EXPOSICION_GLOBAL_DEFAULT,
    topN = 20,
    loterias,
  } = opciones;

  const filtrados = filtrarTicketsPorPeriodoYLoteria(tickets, periodo, loteriaId);

  type Agregado = {
    totalApostado: number;
    ticketIds: Set<string>;
    jugadorIds: Set<string>;
    loteriaId: string;
    numeros: string[];
  };
  const map = new Map<string, Agregado>();

  for (const t of filtrados) {
    const jugadas = Array.isArray(t.jugadas) ? t.jugadas : [];
    for (const j of jugadas) {
      if (j.tipoApuesta !== tipo) continue;
      if (loteriaId && j.loteriaId !== loteriaId) continue;
      const key = `${j.loteriaId}|${claveJugada(tipo, j.numeros)}`;
      const prev = map.get(key);
      const monto = j.monto || 0;
      const numeros = (j.numeros || []).slice();
      if (prev) {
        prev.totalApostado += monto;
        prev.ticketIds.add(t.id);
        prev.jugadorIds.add(t.jugadorId);
      } else {
        map.set(key, {
          totalApostado: monto,
          ticketIds: new Set([t.id]),
          jugadorIds: new Set([t.jugadorId]),
          loteriaId: j.loteriaId,
          numeros,
        });
      }
    }
  }

  const loteriasList = Array.isArray(loterias) ? loterias : [];
  const resultado: ExposicionGlobalJugada[] = Array.from(map.entries()).map(([_, agg]) => {
    const totalApostadoGlobal = agg.totalApostado;
    const factorRow = (factoresPago != null && factoresPago[tipo] !== undefined)
      ? factoresPago[tipo]
      : getMultiplicadorPago(tipo, agg.loteriaId || undefined);
    const pagoPotencial = Math.round(totalApostadoGlobal * factorRow);
    const exposicionNeta = pagoPotencial - totalApostadoGlobal;
    const loteria = loteriasList.find((l) => l.id === agg.loteriaId);
    return {
      jugada: jugadaDisplay(tipo, agg.numeros),
      tipoApuesta: tipo,
      loteriaId: agg.loteriaId,
      loteriaNombre: loteria?.nombre ?? `Lotería ${agg.loteriaId}`,
      totalApostadoGlobal,
      cantidadTickets: agg.ticketIds.size,
      cantidadJugadores: agg.jugadorIds.size,
      pagoPotencial,
      exposicionNeta,
      nivelRiesgo: calcularNivelRiesgo(exposicionNeta, pagoPotencial, umbrales),
      jugadaClave: claveJugada(tipo, agg.numeros),
      ticketIds: Array.from(agg.ticketIds),
    };
  });

  resultado.sort((a, b) => {
    if (b.pagoPotencial !== a.pagoPotencial) return b.pagoPotencial - a.pagoPotencial;
    if (b.totalApostadoGlobal !== a.totalApostadoGlobal) return b.totalApostadoGlobal - a.totalApostadoGlobal;
    return b.exposicionNeta - a.exposicionNeta;
  });

  return resultado.slice(0, topN);
}

/** Top 20 para cada tipo (para sección y widget) */
export function getTop20GlobalPorTipo(
  tickets: Ticket[],
  opciones: Opciones
): Record<TipoApuesta, ExposicionGlobalJugada[]> {
  return {
    quiniela: calcularExposicionGlobalPorTipo(tickets, 'quiniela', { ...opciones, topN: 20 }),
    pale: calcularExposicionGlobalPorTipo(tickets, 'pale', { ...opciones, topN: 20 }),
    tripleta: calcularExposicionGlobalPorTipo(tickets, 'tripleta', { ...opciones, topN: 20 }),
    superpale: calcularExposicionGlobalPorTipo(tickets, 'superpale', { ...opciones, topN: 20 }),
  };
}

function jugadaClaveFromRow(row: ExposicionGlobalJugada): string {
  if (row.jugadaClave) return row.jugadaClave;
  if (row.tipoApuesta === 'quiniela') return row.jugada.padStart(2, '0');
  return row.jugada.replace(/\s*-\s*/g, '-');
}

function findRestriccionParaJugada(
  restricciones: RestriccionExposicion[],
  tipo: TipoApuesta,
  jugadaClave: string,
  loteriaId: string
): RestriccionExposicion | undefined {
  const conLoteria = restricciones.find(
    (r) => r.tipoJugada === tipo && r.jugada === jugadaClave && r.loteriaId === loteriaId
  );
  if (conLoteria) return conLoteria;
  return restricciones.find(
    (r) => r.tipoJugada === tipo && r.jugada === jugadaClave && (r.loteriaId == null || r.loteriaId === '')
  );
}

/**
 * Devuelve todas las jugadas de exposición global (sin límite topN por tipo) enriquecidas con
 * límite configurado, % consumido, margen restante y estado (desde restricciones o umbrales globales).
 */
export function getExposicionGlobalConLimites(
  tickets: Ticket[],
  opciones: Opciones & { topNPorTipo?: number }
): ExposicionGlobalJugadaConLimite[] {
  const topNPorTipo = opciones.topNPorTipo ?? 500;
  const restricciones = getRestricciones();
  const umbrales = opciones.umbrales ?? UMBRALES_EXPOSICION_GLOBAL_DEFAULT;
  const limiteDefault = umbrales.pagoPotencialMax;

  const todos: ExposicionGlobalJugadaConLimite[] = [];
  for (const tipo of ['quiniela', 'pale', 'tripleta', 'superpale'] as TipoApuesta[]) {
    const filas = calcularExposicionGlobalPorTipo(tickets, tipo, { ...opciones, topN: topNPorTipo });
    for (const row of filas) {
      const jugadaClave = jugadaClaveFromRow(row);
      const restriccion = findRestriccionParaJugada(restricciones, tipo, jugadaClave, row.loteriaId);
      const limiteConfigurado = restriccion ? restriccion.limiteExposicion : limiteDefault;
      const porcentajeConsumido = limiteConfigurado > 0 ? (row.pagoPotencial / limiteConfigurado) * 100 : 0;
      const margenRestante = Math.max(0, limiteConfigurado - row.pagoPotencial);

      let estado: EstadoRestriccion;
      if (restriccion) {
        const calc = calcularEstadoRestriccion(
          restriccion.limiteVenta,
          restriccion.limiteExposicion,
          row.totalApostadoGlobal,
          row.pagoPotencial,
          restriccion.bloqueadoManual
        );
        estado = calc.estado;
      } else {
        if (porcentajeConsumido >= 100) estado = 'bloqueado_por_exposicion';
        else if (porcentajeConsumido >= 70) estado = 'cerca_del_limite';
        else estado = 'disponible';
      }

      todos.push({
        ...row,
        jugadaClave,
        limiteConfigurado,
        porcentajeConsumido,
        margenRestante,
        estado,
        restriccionId: restriccion?.id,
      });
    }
  }

  todos.sort((a, b) => b.pagoPotencial - a.pagoPotencial);
  return todos;
}

/** Alertas automáticas: jugada en top 20 que supera umbrales o está cerca del límite */
export function alertasExposicionGlobal(
  top20PorTipo: Record<TipoApuesta, ExposicionGlobalJugada[]>,
  umbrales: UmbralesExposicionGlobal
): Array<{
  tipo: TipoApuesta;
  item: ExposicionGlobalJugada;
  motivo: string;
  motivoDetallado: string;
}> {
  const alertas: Array<{
    tipo: TipoApuesta;
    item: ExposicionGlobalJugada;
    motivo: string;
    motivoDetallado: string;
  }> = [];
  const limiteExp = umbrales.exposicionNetaMax * (umbrales.limiteRiesgoPorcentaje / 100);
  const limitePago = umbrales.pagoPotencialMax * (umbrales.limiteRiesgoPorcentaje / 100);
  const fmt = (n: number) => (n / 100).toFixed(2);

  for (const tipo of ['quiniela', 'pale', 'tripleta', 'superpale'] as TipoApuesta[]) {
    for (const item of top20PorTipo[tipo]) {
      const motivos: string[] = [];
      const detalle: string[] = [];
      if (item.exposicionNeta >= umbrales.exposicionNetaMax) {
        motivos.push('Supera umbral de exposición');
        detalle.push(`Exposición neta $${fmt(item.exposicionNeta)} (límite $${fmt(umbrales.exposicionNetaMax)})`);
      } else if (item.exposicionNeta >= limiteExp && item.exposicionNeta < umbrales.exposicionNetaMax) {
        motivos.push('Cerca del límite de exposición');
        detalle.push(`Exposición neta $${fmt(item.exposicionNeta)} (límite $${fmt(umbrales.exposicionNetaMax)}, ${umbrales.limiteRiesgoPorcentaje}% = $${fmt(limiteExp)})`);
      }
      if (item.pagoPotencial >= umbrales.pagoPotencialMax) {
        motivos.push('Supera pago potencial definido');
        detalle.push(`Pago potencial $${fmt(item.pagoPotencial)} (límite $${fmt(umbrales.pagoPotencialMax)})`);
      } else if (item.pagoPotencial >= limitePago && item.pagoPotencial < umbrales.pagoPotencialMax) {
        motivos.push('Cerca del límite de pago potencial');
        detalle.push(`Pago potencial $${fmt(item.pagoPotencial)} (límite $${fmt(umbrales.pagoPotencialMax)}, ${umbrales.limiteRiesgoPorcentaje}% = $${fmt(limitePago)})`);
      }
      const motivo = motivos.length > 0 ? motivos.join('; ') : 'Entra al Top 20';
      const prefijoLotería = `Lotería: ${item.loteriaNombre || `Lotería ${item.loteriaId}`}.`;
      const motivoDetallado = detalle.length > 0
        ? `${prefijoLotería} ${detalle.join('. ')}`
        : `${prefijoLotería} Total apostado $${fmt(item.totalApostadoGlobal)}, pago potencial $${fmt(item.pagoPotencial)}.`;
      alertas.push({ tipo, item, motivo, motivoDetallado });
    }
  }
  return alertas;
}

