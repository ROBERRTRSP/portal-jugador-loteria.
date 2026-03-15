import type { ConfigPago, HistorialConfigPago, TipoJugadaPago, VariantePago } from '../types';

const LS_CONFIG = 'admin_config_pagos';
const LS_HISTORIAL = 'admin_historial_config_pagos';

const hoy = () => new Date().toISOString().split('T')[0];
const ahora = () => new Date().toISOString();
const hora = () => new Date().toTimeString().split(' ')[0].substring(0, 5);

export const VARIANTES_LABEL: Record<string, string> = {
  '1er_premio': 'Quiniela 1er premio',
  '2do_premio': 'Quiniela 2do premio',
  '3er_premio': 'Quiniela 3er premio',
  '1ro_2do': 'Palé 1ro-2do',
  '1ro_3ro': 'Palé 1ro-3ro',
  '2do_3ro': 'Palé 2do-3ro',
  exacta: 'Tripleta exacta',
  '2_de_3': 'Tripleta 2 de 3',
  superpale: 'Super Palé',
};

export const TIPO_JUGADA_LABEL: Record<TipoJugadaPago, string> = {
  quiniela: 'Quiniela',
  pale: 'Palé',
  tripleta: 'Tripleta',
  superpale: 'Super Palé',
  especial: 'Especial',
};

function defaultConfigs(): ConfigPago[] {
  const vigencia = hoy();
  const now = ahora();
  const system = 'Sistema';
  const base = (tipo: TipoJugadaPago, variante: VariantePago, pago: number): ConfigPago => ({
    id: `cfg-${tipo}-${variante}-global`,
    tipoJugada: tipo,
    variante,
    pagoPorPeso: pago,
    loteriaId: null,
    estado: 'activo',
    vigenciaDesde: vigencia,
    ultimaModificacion: now,
    modificadoPor: system,
    fechaCreacion: now,
    creadoPor: system,
  });
  return [
    base('quiniela', '1er_premio', 60),
    base('quiniela', '2do_premio', 40),
    base('quiniela', '3er_premio', 25),
    base('pale', '1ro_2do', 300),
    base('pale', '1ro_3ro', 300),
    base('pale', '2do_3ro', 300),
    base('tripleta', 'exacta', 5000),
    base('tripleta', '2_de_3', 500),
    base('superpale', 'superpale', 100),
  ];
}

function loadConfigPagos(): ConfigPago[] {
  try {
    const s = localStorage.getItem(LS_CONFIG);
    if (s) return JSON.parse(s);
  } catch (_) {}
  const def = defaultConfigs();
  try {
    localStorage.setItem(LS_CONFIG, JSON.stringify(def));
  } catch (_) {}
  return def;
}

function loadHistorial(): HistorialConfigPago[] {
  try {
    const s = localStorage.getItem(LS_HISTORIAL);
    if (s) return JSON.parse(s);
  } catch (_) {}
  return [];
}

function saveConfigPagos(list: ConfigPago[]) {
  localStorage.setItem(LS_CONFIG, JSON.stringify(list));
}

function saveHistorial(list: HistorialConfigPago[]) {
  localStorage.setItem(LS_HISTORIAL, JSON.stringify(list));
}

export function getConfigPagos(filtro?: { loteriaId?: string | null; cajeroId?: string | null; tipoJugada?: TipoJugadaPago }): ConfigPago[] {
  let list = loadConfigPagos();
  if (filtro?.loteriaId !== undefined) {
    const lid = filtro.loteriaId;
    if (lid === null || lid === '') list = list.filter((c) => !c.loteriaId);
    else list = list.filter((c) => c.loteriaId === lid);
  }
  if (filtro?.cajeroId !== undefined) {
    const cid = filtro.cajeroId;
    if (cid === null || cid === '') list = list.filter((c) => !c.cajeroId);
    else list = list.filter((c) => c.cajeroId === cid);
  }
  if (filtro?.tipoJugada) list = list.filter((c) => c.tipoJugada === filtro.tipoJugada);
  return list;
}

export function getConfigPagoById(id: string): ConfigPago | undefined {
  return loadConfigPagos().find((c) => c.id === id);
}

export function getHistorialConfigPago(configPagoId: string): HistorialConfigPago[] {
  return loadHistorial()
    .filter((h) => h.configPagoId === configPagoId)
    .sort((a, b) => `${b.fecha} ${b.hora}`.localeCompare(`${a.fecha} ${a.hora}`));
}

export function guardarConfigPago(
  id: string,
  cambios: Partial<Pick<ConfigPago, 'pagoPorPeso' | 'estado' | 'vigenciaDesde' | 'vigenciaHasta'>>,
  usuarioId: string,
  usuarioNombre: string,
  onAudit: (log: { accion: string; entidadTipo: string; entidadId: string; cambiosAnteriores?: any; cambiosNuevos?: any }) => void
): ConfigPago | null {
  const list = loadConfigPagos();
  const idx = list.findIndex((c) => c.id === id);
  if (idx < 0) return null;
  const anterior = list[idx];
  const historialList = loadHistorial();
  const now = ahora();
  const hStr = hora();
  const fStr = hoy();

  const nuevo: ConfigPago = { ...anterior, ...cambios, ultimaModificacion: now, modificadoPor: usuarioNombre };
  (Object.keys(cambios) as Array<keyof typeof cambios>).forEach((campo) => {
    const va = (anterior as any)[campo];
    const vn = (nuevo as any)[campo];
    if (va !== vn) {
      historialList.push({
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        configPagoId: id,
        campo,
        valorAnterior: va,
        valorNuevo: vn,
        fecha: fStr,
        hora: hStr,
        usuarioId,
        usuarioNombre,
      });
    }
  });

  list[idx] = nuevo;
  saveConfigPagos(list);
  saveHistorial(historialList);
  onAudit({
    accion: 'config_pago_actualizar',
    entidadTipo: 'config_pago',
    entidadId: id,
    cambiosAnteriores: anterior,
    cambiosNuevos: nuevo,
  });
  return nuevo;
}

export function crearConfigPago(
  datos: Omit<ConfigPago, 'id' | 'fechaCreacion' | 'creadoPor' | 'ultimaModificacion' | 'modificadoPor'>,
  usuarioId: string,
  usuarioNombre: string,
  onAudit: (log: { accion: string; entidadTipo: string; entidadId: string; cambiosNuevos?: any }) => void
): ConfigPago {
  const list = loadConfigPagos();
  const now = ahora();
  const nuevo: ConfigPago = {
    ...datos,
    id: `cfg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    fechaCreacion: now,
    creadoPor: usuarioNombre,
    ultimaModificacion: now,
    modificadoPor: usuarioNombre,
  };
  list.push(nuevo);
  saveConfigPagos(list);
  onAudit({ accion: 'config_pago_crear', entidadTipo: 'config_pago', entidadId: nuevo.id, cambiosNuevos: nuevo });
  return nuevo;
}

export function aplicarGlobal(
  configPagoId: string,
  loteriaIds: string[],
  usuarioId: string,
  usuarioNombre: string,
  onAudit: (log: { accion: string; entidadTipo: string; entidadId?: string; cambiosNuevos?: any }) => void
): ConfigPago[] {
  const list = loadConfigPagos();
  const origen = list.find((c) => c.id === configPagoId);
  if (!origen || origen.loteriaId || origen.cajeroId) return [];
  const creados: ConfigPago[] = [];
  const now = ahora();
  loteriaIds.forEach((lid) => {
    if (list.some((c) => c.tipoJugada === origen.tipoJugada && c.variante === origen.variante && c.loteriaId === lid && !c.cajeroId))
      return;
    const nuevo: ConfigPago = {
      ...origen,
      id: `cfg-${origen.tipoJugada}-${origen.variante}-${lid}-${Date.now()}`,
      loteriaId: lid,
      cajeroId: undefined,
      fechaCreacion: now,
      creadoPor: usuarioNombre,
      ultimaModificacion: now,
      modificadoPor: usuarioNombre,
    };
    list.push(nuevo);
    creados.push(nuevo);
  });
  saveConfigPagos(list);
  onAudit({ accion: 'config_pago_aplicar_global', entidadTipo: 'config_pago', cambiosNuevos: { aplicados: creados.length } });
  return creados;
}

export function aplicarPorLotería(
  configPagoId: string,
  loteriaId: string,
  usuarioId: string,
  usuarioNombre: string,
  onAudit: (log: { accion: string; entidadTipo: string; entidadId: string; cambiosNuevos?: any }) => void
): ConfigPago | null {
  const list = loadConfigPagos();
  const origen = list.find((c) => c.id === configPagoId);
  if (!origen) return null;
  if (list.some((c) => c.tipoJugada === origen.tipoJugada && c.variante === origen.variante && c.loteriaId === loteriaId && !c.cajeroId))
    return null;
  const now = ahora();
  const nuevo: ConfigPago = {
    ...origen,
    id: `cfg-${origen.tipoJugada}-${origen.variante}-${loteriaId}-${Date.now()}`,
    loteriaId,
    cajeroId: undefined,
    fechaCreacion: now,
    creadoPor: usuarioNombre,
    ultimaModificacion: now,
    modificadoPor: usuarioNombre,
  };
  list.push(nuevo);
  saveConfigPagos(list);
  onAudit({ accion: 'config_pago_aplicar_loteria', entidadTipo: 'config_pago', entidadId: nuevo.id, cambiosNuevos: nuevo });
  return nuevo;
}

/** Copia una configuración de pago para un cajero (el cajero podrá tener su propio multiplicador). */
export function aplicarPorCajero(
  configPagoId: string,
  cajeroId: string,
  usuarioId: string,
  usuarioNombre: string,
  onAudit: (log: { accion: string; entidadTipo: string; entidadId: string; cambiosNuevos?: any }) => void
): ConfigPago | null {
  const list = loadConfigPagos();
  const origen = list.find((c) => c.id === configPagoId);
  if (!origen) return null;
  const yaExiste = list.some(
    (c) => c.tipoJugada === origen.tipoJugada && c.variante === origen.variante && c.cajeroId === cajeroId && c.loteriaId === (origen.loteriaId ?? null)
  );
  if (yaExiste) return null;
  const now = ahora();
  const nuevo: ConfigPago = {
    ...origen,
    id: `cfg-${origen.tipoJugada}-${origen.variante}-cajero-${cajeroId}-${Date.now()}`,
    cajeroId,
    loteriaId: origen.loteriaId,
    fechaCreacion: now,
    creadoPor: usuarioNombre,
    ultimaModificacion: now,
    modificadoPor: usuarioNombre,
  };
  list.push(nuevo);
  saveConfigPagos(list);
  onAudit({ accion: 'config_pago_aplicar_cajero', entidadTipo: 'config_pago', entidadId: nuevo.id, cambiosNuevos: nuevo });
  return nuevo;
}

export function toggleActivoConfigPago(
  id: string,
  usuarioId: string,
  usuarioNombre: string,
  onAudit: (log: { accion: string; entidadTipo: string; entidadId: string; cambiosAnteriores?: any; cambiosNuevos?: any }) => void
): ConfigPago | null {
  const list = loadConfigPagos();
  const idx = list.findIndex((c) => c.id === id);
  if (idx < 0) return null;
  const anterior = list[idx];
  const nuevoEstado = anterior.estado === 'activo' ? 'inactivo' : 'activo';
  return guardarConfigPago(id, { estado: nuevoEstado }, usuarioId, usuarioNombre, (log) =>
    onAudit({ ...log, entidadId: id, cambiosAnteriores: { estado: anterior.estado }, cambiosNuevos: { estado: nuevoEstado } })
  );
}

/** Obtener multiplicador de pago para tipo de apuesta (usa variante por defecto). Prioridad: cajero+loteria → cajero → loteria → global. */
export function getMultiplicadorPago(
  tipoJugada: 'quiniela' | 'pale' | 'tripleta' | 'superpale',
  loteriaId?: string | null,
  cajeroId?: string | null
): number {
  const varianteDefault: Record<string, VariantePago> = {
    quiniela: '1er_premio',
    pale: '1ro_2do',
    tripleta: 'exacta',
    superpale: 'superpale',
  };
  const variante = varianteDefault[tipoJugada];
  const list = loadConfigPagos().filter((c) => c.tipoJugada === tipoJugada && c.variante === variante && c.estado === 'activo');
  const match = (c: ConfigPago) => {
    if (cajeroId && c.cajeroId !== cajeroId) return false;
    if (!cajeroId && c.cajeroId) return false;
    if (loteriaId != null && loteriaId !== '' && c.loteriaId !== loteriaId) return false;
    if ((!loteriaId || loteriaId === '') && c.loteriaId) return false;
    return true;
  };
  const porCajeroYLoteria = cajeroId && loteriaId ? list.find((c) => c.cajeroId === cajeroId && c.loteriaId === loteriaId) : null;
  const porCajero = cajeroId ? list.find((c) => c.cajeroId === cajeroId && !c.loteriaId) : null;
  const porLoteria = loteriaId ? list.find((c) => !c.cajeroId && c.loteriaId === loteriaId) : null;
  const global = list.find((c) => !c.cajeroId && !c.loteriaId);
  const cfg = porCajeroYLoteria ?? porCajero ?? porLoteria ?? global;
  return cfg ? cfg.pagoPorPeso : (tipoJugada === 'quiniela' ? 60 : tipoJugada === 'pale' ? 300 : tipoJugada === 'tripleta' ? 5000 : 100);
}
