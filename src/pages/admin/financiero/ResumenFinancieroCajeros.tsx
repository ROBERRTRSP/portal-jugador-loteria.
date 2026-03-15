import { useMemo, useState } from 'react';
import { useAdminData } from '../../../context/AdminDataContext';
import {
  calcularMetricasCajero,
  resumenPeriodo,
  auditFinancieraCajero,
  MetricasCajero,
  SemaforoCajero,
} from '../../../utils/finanzasCajero';
import { Jugador } from '../../../types';

const pts = (n: number) => `$${(n / 100).toFixed(2)}`;

const LEGEND: { key: SemaforoCajero; label: string; color: string; bg: string }[] = [
  { key: 'al_dia', label: 'Al día', color: 'text-emerald-700', bg: 'bg-emerald-500' },
  { key: 'comision_alta', label: 'Comisión pendiente alta', color: 'text-amber-800', bg: 'bg-amber-500' },
  { key: 'balance_alto', label: 'Balance alto por entregar', color: 'text-orange-800', bg: 'bg-orange-500' },
  { key: 'poca_actividad', label: 'Poca actividad (+7 d)', color: 'text-slate-600', bg: 'bg-slate-400' },
  { key: 'alerta', label: 'Alerta / diferencia', color: 'text-red-700', bg: 'bg-red-500' },
];

function inicioFinSemana(d: Date) {
  const x = new Date(d);
  const day = x.getDay();
  const diff = x.getDate() - day + (day === 0 ? -6 : 1);
  const start = new Date(x.setDate(diff));
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return {
    inicio: start.toISOString().split('T')[0],
    fin: end.toISOString().split('T')[0],
  };
}

function inicioFinMes(d: Date) {
  const inicio = new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
  const fin = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
  return { inicio, fin };
}

export default function ResumenFinancieroCajeros() {
  const { cajeros, jugadores, movimientos, tickets, auditLogs, obtenerLiquidacionesCajero } = useAdminData();
  const [filtroNombre, setFiltroNombre] = useState('');
  const [filtroUsuario, setFiltroUsuario] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'todos' | 'activo' | 'inactivo'>('todos');
  /** Comisión pendiente mínima (USD) */
  const [filtroComisionMin, setFiltroComisionMin] = useState('');
  /** % comisión mínimo del cajero */
  const [filtroPctComision, setFiltroPctComision] = useState('');
  const [orden, setOrden] = useState<
    'nombre' | 'balance_desc' | 'comision_pendiente_desc' | 'comision_desc' | 'jugado_desc'
  >('nombre');
  const [detalle, setDetalle] = useState<MetricasCajero | null>(null);
  const [tabDetalle, setTabDetalle] = useState<
    | 'dia'
    | 'semana'
    | 'mes'
    | 'recargas'
    | 'jugadas'
    | 'premios'
    | 'comisiones'
    | 'tickets'
    | 'jugadores'
    | 'auditoria'
    | 'liquidaciones'
  >('dia');

  const hoy = new Date().toISOString().split('T')[0];
  const sem = inicioFinSemana(new Date());
  const mes = inicioFinMes(new Date());

  const filas = useMemo(() => {
    return cajeros
      .filter((c) => c.rol !== 'admin')
      .map((c) => calcularMetricasCajero(c, jugadores, movimientos, tickets, auditLogs));
  }, [cajeros, jugadores, movimientos, tickets, auditLogs]);

  const filtradas = useMemo(() => {
    let r = [...filas];
    const n = filtroNombre.trim().toLowerCase();
    const u = filtroUsuario.trim().toLowerCase();
    if (n) r = r.filter((x) => x.cajero.nombre.toLowerCase().includes(n));
    if (u) r = r.filter((x) => x.cajero.usuario.toLowerCase().includes(u));
    if (filtroEstado === 'activo') r = r.filter((x) => x.cajero.estado === 'activo');
    if (filtroEstado === 'inactivo') r = r.filter((x) => x.cajero.estado === 'inactivo');
    if (filtroComisionMin) {
      const min = parseFloat(filtroComisionMin) * 100;
      if (!Number.isNaN(min)) r = r.filter((x) => x.comisionPendiente >= min);
    }
    if (filtroPctComision) {
      const p = parseFloat(filtroPctComision);
      if (!Number.isNaN(p)) r = r.filter((x) => x.porcentajeComision >= p);
    }
    if (orden === 'balance_desc') r.sort((a, b) => b.balancePorEntregar - a.balancePorEntregar);
    else if (orden === 'comision_pendiente_desc' || orden === 'comision_desc')
      r.sort((a, b) => b.comisionPendiente - a.comisionPendiente);
    else if (orden === 'jugado_desc') r.sort((a, b) => b.totalJugado - a.totalJugado);
    else r.sort((a, b) => a.cajero.nombre.localeCompare(b.cajero.nombre));
    return r;
  }, [filas, filtroNombre, filtroUsuario, filtroEstado, filtroComisionMin, filtroPctComision, orden]);

  const jugadoresDetalle = useMemo(() => {
    if (!detalle) return [];
    return jugadores.filter((j) => detalle.jugadorIds.includes(j.id));
  }, [detalle, jugadores]);

  const resDia = detalle
    ? resumenPeriodo(detalle.jugadorIds, movimientos, tickets, hoy, hoy)
    : null;
  const resSem = detalle
    ? resumenPeriodo(detalle.jugadorIds, movimientos, tickets, sem.inicio, sem.fin)
    : null;
  const resMes = detalle
    ? resumenPeriodo(detalle.jugadorIds, movimientos, tickets, mes.inicio, mes.fin)
    : null;
  const audits = detalle ? auditFinancieraCajero(detalle.cajero, auditLogs).slice(0, 80) : [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Resumen financiero por cajero</h2>
        <p className="text-sm text-gray-600 mt-1">
          Comisión generada = total jugado × % comisión. Pendiente = generada − pagada. Balance por entregar =
          recargas − premios − comisión pagada ± ajustes.
        </p>
      </div>

      {/* Semáforos leyenda */}
      <div className="flex flex-wrap gap-3 p-4 bg-gray-50 rounded-xl border border-gray-200">
        <span className="text-xs font-semibold text-gray-500 uppercase w-full sm:w-auto">Semáforo:</span>
        {LEGEND.map((L) => (
          <div key={L.key} className="flex items-center gap-2 text-xs">
            <span className={`w-3 h-3 rounded-full ${L.bg} ring-2 ring-white shadow`} />
            <span className={L.color}>{L.label}</span>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="card p-4">
        <h3 className="text-sm font-semibold text-gray-800 mb-3">Filtros y orden</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-3">
          <div>
            <label className="text-xs text-gray-500">Nombre</label>
            <input
              className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
              value={filtroNombre}
              onChange={(e) => setFiltroNombre(e.target.value)}
              placeholder="Buscar…"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500">Usuario</label>
            <input
              className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
              value={filtroUsuario}
              onChange={(e) => setFiltroUsuario(e.target.value)}
              placeholder="Buscar…"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500">Estado</label>
            <select
              className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value as typeof filtroEstado)}
            >
              <option value="todos">Todos</option>
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Comisión pendiente mín. (USD)</label>
            <input
              type="number"
              step="0.01"
              className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
              value={filtroComisionMin}
              onChange={(e) => setFiltroComisionMin(e.target.value)}
              placeholder="0"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500">% comisión mín.</label>
            <input
              type="number"
              step="0.5"
              className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
              value={filtroPctComision}
              onChange={(e) => setFiltroPctComision(e.target.value)}
              placeholder="Ej. 5"
            />
          </div>
          <div className="sm:col-span-2 xl:col-span-2">
            <label className="text-xs text-gray-500">Ordenar por</label>
            <select
              className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
              value={orden}
              onChange={(e) => setOrden(e.target.value as typeof orden)}
            >
              <option value="nombre">Nombre</option>
              <option value="balance_desc">Mayor balance por entregar</option>
              <option value="comision_pendiente_desc">Mayor balance pendiente (comisión)</option>
              <option value="comision_desc">Mayor comisión pendiente</option>
              <option value="jugado_desc">Mayor volumen jugado</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-800 text-white text-left">
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase tracking-wide">
                  Semáforo
                </th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase">Cajero</th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase">Usuario</th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase">Teléfono</th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase">Estado</th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase">% com.</th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase text-right">
                  Recargado
                </th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase text-right">
                  Jugado
                </th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase text-right">
                  Premios
                </th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase text-right">
                  Com. gen.
                </th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase text-right">
                  Com. pag.
                </th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase text-right">
                  Com. pend.
                </th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase text-right">
                  Balance entreg.
                </th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase text-center">
                  Tickets
                </th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase text-center">
                  Jug.
                </th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase">Últ. act.</th>
                <th className="px-3 py-3 whitespace-nowrap text-xs font-semibold uppercase">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {filtradas.map((row) => (
                <tr key={row.cajero.id} className="hover:bg-slate-50/80">
                  <td className="px-3 py-2 whitespace-nowrap">
                    <div className="flex flex-wrap gap-1 max-w-[72px]">
                      {row.semaforos.map((s) => {
                        const L = LEGEND.find((l) => l.key === s);
                        return (
                          <span
                            key={s}
                            title={L?.label}
                            className={`w-2.5 h-2.5 rounded-full ${L?.bg ?? 'bg-gray-400'} shrink-0`}
                          />
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-3 py-2 font-medium text-gray-900 whitespace-nowrap">{row.cajero.nombre}</td>
                  <td className="px-3 py-2 text-gray-600 whitespace-nowrap">{row.cajero.usuario}</td>
                  <td className="px-3 py-2 text-gray-600 whitespace-nowrap">{row.cajero.telefono ?? '—'}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        row.cajero.estado === 'activo' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {row.cajero.estado}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{row.porcentajeComision}%</td>
                  <td className="px-3 py-2 text-right tabular-nums text-gray-800">{pts(row.totalRecargado)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-gray-800">{pts(row.totalJugado)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-violet-700">{pts(row.premiosPagados)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-amber-700">{pts(row.comisionGenerada)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-emerald-700">{pts(row.comisionPagada)}</td>
                  <td className="px-3 py-2 text-right tabular-nums font-medium text-orange-700">
                    {pts(row.comisionPendiente)}
                  </td>
                  <td
                    className={`px-3 py-2 text-right tabular-nums font-semibold ${
                      row.balancePorEntregar < 0 ? 'text-red-600' : 'text-slate-900'
                    }`}
                  >
                    {pts(row.balancePorEntregar)}
                  </td>
                  <td className="px-3 py-2 text-center tabular-nums">{row.ticketsVendidos}</td>
                  <td className="px-3 py-2 text-center tabular-nums">{row.jugadoresAsociados}</td>
                  <td className="px-3 py-2 text-gray-500 whitespace-nowrap text-xs">{row.ultimaActividad ?? '—'}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setDetalle(row);
                        setTabDetalle('dia');
                      }}
                      className="text-primary-600 hover:text-primary-800 font-medium text-xs"
                    >
                      Ver detalle
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtradas.length === 0 && (
          <p className="p-8 text-center text-gray-500 text-sm">No hay cajeros con los filtros aplicados.</p>
        )}
      </div>

      {/* Modal detalle */}
      {detalle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[92vh] overflow-hidden flex flex-col my-4">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-start gap-4 bg-slate-50">
              <div>
                <h3 className="text-lg font-bold text-gray-900">{detalle.cajero.nombre}</h3>
                <p className="text-sm text-gray-600">
                  @{detalle.cajero.usuario} · {detalle.cajero.telefono ?? 'Sin teléfono'} · Comisión{' '}
                  {detalle.porcentajeComision}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetalle(null)}
                className="text-gray-500 hover:text-gray-800 text-2xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="flex flex-wrap gap-1 px-4 pt-3 border-b bg-white">
              {(
                [
                  ['dia', 'Resumen día'],
                  ['semana', 'Semanal'],
                  ['mes', 'Mensual'],
                  ['recargas', 'Recargas'],
                  ['jugadas', 'Jugadas'],
                  ['premios', 'Premios'],
                  ['comisiones', 'Comisiones'],
                  ['tickets', 'Tickets'],
                  ['jugadores', 'Jugadores'],
                  ['auditoria', 'Auditoría fin.'],
                  ['liquidaciones', 'Liquidaciones'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTabDetalle(k)}
                  className={`px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 -mb-px ${
                    tabDetalle === k
                      ? 'border-primary-600 text-primary-700 bg-primary-50'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {tabDetalle === 'dia' && resDia && (
                <ResumenCards titulo={`Hoy (${hoy})`} r={resDia} pct={detalle.porcentajeComision} />
              )}
              {tabDetalle === 'semana' && resSem && (
                <ResumenCards
                  titulo={`Semana ${sem.inicio} → ${sem.fin}`}
                  r={resSem}
                  pct={detalle.porcentajeComision}
                />
              )}
              {tabDetalle === 'mes' && resMes && (
                <ResumenCards
                  titulo={`Mes ${mes.inicio} → ${mes.fin}`}
                  r={resMes}
                  pct={detalle.porcentajeComision}
                />
              )}
              {tabDetalle === 'recargas' && (
                <ListaMovimientos
                  titulo="Recargas (jugadores asociados)"
                  lista={movimientos.filter(
                    (m) => detalle.jugadorIds.includes(m.jugadorId) && m.tipo === 'recarga' && m.monto > 0
                  )}
                />
              )}
              {tabDetalle === 'jugadas' && (
                <ListaMovimientos
                  titulo="Jugadas / apuestas"
                  lista={movimientos.filter(
                    (m) => detalle.jugadorIds.includes(m.jugadorId) && m.tipo === 'apuesta'
                  )}
                />
              )}
              {tabDetalle === 'premios' && (
                <ListaMovimientos
                  titulo="Premios pagados"
                  lista={movimientos.filter(
                    (m) => detalle.jugadorIds.includes(m.jugadorId) && m.tipo === 'premio'
                  )}
                />
              )}
              {tabDetalle === 'comisiones' && resDia && resSem && resMes && (
                <div className="space-y-6">
                  <div>
                    <h4 className="font-semibold text-gray-800 mb-2">Resumen global (histórico)</h4>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="rounded-xl border bg-amber-50 border-amber-200 p-4">
                        <div className="text-xs text-amber-800">Comisión generada</div>
                        <div className="text-lg font-bold text-amber-900">{pts(detalle.comisionGenerada)}</div>
                        <div className="text-[10px] text-amber-700 mt-1">Jugado × {detalle.porcentajeComision}%</div>
                      </div>
                      <div className="rounded-xl border bg-emerald-50 border-emerald-200 p-4">
                        <div className="text-xs text-emerald-800">Comisión pagada</div>
                        <div className="text-lg font-bold text-emerald-900">{pts(detalle.comisionPagada)}</div>
                      </div>
                      <div className="rounded-xl border bg-orange-50 border-orange-200 p-4">
                        <div className="text-xs text-orange-800">Comisión pendiente</div>
                        <div className="text-lg font-bold text-orange-900">{pts(detalle.comisionPendiente)}</div>
                      </div>
                      <div className="rounded-xl border bg-slate-50 border-slate-200 p-4">
                        <div className="text-xs text-slate-600">Comisión acumulada (cajero)</div>
                        <div className="text-lg font-bold text-slate-900">
                          {pts(detalle.cajero.comisionAcumulada ?? detalle.comisionGenerada)}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-800 mb-2">Comisión generada por periodo (sobre volumen jugado)</h4>
                    <table className="w-full text-sm border rounded-lg overflow-hidden">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="px-3 py-2 text-left">Periodo</th>
                          <th className="px-3 py-2 text-right">Jugado</th>
                          <th className="px-3 py-2 text-right">Com. generada ({detalle.porcentajeComision}%)</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-t">
                          <td className="px-3 py-2">Hoy</td>
                          <td className="px-3 py-2 text-right">{pts(resDia.jugado)}</td>
                          <td className="px-3 py-2 text-right font-medium text-amber-800">
                            {pts(Math.round(resDia.jugado * (detalle.porcentajeComision / 100)))}
                          </td>
                        </tr>
                        <tr className="border-t">
                          <td className="px-3 py-2">Semana</td>
                          <td className="px-3 py-2 text-right">{pts(resSem.jugado)}</td>
                          <td className="px-3 py-2 text-right font-medium text-amber-800">
                            {pts(Math.round(resSem.jugado * (detalle.porcentajeComision / 100)))}
                          </td>
                        </tr>
                        <tr className="border-t">
                          <td className="px-3 py-2">Mes</td>
                          <td className="px-3 py-2 text-right">{pts(resMes.jugado)}</td>
                          <td className="px-3 py-2 text-right font-medium text-amber-800">
                            {pts(Math.round(resMes.jugado * (detalle.porcentajeComision / 100)))}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-800 mb-2">Pagos de comisión (auditoría)</h4>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {auditFinancieraCajero(detalle.cajero, auditLogs)
                        .filter((l) => l.accion === 'pagar_comision' || String(l.cambiosNuevos?.montoPagado).length > 0)
                        .slice(0, 30)
                        .map((log) => (
                          <div key={log.id} className="text-xs border rounded p-2 bg-gray-50">
                            {log.fecha} {log.hora} — {log.accion}
                            {log.cambiosNuevos?.montoPagado != null && (
                              <span className="ml-2 font-medium">
                                {pts(Number(log.cambiosNuevos.montoPagado))}
                              </span>
                            )}
                          </div>
                        ))}
                      {auditFinancieraCajero(detalle.cajero, auditLogs).filter((l) => l.accion === 'pagar_comision')
                        .length === 0 && (
                        <p className="text-gray-500 text-sm">No hay pagos registrados en auditoría para este cajero.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
              {tabDetalle === 'tickets' && (
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-2 py-2 text-left">Ticket</th>
                        <th className="px-2 py-2 text-left">Fecha</th>
                        <th className="px-2 py-2 text-right">Monto</th>
                        <th className="px-2 py-2 text-left">Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tickets
                        .filter((t) => detalle.jugadorIds.includes(t.jugadorId))
                        .slice(0, 150)
                        .map((t) => (
                          <tr key={t.id} className="border-t">
                            <td className="px-2 py-1.5">{t.numero}</td>
                            <td className="px-2 py-1.5">{t.fecha}</td>
                            <td className="px-2 py-1.5 text-right">{pts(t.montoTotal)}</td>
                            <td className="px-2 py-1.5">{t.estado}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
              {tabDetalle === 'jugadores' && (
                <div className="grid sm:grid-cols-2 gap-2">
                  {jugadoresDetalle.map((j: Jugador) => (
                    <div key={j.id} className="border rounded-lg p-3 text-sm">
                      <div className="font-medium">{j.nombre}</div>
                      <div className="text-gray-500 text-xs">{j.usuario} · {j.telefono}</div>
                      <div className="text-xs mt-1">Saldo: {pts(j.saldo)}</div>
                    </div>
                  ))}
                  {jugadoresDetalle.length === 0 && (
                    <p className="text-gray-500 text-sm">Sin jugadores asignados a este cajero.</p>
                  )}
                </div>
              )}
              {tabDetalle === 'liquidaciones' && detalle && (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600">
                    Historial semanal del cajero. Pagos y ajustes quedan en cada liquidación; auditoría de cierres en la pestaña de auditoría.
                  </p>
                  <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="px-2 py-2 text-left">Período</th>
                          <th className="px-2 py-2 text-right">Jugado</th>
                          <th className="px-2 py-2 text-right">Com. pend.</th>
                          <th className="px-2 py-2 text-right">Balance</th>
                          <th className="px-2 py-2">Estado</th>
                          <th className="px-2 py-2 text-left">Pagos</th>
                        </tr>
                      </thead>
                      <tbody>
                        {obtenerLiquidacionesCajero(detalle.cajero.id).map((liq) => (
                          <tr key={liq.id} className="border-t">
                            <td className="px-2 py-1.5 whitespace-nowrap">
                              {liq.periodoDesde} → {liq.periodoHasta}
                            </td>
                            <td className="px-2 py-1.5 text-right">{pts(liq.totalJugado)}</td>
                            <td className="px-2 py-1.5 text-right">{pts(liq.comisionPendiente)}</td>
                            <td className="px-2 py-1.5 text-right">{pts(liq.balancePorEntregar)}</td>
                            <td className="px-2 py-1.5">{liq.estado}</td>
                            <td className="px-2 py-1.5">{liq.pagos.length} pago(s)</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm mb-2">Ajustes de liquidaciones</h4>
                    <ul className="text-xs space-y-1">
                      {obtenerLiquidacionesCajero(detalle.cajero.id).flatMap((l) =>
                        l.ajustesLiquidacion.map((a) => (
                          <li key={a.id}>
                            {l.periodoHasta}: {pts(a.monto)} — {a.motivo}
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm mb-2">Auditoría cierres (muestra)</h4>
                    <div className="text-xs space-y-1 max-h-32 overflow-y-auto">
                      {auditLogs
                        .filter(
                          (log) =>
                            log.entidadId === detalle.cajero.id &&
                            (log.accion.includes('liquidacion') || log.accion.includes('cajero'))
                        )
                        .slice(0, 25)
                        .map((log) => (
                          <div key={log.id} className="border-b pb-1">
                            {log.fecha} {log.hora} — {log.accion}
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}
              {tabDetalle === 'auditoria' && (
                <div className="space-y-2">
                  {audits.map((log) => (
                    <div key={log.id} className="text-xs border rounded-lg p-2 bg-gray-50">
                      <span className="font-medium">{log.fecha} {log.hora}</span> · {log.accion} ·{' '}
                      {log.usuarioId} · {log.entidadTipo}
                    </div>
                  ))}
                  {audits.length === 0 && <p className="text-gray-500 text-sm">Sin registros de auditoría.</p>}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ResumenCards({
  titulo,
  r,
  pct,
}: {
  titulo: string;
  r: ReturnType<typeof resumenPeriodo>;
  pct: number;
}) {
  const comGen = Math.round(r.jugado * (pct / 100));
  return (
    <div>
      <h4 className="font-semibold text-gray-800 mb-3">{titulo}</h4>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="text-xs text-emerald-700">Recargas</div>
          <div className="text-lg font-bold text-emerald-900">{pts(r.recargas)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs text-slate-600">Jugado</div>
          <div className="text-lg font-bold text-slate-900">{pts(r.jugado)}</div>
        </div>
        <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
          <div className="text-xs text-violet-700">Premios</div>
          <div className="text-lg font-bold text-violet-900">{pts(r.premios)}</div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="text-xs text-amber-800">Comisión generada ({pct}%)</div>
          <div className="text-lg font-bold text-amber-900">{pts(comGen)}</div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="text-xs text-gray-500">Ajustes netos</div>
          <div className="text-lg font-bold">{pts(r.ajustes)}</div>
        </div>
        <div className="rounded-xl border border-primary-200 bg-primary-50 p-4">
          <div className="text-xs text-primary-800">Tickets</div>
          <div className="text-lg font-bold text-primary-900">{r.tickets}</div>
        </div>
      </div>
    </div>
  );
}

function ListaMovimientos({ titulo, lista }: { titulo: string; lista: import('../../../types').Movimiento[] }) {
  const items = lista.slice(0, 200);
  return (
    <div>
      <h4 className="font-semibold text-gray-800 mb-2">{titulo}</h4>
      <div className="overflow-x-auto rounded-lg border max-h-80 overflow-y-auto">
        <table className="w-full text-xs">
          <thead className="bg-gray-100 sticky top-0">
            <tr>
              <th className="px-2 py-2 text-left">Fecha</th>
              <th className="px-2 py-2 text-left">Jugador</th>
              <th className="px-2 py-2 text-right">Monto</th>
              <th className="px-2 py-2 text-left">Descripción</th>
            </tr>
          </thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.id} className="border-t">
                <td className="px-2 py-1.5 whitespace-nowrap">{m.fecha} {m.hora}</td>
                <td className="px-2 py-1.5">{m.jugadorId}</td>
                <td className={`px-2 py-1.5 text-right ${m.monto >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                  {pts(m.monto)}
                </td>
                <td className="px-2 py-1.5 max-w-xs truncate">{m.descripcion}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && <p className="p-4 text-gray-500 text-sm">Sin movimientos.</p>}
      </div>
    </div>
  );
}
