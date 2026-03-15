import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminData } from '../../../context/AdminDataContext';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import {
  getExposicionGlobalConLimites,
  UMBRALES_EXPOSICION_GLOBAL_DEFAULT,
} from '../../../utils/exposicionGlobalUtils';
import { fechaHoraCierreSorteo, sorteoAplicaHoy } from '../../../utils/sorteoHorario';
import type { NivelRiesgo, TipoApuesta, ExposicionGlobalJugadaConLimite, EstadoRestriccion } from '../../../types';
import type { Sorteo } from '../../../types';

const SEMAFORO: Record<NivelRiesgo, { bg: string; text: string; label: string }> = {
  atencion: { bg: 'bg-amber-100', text: 'text-amber-800', label: 'Atención' },
  alto: { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Riesgo alto' },
  critico: { bg: 'bg-red-100', text: 'text-red-800', label: 'Riesgo crítico' },
};

const PERIODO_LABEL: Record<'dia' | 'semana' | 'mes', string> = {
  dia: 'Hoy',
  semana: 'Últimos 7 días',
  mes: 'Últimos 30 días',
};

const TIPO_APUESTA_LABEL: Record<TipoApuesta, string> = {
  quiniela: 'Quiniela',
  pale: 'Palé',
  tripleta: 'Tripleta',
  superpale: 'Super Palé',
};

const ESTADO_DISPLAY: Record<EstadoRestriccion, string> = {
  disponible: 'Disponible',
  cerca_del_limite: 'Cerca del límite',
  bloqueado_por_venta: 'Bloqueada automática',
  bloqueado_por_exposicion: 'Bloqueada automática',
  bloqueado_manualmente: 'Bloqueada manual',
};

const ESTADO_STYLE: Record<EstadoRestriccion, string> = {
  disponible: 'bg-emerald-50 text-emerald-800',
  cerca_del_limite: 'bg-amber-50 text-amber-800',
  bloqueado_por_venta: 'bg-red-100 text-red-800',
  bloqueado_por_exposicion: 'bg-red-100 text-red-800',
  bloqueado_manualmente: 'bg-slate-200 text-slate-800',
};

type TabActivo = 'general' | TipoApuesta | 'cerca_del_limite' | 'bloqueadas';

function ptsToUsd(pts: number) {
  return (pts / 100).toFixed(2);
}

/** Formato compacto para montos grandes en USD (ej. 1365700 pts → $13.66K) */
function formatMonedaCompacto(pts: number): string {
  const usd = pts / 100;
  if (usd >= 1_000_000) return `$${(usd / 1_000_000).toFixed(2)}M`;
  if (usd >= 1_000) return `$${(usd / 1_000).toFixed(2)}K`;
  return `$${usd.toFixed(2)}`;
}

/** Porcentaje legible: valores altos con separador de miles o compacto */
function formatPorcentaje(pct: number): string {
  if (pct >= 1000) return `${(pct / 1000).toFixed(1)}k%`;
  if (pct >= 100) return pct.toFixed(0) + '%';
  return pct.toFixed(1) + '%';
}

function estadoDisplay(row: ExposicionGlobalJugadaConLimite): string {
  if (row.estado === 'disponible' && row.nivelRiesgo === 'atencion') return 'Atención';
  if (row.estado === 'cerca_del_limite' && row.porcentajeConsumido >= 90) return 'Restringida';
  return ESTADO_DISPLAY[row.estado];
}

function estadoStyle(row: ExposicionGlobalJugadaConLimite): string {
  if (row.estado === 'disponible' && row.nivelRiesgo === 'atencion') return 'bg-yellow-50 text-yellow-800';
  if (row.estado === 'cerca_del_limite' && row.porcentajeConsumido >= 90) return 'bg-orange-100 text-orange-800';
  return ESTADO_STYLE[row.estado];
}

export default function AlertasRiesgo() {
  const navigate = useNavigate();
  const { obtenerTickets, obtenerJugadores, loterias, sorteos } = useAdminData();
  const { tienePermiso } = useAdminAuth();
  const tickets = Array.isArray(obtenerTickets()) ? obtenerTickets() : [];
  const jugadores = Array.isArray(obtenerJugadores()) ? obtenerJugadores() : [];
  const loteriasList = Array.isArray(loterias) ? loterias : [];
  const sorteosList = Array.isArray(sorteos) ? sorteos : [];

  const [periodo, setPeriodo] = useState<'dia' | 'semana' | 'mes'>('semana');
  const [vistaGlobal, setVistaGlobal] = useState(true);
  const [loteriaFiltro, setLoteriaFiltro] = useState<string>('');
  const [tabActivo, setTabActivo] = useState<TabActivo>('general');
  const [modalDetalle, setModalDetalle] = useState<ExposicionGlobalJugadaConLimite | null>(null);
  const [modalJugadores, setModalJugadores] = useState<ExposicionGlobalJugadaConLimite | null>(null);
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const [filtroLoteriaId, setFiltroLoteriaId] = useState<string>('');
  const [filtroEstado, setFiltroEstado] = useState<string>('');
  const [filtroRiesgo, setFiltroRiesgo] = useState<string>('');
  const [busquedaJugada, setBusquedaJugada] = useState<string>('');
  const [filtroProximaEnCerrar, setFiltroProximaEnCerrar] = useState(false);

  const PAGE_SIZE = 20;
  const [paginaActual, setPaginaActual] = useState(1);

  /** Lotería/sorteo que cierra primero (menos tiempo restante) para el filtro "Solo lotería que cierra primero" */
  const proximaEnCerrar = useMemo(() => {
    const ahora = new Date();
    let mejor: { sorteo: Sorteo; cierre: Date; minutosRestantes: number } | null = null;
    sorteosList.forEach((sorteo) => {
      if (!sorteo.activo || !sorteoAplicaHoy(sorteo, ahora)) return;
      const cierre = fechaHoraCierreSorteo(sorteo, ahora);
      if (cierre <= ahora) return;
      const minutosRestantes = Math.floor((cierre.getTime() - ahora.getTime()) / 60000);
      if (!mejor || minutosRestantes < mejor.minutosRestantes) {
        mejor = { sorteo, cierre, minutosRestantes };
      }
    });
    return mejor;
  }, [sorteosList]);

  const opcionesExposicion = useMemo(
    () => ({
      periodo,
      loteriaId: vistaGlobal ? undefined : (loteriaFiltro || undefined),
      loterias: loteriasList,
      umbrales: UMBRALES_EXPOSICION_GLOBAL_DEFAULT,
      topNPorTipo: 500,
    }),
    [periodo, vistaGlobal, loteriaFiltro, loteriasList]
  );

  const exposicionConLimites = useMemo(
    () => getExposicionGlobalConLimites(tickets, opcionesExposicion),
    [tickets, opcionesExposicion]
  );

  const filasPorTab = useMemo(() => {
    if (tabActivo === 'general') return exposicionConLimites.slice(0, 100);
    if (tabActivo === 'cerca_del_limite') {
      return exposicionConLimites.filter((r) => r.estado === 'cerca_del_limite' || (r.estado === 'disponible' && r.porcentajeConsumido >= 70));
    }
    if (tabActivo === 'bloqueadas') {
      return exposicionConLimites.filter(
        (r) =>
          r.estado === 'bloqueado_por_venta' ||
          r.estado === 'bloqueado_por_exposicion' ||
          r.estado === 'bloqueado_manualmente'
      );
    }
    return exposicionConLimites.filter((r) => r.tipoApuesta === tabActivo);
  }, [exposicionConLimites, tabActivo]);

  const filasFiltradas = useMemo(() => {
    let list = filasPorTab;
    if (filtroProximaEnCerrar && proximaEnCerrar) {
      list = list.filter((r) => r.loteriaId === proximaEnCerrar.sorteo.loteriaId);
    } else if (filtroLoteriaId) {
      list = list.filter((r) => r.loteriaId === filtroLoteriaId);
    }
    if (filtroEstado) list = list.filter((r) => estadoDisplay(r) === filtroEstado);
    if (filtroRiesgo) list = list.filter((r) => SEMAFORO[r.nivelRiesgo].label === filtroRiesgo);
    if (busquedaJugada.trim()) {
      const q = busquedaJugada.trim().toLowerCase();
      list = list.filter((r) => (r.jugada || '').toLowerCase().includes(q));
    }
    return list;
  }, [filasPorTab, filtroProximaEnCerrar, proximaEnCerrar, filtroLoteriaId, filtroEstado, filtroRiesgo, busquedaJugada]);

  const totalPaginas = Math.max(1, Math.ceil(filasFiltradas.length / PAGE_SIZE));
  const filasPagina = useMemo(() => {
    const from = (paginaActual - 1) * PAGE_SIZE;
    return filasFiltradas.slice(from, from + PAGE_SIZE);
  }, [filasFiltradas, paginaActual]);

  useEffect(() => {
    setPaginaActual(1);
  }, [tabActivo, periodo, vistaGlobal, loteriaFiltro, filtroLoteriaId, filtroEstado, filtroRiesgo, busquedaJugada, filtroProximaEnCerrar]);

  const tieneFiltrosActivos = filtroProximaEnCerrar || filtroLoteriaId || filtroEstado || filtroRiesgo || busquedaJugada.trim();
  const limpiarFiltros = () => {
    setFiltroProximaEnCerrar(false);
    setFiltroLoteriaId('');
    setFiltroEstado('');
    setFiltroRiesgo('');
    setBusquedaJugada('');
    setPaginaActual(1);
  };

  const topPorTipo = useMemo(() => {
    const q = exposicionConLimites.filter((r) => r.tipoApuesta === 'quiniela')[0];
    const p = exposicionConLimites.filter((r) => r.tipoApuesta === 'pale')[0];
    const t = exposicionConLimites.filter((r) => r.tipoApuesta === 'tripleta')[0];
    const s = exposicionConLimites.filter((r) => r.tipoApuesta === 'superpale')[0];
    return { quiniela: q, pale: p, tripleta: t, superpale: s };
  }, [exposicionConLimites]);

  const mayorPagoGlobal = useMemo(() => exposicionConLimites[0] ?? null, [exposicionConLimites]);

  const jugadasBloqueadasCount = useMemo(
    () =>
      exposicionConLimites.filter(
        (r) =>
          r.estado === 'bloqueado_por_venta' ||
          r.estado === 'bloqueado_por_exposicion' ||
          r.estado === 'bloqueado_manualmente'
      ).length,
    [exposicionConLimites]
  );

  if (!tienePermiso('reportes.ver')) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <p className="text-red-600 font-medium">No tiene permisos para ver exposición y alertas</p>
        </div>
      </div>
    );
  }

  const exportarCSV = () => {
    const headers = [
      'Posición', 'Jugada', 'Lotería', 'Tipo', 'Total apostado', 'Tickets', 'Jugadores',
      'Pago potencial', 'Exposición neta', 'Límite config.', '% consumido', 'Margen rest.', 'Estado', 'Nivel riesgo',
    ];
    const rows = filasFiltradas.map((r, i) => [
      i + 1,
      r.jugada,
      r.loteriaNombre,
      TIPO_APUESTA_LABEL[r.tipoApuesta],
      ptsToUsd(r.totalApostadoGlobal),
      r.cantidadTickets,
      r.cantidadJugadores,
      ptsToUsd(r.pagoPotencial),
      ptsToUsd(r.exposicionNeta),
      ptsToUsd(r.limiteConfigurado),
      r.porcentajeConsumido.toFixed(1) + '%',
      ptsToUsd(r.margenRestante),
      estadoDisplay(r),
      SEMAFORO[r.nivelRiesgo].label,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `exposicion_global_${periodo}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const jugadoresParaFila = (row: ExposicionGlobalJugadaConLimite) => {
    if (!row.ticketIds || row.ticketIds.length === 0) return [];
    const ids = new Set<string>();
    tickets.forEach((t) => {
      if (row.ticketIds!.includes(t.id)) ids.add(t.jugadorId);
    });
    return Array.from(ids).map((id) => jugadores.find((j) => j.id === id)?.nombre ?? id).filter(Boolean);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Exposición Global y Alertas de Riesgo</h1>
          <p className="text-gray-600 mt-0.5 text-sm font-medium">Riesgo por jugada en toda la banca. Límites, margen y estado por combinación.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-gray-500">Período</span>
          <select
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value as 'dia' | 'semana' | 'mes')}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white shadow-sm"
          >
            <option value="dia">{PERIODO_LABEL.dia}</option>
            <option value="semana">{PERIODO_LABEL.semana}</option>
            <option value="mes">{PERIODO_LABEL.mes}</option>
          </select>
          <span className="text-xs font-medium text-gray-500 ml-2">Vista</span>
          <div className="flex rounded-lg border border-gray-300 overflow-hidden bg-white shadow-sm">
            <button
              type="button"
              onClick={() => { setVistaGlobal(true); setLoteriaFiltro(''); }}
              className={`px-3 py-2 text-sm font-medium ${vistaGlobal ? 'bg-primary-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
            >
              Global banca
            </button>
            <button
              type="button"
              onClick={() => setVistaGlobal(false)}
              className={`px-3 py-2 text-sm font-medium ${!vistaGlobal ? 'bg-primary-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
            >
              Por lotería
            </button>
          </div>
          {!vistaGlobal && (
            <select
              value={loteriaFiltro}
              onChange={(e) => setLoteriaFiltro(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white shadow-sm max-w-[180px]"
            >
              <option value="">Todas las loterías</option>
              {loteriasList.map((l) => (
                <option key={l.id} value={l.id}>{l.nombre}</option>
              ))}
            </select>
          )}
          <button onClick={exportarCSV} className="btn-secondary text-sm shadow-sm">
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Leyenda compacta */}
      <div className="rounded-lg border border-gray-200 bg-gray-100/80 px-3 py-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium">
          <span className="text-gray-600">Estados:</span>
          <span className="bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">Disponible</span>
          <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">Atención</span>
          <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">Cerca límite</span>
          <span className="bg-orange-100 text-orange-800 px-1.5 py-0.5 rounded">Restringida</span>
          <span className="bg-red-100 text-red-800 px-1.5 py-0.5 rounded">Bloq. auto</span>
          <span className="bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded">Bloq. manual</span>
          <span className="text-gray-400">|</span>
          <span className="text-gray-600">Riesgo:</span>
          <span className={`px-1.5 py-0.5 rounded ${SEMAFORO.atencion.bg} ${SEMAFORO.atencion.text}`}>Atención</span>
          <span className={`px-1.5 py-0.5 rounded ${SEMAFORO.alto.bg} ${SEMAFORO.alto.text}`}>Alto</span>
          <span className={`px-1.5 py-0.5 rounded ${SEMAFORO.critico.bg} ${SEMAFORO.critico.text}`}>Crítico</span>
        </div>
      </div>

      {/* Tarjetas superiores: más fáciles de leer */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-lg border-2 border-blue-200 bg-blue-50/50 p-3">
          <p className="text-[10px] font-bold text-blue-700 uppercase tracking-wide">Quiniela</p>
          <p className="font-mono font-bold text-gray-900 text-base mt-0.5">{topPorTipo.quiniela?.jugada ?? '—'}</p>
          <p className="text-sm font-bold text-gray-800">{topPorTipo.quiniela ? formatMonedaCompacto(topPorTipo.quiniela.pagoPotencial) : '—'}</p>
          <p className="text-xs text-gray-600">{topPorTipo.quiniela?.loteriaNombre ?? ''}</p>
        </div>
        <div className="rounded-lg border-2 border-green-200 bg-green-50/50 p-3">
          <p className="text-[10px] font-bold text-green-700 uppercase tracking-wide">Palé</p>
          <p className="font-mono font-bold text-gray-900 text-base mt-0.5">{topPorTipo.pale?.jugada ?? '—'}</p>
          <p className="text-sm font-bold text-gray-800">{topPorTipo.pale ? formatMonedaCompacto(topPorTipo.pale.pagoPotencial) : '—'}</p>
          <p className="text-xs text-gray-600">{topPorTipo.pale?.loteriaNombre ?? ''}</p>
        </div>
        <div className="rounded-lg border-2 border-purple-200 bg-purple-50/50 p-3">
          <p className="text-[10px] font-bold text-purple-700 uppercase tracking-wide">Tripleta</p>
          <p className="font-mono font-bold text-gray-900 text-base mt-0.5">{topPorTipo.tripleta?.jugada ?? '—'}</p>
          <p className="text-sm font-bold text-gray-800">{topPorTipo.tripleta ? formatMonedaCompacto(topPorTipo.tripleta.pagoPotencial) : '—'}</p>
          <p className="text-xs text-gray-600">{topPorTipo.tripleta?.loteriaNombre ?? ''}</p>
        </div>
        <div className="rounded-lg border-2 border-amber-200 bg-amber-50/50 p-3">
          <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wide">Super Palé</p>
          <p className="font-mono font-bold text-gray-900 text-base mt-0.5">{topPorTipo.superpale?.jugada ?? '—'}</p>
          <p className="text-sm font-bold text-gray-800">{topPorTipo.superpale ? formatMonedaCompacto(topPorTipo.superpale.pagoPotencial) : '—'}</p>
          <p className="text-xs text-gray-600">{topPorTipo.superpale?.loteriaNombre ?? ''}</p>
        </div>
        <div className="rounded-lg border-2 border-indigo-200 bg-indigo-50/50 p-3">
          <p className="text-[10px] font-bold text-indigo-700 uppercase tracking-wide">Mayor pago</p>
          <p className="text-lg font-bold text-gray-900 mt-0.5">{mayorPagoGlobal ? formatMonedaCompacto(mayorPagoGlobal.pagoPotencial) : '—'}</p>
          <p className="text-xs text-gray-600">{mayorPagoGlobal ? `${TIPO_APUESTA_LABEL[mayorPagoGlobal.tipoApuesta]} · ${mayorPagoGlobal.jugada}` : ''}</p>
        </div>
        <div className="rounded-lg border-2 border-red-200 bg-red-50/50 p-3">
          <p className="text-[10px] font-bold text-red-700 uppercase tracking-wide">Bloqueadas</p>
          <p className="text-2xl font-bold text-gray-900 mt-0.5">{jugadasBloqueadasCount}</p>
          <p className="text-xs text-gray-600">por límite o manual</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-1 overflow-x-auto" aria-label="Tabs">
          {[
            { id: 'general' as TabActivo, label: 'Vista General' },
            { id: 'quiniela' as TabActivo, label: 'Quiniela' },
            { id: 'pale' as TabActivo, label: 'Palé' },
            { id: 'tripleta' as TabActivo, label: 'Tripleta' },
            { id: 'superpale' as TabActivo, label: 'Super Palé' },
            { id: 'cerca_del_limite' as TabActivo, label: 'Cerca del límite' },
            { id: 'bloqueadas' as TabActivo, label: 'Bloqueadas' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTabActivo(t.id)}
              className={`whitespace-nowrap px-4 py-3 text-sm font-bold border-b-2 -mb-px ${
                tabActivo === t.id
                  ? 'border-primary-600 text-primary-600 bg-primary-50/30'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Opción Filtrar */}
      <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => setMostrarFiltros((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-2.5 text-left font-bold text-gray-700 hover:bg-gray-50"
        >
          <span className="flex items-center gap-2">
            Filtrar
            {tieneFiltrosActivos && <span className="bg-primary-100 text-primary-800 text-xs px-1.5 py-0.5 rounded">activos</span>}
          </span>
          <span className="text-gray-400">{mostrarFiltros ? '▼' : '▶'}</span>
        </button>
        {mostrarFiltros && (
          <div className="border-t border-gray-200 bg-gray-50/50 px-4 py-3 flex flex-wrap items-end gap-3">
            {proximaEnCerrar && (
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={filtroProximaEnCerrar}
                  onChange={(e) => {
                    setFiltroProximaEnCerrar(e.target.checked);
                    if (e.target.checked) setFiltroLoteriaId('');
                  }}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900">
                  Solo lotería que cierra primero
                </span>
                <span className="text-xs text-amber-700 font-medium">
                  ({loteriasList.find((l) => l.id === proximaEnCerrar.sorteo.loteriaId)?.nombre ?? 'Lotería'} · cierra en {proximaEnCerrar.minutosRestantes} min)
                </span>
              </label>
            )}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-0.5">Lotería</label>
              <select
                value={filtroProximaEnCerrar && proximaEnCerrar ? proximaEnCerrar.sorteo.loteriaId : filtroLoteriaId}
                onChange={(e) => {
                  const v = e.target.value;
                  setFiltroLoteriaId(v);
                  if (v) setFiltroProximaEnCerrar(false);
                }}
                disabled={filtroProximaEnCerrar}
                className="px-2 py-1.5 border border-gray-300 rounded text-sm bg-white min-w-[140px] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <option value="">Todas</option>
                {loteriasList.map((l) => (
                  <option key={l.id} value={l.id}>{l.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-0.5">Estado</label>
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                className="px-2 py-1.5 border border-gray-300 rounded text-sm bg-white min-w-[160px]"
              >
                <option value="">Todos</option>
                <option value="Disponible">Disponible</option>
                <option value="Atención">Atención</option>
                <option value="Cerca del límite">Cerca del límite</option>
                <option value="Restringida">Restringida</option>
                <option value="Bloqueada automática">Bloqueada automática</option>
                <option value="Bloqueada manual">Bloqueada manual</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-0.5">Riesgo</label>
              <select
                value={filtroRiesgo}
                onChange={(e) => setFiltroRiesgo(e.target.value)}
                className="px-2 py-1.5 border border-gray-300 rounded text-sm bg-white min-w-[120px]"
              >
                <option value="">Todos</option>
                <option value="Atención">Atención</option>
                <option value="Riesgo alto">Riesgo alto</option>
                <option value="Riesgo crítico">Riesgo crítico</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-0.5">Buscar jugada</label>
              <input
                type="text"
                value={busquedaJugada}
                onChange={(e) => setBusquedaJugada(e.target.value)}
                placeholder="Ej. 24 - 24 - 99"
                className="px-2 py-1.5 border border-gray-300 rounded text-sm bg-white min-w-[140px]"
              />
            </div>
            {tieneFiltrosActivos && (
              <button type="button" onClick={limpiarFiltros} className="text-sm font-medium text-primary-600 hover:text-primary-800">
                Limpiar filtros
              </button>
            )}
            <p className="text-xs text-gray-500 w-full mt-0.5">{filasFiltradas.length} resultado{filasFiltradas.length !== 1 ? 's' : ''}</p>
          </div>
        )}
      </div>

      {/* Listado compacto: jugada · monto · riesgo (estilo referencia) */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden flex flex-col min-h-0">
        {filasFiltradas.length === 0 ? (
          <div className="px-6 py-12 text-center text-gray-500">
            No hay jugadas que coincidan con los filtros.
          </div>
        ) : (
          <>
            <div className="min-w-0 overflow-auto max-h-[85vh] p-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {filasPagina.map((row) => {
                  const sem = SEMAFORO[row.nivelRiesgo];
                  const riesgoCorto = row.nivelRiesgo === 'critico' ? 'Crítico' : row.nivelRiesgo === 'alto' ? 'Alto' : 'Atención';
                  return (
                    <div
                      key={`${row.tipoApuesta}-${row.loteriaId}-${row.jugadaClave}`}
                      className="rounded-lg border border-slate-200 bg-white p-3 hover:border-slate-300 hover:bg-slate-50/80 shadow-sm transition-colors"
                    >
                      <div className="font-mono text-lg font-bold text-slate-900 tracking-wide truncate" title={row.jugada || '—'}>
                        {row.jugada || '—'}
                      </div>
                      <div className="mt-1 font-semibold tabular-nums text-slate-900">
                        ${ptsToUsd(row.totalApostadoGlobal)}
                      </div>
                      <div className="mt-1.5">
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${sem.bg} ${sem.text}`}>
                          {riesgoCorto}
                        </span>
                      </div>
                      <p className="mt-1 text-[10px] text-slate-400 truncate">
                        {row.loteriaNombre} · {TIPO_APUESTA_LABEL[row.tipoApuesta]}
                      </p>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap gap-x-2 gap-y-1">
                        <button type="button" onClick={(e) => { e.stopPropagation(); setModalDetalle(row); }} className="text-[10px] font-medium text-primary-600 hover:text-primary-700">Detalle</button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); setModalJugadores(row); }} className="text-[10px] text-slate-500 hover:text-slate-700">Jugadores</button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); navigate(`/admin/tickets?tipoApuesta=${row.tipoApuesta}&fecha=${periodo === 'dia' ? 'hoy' : ''}`); }} className="text-[10px] text-slate-500 hover:text-slate-700">Tickets</button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); navigate('/admin/restricciones-exposicion'); }} className="text-[10px] text-slate-500 hover:text-slate-700">Restringir</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Paginación */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-5 py-3 border-t border-slate-200 bg-slate-50">
              <p className="text-sm font-medium text-slate-600">
                Mostrando <span className="font-semibold text-slate-900">{(paginaActual - 1) * PAGE_SIZE + 1}–{Math.min(paginaActual * PAGE_SIZE, filasFiltradas.length)}</span> de <span className="font-semibold text-slate-900">{filasFiltradas.length}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPaginaActual((p) => Math.max(1, p - 1))}
                  disabled={paginaActual <= 1}
                  className="px-3 py-2 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Anterior
                </button>
                <span className="text-sm text-slate-600 min-w-[100px] text-center">
                  Página {paginaActual} de {totalPaginas}
                </span>
                <button
                  type="button"
                  onClick={() => setPaginaActual((p) => Math.min(totalPaginas, p + 1))}
                  disabled={paginaActual >= totalPaginas}
                  className="px-3 py-2 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Siguiente
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal detalle */}
      {modalDetalle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setModalDetalle(null)}>
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-gray-900">Detalle de jugada</h3>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <dt className="text-gray-500">Jugada</dt><dd className="font-mono font-semibold text-gray-900">{modalDetalle.jugada || '—'}</dd>
              <dt className="text-gray-500">Tipo</dt><dd>{TIPO_APUESTA_LABEL[modalDetalle.tipoApuesta]}</dd>
              <dt className="text-gray-500">Lotería</dt><dd>{modalDetalle.loteriaNombre}</dd>
              <dt className="text-gray-500">Total apostado</dt><dd className="tabular-nums">${ptsToUsd(modalDetalle.totalApostadoGlobal)}</dd>
              <dt className="text-gray-500">Tickets / Jugadores</dt><dd>{modalDetalle.cantidadTickets} / {modalDetalle.cantidadJugadores}</dd>
              <dt className="text-gray-500">Pago potencial</dt><dd className="font-medium tabular-nums">${ptsToUsd(modalDetalle.pagoPotencial)}</dd>
              <dt className="text-gray-500">Exposición neta</dt><dd className="tabular-nums">${ptsToUsd(modalDetalle.exposicionNeta)}</dd>
              <dt className="text-gray-500">Límite configurado</dt><dd className="tabular-nums">${ptsToUsd(modalDetalle.limiteConfigurado)}</dd>
              <dt className="text-gray-500">% consumido</dt><dd className="tabular-nums">{modalDetalle.porcentajeConsumido.toFixed(1)}%</dd>
              <dt className="text-gray-500">Margen restante</dt><dd className="tabular-nums">${ptsToUsd(modalDetalle.margenRestante)}</dd>
              <dt className="text-gray-500">Estado</dt><dd><span className={`px-2 py-0.5 rounded text-xs font-medium ${estadoStyle(modalDetalle)}`}>{estadoDisplay(modalDetalle)}</span></dd>
            </dl>
            <div className="flex justify-end pt-2">
              <button type="button" onClick={() => setModalDetalle(null)} className="btn-primary">Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal jugadores */}
      {modalJugadores && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setModalJugadores(null)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Jugadores en esta jugada</h3>
            <p className="text-sm text-gray-500 mb-3">{modalJugadores.jugada} · {TIPO_APUESTA_LABEL[modalJugadores.tipoApuesta]}</p>
            <ul className="space-y-1 max-h-60 overflow-y-auto">
              {jugadoresParaFila(modalJugadores).map((nombre, idx) => (
                <li key={idx} className="text-sm text-gray-700">{nombre}</li>
              ))}
              {jugadoresParaFila(modalJugadores).length === 0 && <li className="text-gray-500">Sin datos de jugadores</li>}
            </ul>
            <div className="flex justify-end pt-4">
              <button type="button" onClick={() => setModalJugadores(null)} className="btn-primary">Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
