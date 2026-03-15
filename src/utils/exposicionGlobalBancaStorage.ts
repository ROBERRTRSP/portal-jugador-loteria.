import type {
  Ticket,
  ExposicionGlobalBancaConfig,
  ExposicionGlobalBancaResumen,
  EstadoRiesgoGlobal,
  AccionAutomaticaLimite,
} from '../types';
import { getMultiplicadorPago } from './configPagosStorage';

const LS_EXPOSICION_GLOBAL_BANCA = 'admin_exposicion_global_banca';

export const ESTADO_RIESGO_GLOBAL_LABEL: Record<EstadoRiesgoGlobal, string> = {
  normal: 'Normal',
  atencion: 'Atención',
  riesgo_alto: 'Riesgo alto',
  riesgo_critico: 'Riesgo crítico',
  bloqueado: 'Bloqueado',
};

export const ACCION_AUTOMATICA_LIMITE_LABEL: Record<AccionAutomaticaLimite, string> = {
  solo_alertar: 'Solo alertar',
  restringir_montos: 'Restringir montos',
  bloquear_alto_riesgo: 'Bloquear jugadas de alto riesgo',
  bloquear_todo: 'Bloquear todo',
};

const DEFAULT_CONFIG: ExposicionGlobalBancaConfig = {
  capitalGlobalDisponible: 5000000,   // 50,000 USD en pts
  reservaMinima: 500000,             // 5,000 USD
  exposicionMaximaUtilizable: 4000000, // 40,000 USD
  umbralAlerta70: 70,
  umbralAlerta90: 90,
  umbralBloqueo100: 100,
  modoAccionAutomatica: 'solo_alertar',
};

function loadConfig(): ExposicionGlobalBancaConfig {
  try {
    const s = localStorage.getItem(LS_EXPOSICION_GLOBAL_BANCA);
    if (s) return JSON.parse(s);
  } catch (_) {}
  return { ...DEFAULT_CONFIG };
}

function saveConfig(config: ExposicionGlobalBancaConfig): void {
  localStorage.setItem(LS_EXPOSICION_GLOBAL_BANCA, JSON.stringify(config));
}

export function getExposicionGlobalBancaConfig(): ExposicionGlobalBancaConfig {
  return loadConfig();
}

export function setExposicionGlobalBancaConfig(config: ExposicionGlobalBancaConfig): void {
  saveConfig(config);
}

/**
 * Calcula la exposición global actual (en pts) como suma de pagos potenciales
 * de todos los tickets pendientes. Usa posiblePremio si existe, si no estima por jugadas.
 */
export function calcularExposicionGlobalActual(tickets: Ticket[]): number {
  const list = Array.isArray(tickets) ? tickets : [];
  let total = 0;
  for (const t of list) {
    if (t.estado !== 'pendiente') continue;
    if (t.posiblePremio != null && t.posiblePremio > 0) {
      total += t.posiblePremio;
      continue;
    }
    const jugadas = Array.isArray(t.jugadas) ? t.jugadas : [];
    for (const j of jugadas) {
      const monto = j.monto || 0;
      const factor = getMultiplicadorPago(j.tipoApuesta, j.loteriaId);
      total += Math.round(monto * factor);
    }
  }
  return total;
}

/**
 * Fórmulas:
 * - exposición_global_disponible = min(capital_global - reserva, exposicion_maxima_utilizable)
 * - disponible_restante = exposición_global_disponible - exposición_global_actual
 * - porcentaje_consumido = exposición_global_actual / exposición_global_disponible * 100
 */
export function getExposicionGlobalBancaResumen(
  config: ExposicionGlobalBancaConfig | null,
  exposicionGlobalActual: number
): ExposicionGlobalBancaResumen {
  const cfg = config ?? loadConfig();
  const capital = cfg.capitalGlobalDisponible;
  const reserva = cfg.reservaMinima;
  const maxUtilizable = cfg.exposicionMaximaUtilizable;

  const exposicionGlobalDisponible = Math.max(
    0,
    Math.min(capital - reserva, maxUtilizable)
  );
  const disponibleRestante = Math.max(0, exposicionGlobalDisponible - exposicionGlobalActual);
  const porcentajeConsumido =
    exposicionGlobalDisponible > 0
      ? (exposicionGlobalActual / exposicionGlobalDisponible) * 100
      : 0;

  let estadoRiesgo: EstadoRiesgoGlobal = 'normal';
  if (porcentajeConsumido >= cfg.umbralBloqueo100) estadoRiesgo = 'bloqueado';
  else if (porcentajeConsumido >= cfg.umbralAlerta90) estadoRiesgo = 'riesgo_alto';
  else if (porcentajeConsumido >= cfg.umbralAlerta70) estadoRiesgo = 'atencion';
  else estadoRiesgo = 'normal';
  // normal < 70, atencion 70-89, riesgo_alto 90-99, bloqueado 100+

  const alertasActivas: Array<70 | 90 | 100> = [];
  if (porcentajeConsumido >= cfg.umbralAlerta70) alertasActivas.push(70);
  if (porcentajeConsumido >= cfg.umbralAlerta90) alertasActivas.push(90);
  if (porcentajeConsumido >= cfg.umbralBloqueo100) alertasActivas.push(100);

  return {
    capitalGlobalDisponible: capital,
    reservaMinima: reserva,
    exposicionGlobalDisponible,
    exposicionGlobalActual,
    disponibleRestante,
    porcentajeConsumido,
    estadoRiesgo,
    alertasActivas,
  };
}
