import type {
  RestriccionExposicion,
  RestriccionExposicionConCalculo,
  HistorialRestriccionExposicion,
  EstadoRestriccion,
  TipoApuesta,
  Ticket,
  Lotería,
} from '../types';
import { getMultiplicadorPago } from './configPagosStorage';

const LS_RESTRICCIONES = 'admin_restricciones_exposicion';
const LS_HISTORIAL_RESTRICCIONES = 'admin_historial_restricciones_exposicion';

const ahora = () => new Date().toISOString();
const hoy = () => new Date().toISOString().split('T')[0];
const hora = () => new Date().toTimeString().split(' ')[0].substring(0, 5);

/** Clave única: quiniela = número 2 dígitos; pale/tripleta/superpale = números ordenados con "-" */
export function claveJugada(tipo: TipoApuesta, numeros: string[]): string {
  const n = (numeros || []).slice();
  if (tipo === 'quiniela') return (n[0] ?? '').padStart(2, '0');
  n.sort();
  return n.join('-');
}

/** Normalizar jugada para guardar (ej. "45", "12-34") */
export function normalizarJugada(tipo: TipoApuesta, numeros: string[]): string {
  return claveJugada(tipo, numeros);
}

/** Display: "45" o "12 - 34" */
export function jugadaDisplay(tipo: TipoApuesta, jugadaClave: string): string {
  if (tipo === 'quiniela') return jugadaClave.trim() || '—';
  return jugadaClave.replace(/-/g, ' - ');
}

export const TIPO_JUGADA_LABEL: Record<TipoApuesta, string> = {
  quiniela: 'Quiniela',
  pale: 'Palé',
  tripleta: 'Tripleta',
  superpale: 'Super Palé',
};

export const ESTADO_RESTRICCION_LABEL: Record<EstadoRestriccion, string> = {
  disponible: 'Disponible',
  cerca_del_limite: 'Cerca del límite',
  bloqueado_por_venta: 'Bloqueado por venta',
  bloqueado_por_exposicion: 'Bloqueado por exposición',
  bloqueado_manualmente: 'Bloqueado manualmente',
};

function loadRestricciones(): RestriccionExposicion[] {
  try {
    const s = localStorage.getItem(LS_RESTRICCIONES);
    if (s) return JSON.parse(s);
  } catch (_) {}
  return [];
}

function loadHistorial(): HistorialRestriccionExposicion[] {
  try {
    const s = localStorage.getItem(LS_HISTORIAL_RESTRICCIONES);
    if (s) return JSON.parse(s);
  } catch (_) {}
  return [];
}

function saveRestricciones(list: RestriccionExposicion[]) {
  localStorage.setItem(LS_RESTRICCIONES, JSON.stringify(list));
}

function saveHistorial(list: HistorialRestriccionExposicion[]) {
  localStorage.setItem(LS_HISTORIAL_RESTRICCIONES, JSON.stringify(list));
}

/** Calcula vendido actual y pago potencial para una jugada (tipo + jugadaClave + loteriaId) desde tickets */
export function calcularVendidoYPago(
  tickets: Ticket[],
  tipo: TipoApuesta,
  jugadaClave: string,
  loteriaId: string | null
): { vendidoActual: number; pagoPotencial: number } {
  const list = Array.isArray(tickets) ? tickets : [];
  let vendidoActual = 0;
  for (const t of list) {
    const jugadas = Array.isArray(t.jugadas) ? t.jugadas : [];
    for (const j of jugadas) {
      if (j.tipoApuesta !== tipo) continue;
      if (loteriaId != null && j.loteriaId !== loteriaId) continue;
      const clave = claveJugada(tipo, j.numeros || []);
      if (clave !== jugadaClave) continue;
      vendidoActual += j.monto || 0;
    }
  }
  const factor = getMultiplicadorPago(tipo, loteriaId ?? undefined);
  const pagoPotencial = Math.round(vendidoActual * factor);
  return { vendidoActual, pagoPotencial };
}

/** Calcula estado y porcentaje de riesgo según límites y si está bloqueado manual */
export function calcularEstadoRestriccion(
  limiteVenta: number,
  limiteExposicion: number,
  vendidoActual: number,
  pagoPotencial: number,
  bloqueadoManual: boolean
): { estado: EstadoRestriccion; riesgoPorcentaje: number } {
  if (bloqueadoManual) {
    return { estado: 'bloqueado_manualmente', riesgoPorcentaje: 100 };
  }
  const pctVenta = limiteVenta > 0 ? (vendidoActual / limiteVenta) * 100 : 0;
  const pctExp = limiteExposicion > 0 ? (pagoPotencial / limiteExposicion) * 100 : 0;
  const riesgoPorcentaje = Math.max(pctVenta, pctExp);

  if (vendidoActual >= limiteVenta) {
    return { estado: 'bloqueado_por_venta', riesgoPorcentaje: Math.max(riesgoPorcentaje, 100) };
  }
  if (pagoPotencial >= limiteExposicion) {
    return { estado: 'bloqueado_por_exposicion', riesgoPorcentaje: Math.max(riesgoPorcentaje, 100) };
  }
  if (riesgoPorcentaje >= 70) {
    return { estado: 'cerca_del_limite', riesgoPorcentaje };
  }
  return { estado: 'disponible', riesgoPorcentaje };
}

/** Alertas: true a 70%, 90%, 100% */
export function getNivelAlerta(riesgoPorcentaje: number): 'ok' | '70' | '90' | '100' {
  if (riesgoPorcentaje >= 100) return '100';
  if (riesgoPorcentaje >= 90) return '90';
  if (riesgoPorcentaje >= 70) return '70';
  return 'ok';
}

export function getRestricciones(filtro?: {
  tipoJugada?: TipoApuesta;
  loteriaId?: string | null;
}): RestriccionExposicion[] {
  let list = loadRestricciones();
  if (filtro?.tipoJugada) list = list.filter((r) => r.tipoJugada === filtro.tipoJugada);
  if (filtro?.loteriaId !== undefined) {
    if (filtro.loteriaId === null || filtro.loteriaId === '') list = list.filter((r) => !r.loteriaId);
    else list = list.filter((r) => r.loteriaId === filtro.loteriaId);
  }
  return list;
}

export function getRestriccionById(id: string): RestriccionExposicion | undefined {
  return loadRestricciones().find((r) => r.id === id);
}

/** Lista de restricciones con vendido/pago/estado/riesgo calculados */
export function getRestriccionesConCalculo(
  tickets: Ticket[],
  loterias: Lotería[],
  filtro?: { tipoJugada?: TipoApuesta; loteriaId?: string | null }
): RestriccionExposicionConCalculo[] {
  const list = getRestricciones(filtro);
  const loteriaMap = new Map((loterias || []).map((l) => [l.id, l.nombre]));
  return list.map((r) => {
    const { vendidoActual, pagoPotencial } = calcularVendidoYPago(
      tickets,
      r.tipoJugada,
      r.jugada,
      r.loteriaId
    );
    const { estado, riesgoPorcentaje } = calcularEstadoRestriccion(
      r.limiteVenta,
      r.limiteExposicion,
      vendidoActual,
      pagoPotencial,
      r.bloqueadoManual
    );
    return {
      ...r,
      estado,
      vendidoActual,
      pagoPotencialActual: pagoPotencial,
      riesgoPorcentaje,
      loteriaNombre: r.loteriaId ? loteriaMap.get(r.loteriaId) : 'Global',
    };
  });
}

export function crearRestriccion(
  datos: Omit<RestriccionExposicion, 'id' | 'estado' | 'fechaCreacion' | 'creadoPor' | 'ultimaModificacion' | 'modificadoPor'>,
  usuarioId: string,
  usuarioNombre: string,
  onAudit?: (log: { accion: string; entidadTipo: string; entidadId?: string; cambiosNuevos?: unknown }) => void
): RestriccionExposicion {
  const list = loadRestricciones();
  const now = ahora();
  const id = `restr-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const nueva: RestriccionExposicion = {
    ...datos,
    estado: 'disponible',
    id,
    fechaCreacion: now,
    creadoPor: usuarioNombre,
    ultimaModificacion: now,
    modificadoPor: usuarioNombre,
  };
  list.push(nueva);
  saveRestricciones(list);
  if (onAudit) {
    onAudit({
      accion: 'crear_restriccion_exposicion',
      entidadTipo: 'restriccion_exposicion',
      entidadId: id,
      cambiosNuevos: datos,
    });
  }
  return nueva;
}

export function guardarRestriccion(
  id: string,
  datos: Partial<Pick<RestriccionExposicion, 'limiteVenta' | 'limiteExposicion' | 'fechaInicio' | 'fechaFin' | 'aplicacion' | 'horarioDesde' | 'horarioHasta' | 'cajeroId'>>,
  usuarioId: string,
  usuarioNombre: string,
  onAudit?: (log: { accion: string; entidadTipo: string; entidadId?: string; cambiosAnteriores?: unknown; cambiosNuevos?: unknown }) => void
): void {
  const list = loadRestricciones();
  const idx = list.findIndex((r) => r.id === id);
  if (idx < 0) return;
  const anterior = list[idx];
  const cambios: Array<{ campo: string; valorAnterior: unknown; valorNuevo: unknown }> = [];
  (Object.keys(datos) as Array<keyof typeof datos>).forEach((k) => {
    if (datos[k] !== undefined && (anterior as any)[k] !== datos[k]) {
      cambios.push({ campo: k, valorAnterior: (anterior as any)[k], valorNuevo: datos[k] });
      (anterior as any)[k] = datos[k];
    }
  });
  anterior.ultimaModificacion = ahora();
  anterior.modificadoPor = usuarioNombre;
  list[idx] = anterior;
  saveRestricciones(list);

  const hist = loadHistorial();
  cambios.forEach((c) => {
    hist.push({
      id: `hist-restr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      restriccionId: id,
      campo: c.campo,
      valorAnterior: c.valorAnterior,
      valorNuevo: c.valorNuevo,
      fecha: hoy(),
      hora: hora(),
      usuarioId,
      usuarioNombre,
    });
  });
  saveHistorial(hist);

  if (onAudit && cambios.length > 0) {
    onAudit({
      accion: 'editar_restriccion_exposicion',
      entidadTipo: 'restriccion_exposicion',
      entidadId: id,
      cambiosAnteriores: Object.fromEntries(cambios.map((c) => [c.campo, c.valorAnterior])),
      cambiosNuevos: Object.fromEntries(cambios.map((c) => [c.campo, c.valorNuevo])),
    });
  }
}

export function setBloqueadoManual(
  id: string,
  bloqueado: boolean,
  usuarioId: string,
  usuarioNombre: string,
  onAudit?: (log: { accion: string; entidadTipo: string; entidadId?: string; cambiosNuevos?: unknown }) => void
): void {
  const list = loadRestricciones();
  const r = list.find((x) => x.id === id);
  if (!r) return;
  const valorAnterior = r.bloqueadoManual;
  r.bloqueadoManual = bloqueado;
  r.ultimaModificacion = ahora();
  r.modificadoPor = usuarioNombre;
  saveRestricciones(list);

  const hist = loadHistorial();
  hist.push({
    id: `hist-restr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    restriccionId: id,
    campo: 'bloqueadoManual',
    valorAnterior,
    valorNuevo: bloqueado,
    fecha: hoy(),
    hora: hora(),
    usuarioId,
    usuarioNombre,
  });
  saveHistorial(hist);

  if (onAudit) {
    onAudit({
      accion: bloqueado ? 'bloquear_restriccion' : 'desbloquear_restriccion',
      entidadTipo: 'restriccion_exposicion',
      entidadId: id,
      cambiosNuevos: { bloqueadoManual: bloqueado },
    });
  }
}

export function getHistorialRestriccion(restriccionId: string): HistorialRestriccionExposicion[] {
  return loadHistorial()
    .filter((h) => h.restriccionId === restriccionId)
    .sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));
}

/** Indica si una jugada está bloqueada por alguna restricción vigente (para rechazar apuestas) */
export function estaJugadaBloqueada(
  restricciones: RestriccionExposicionConCalculo[],
  tipo: TipoApuesta,
  jugadaClave: string,
  loteriaId: string
): boolean {
  const hoyStr = hoy();
  for (const r of restricciones) {
    if (r.tipoJugada !== tipo || r.jugada !== jugadaClave) continue;
    if (r.loteriaId != null && r.loteriaId !== loteriaId) continue;
    if (r.fechaInicio > hoyStr) continue;
    if (r.fechaFin != null && r.fechaFin < hoyStr) continue;
    if (r.estado === 'bloqueado_por_venta' || r.estado === 'bloqueado_por_exposicion' || r.estado === 'bloqueado_manualmente') {
      return true;
    }
  }
  return false;
}
