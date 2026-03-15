import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAdminData } from '../../../../context/AdminDataContext';
import { useAdminAuth } from '../../../../context/AdminAuthContext';
import { calcularMetricasCajero } from '../../../../utils/finanzasCajero';
import { nombreDia, proximoCierre } from '../../../../utils/liquidacionSemanalUtils';
import { esComisionable } from '../AdminCajerosMejorado';

const pts = (n: number) => `$${(n / 100).toFixed(2)}`;

type Tab =
  | 'resumen'
  | 'finanzas'
  | 'jugadores'
  | 'tickets'
  | 'comisiones'
  | 'liquidaciones'
  | 'auditoria'
  | 'configuracion';

export default function PerfilCajero() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    obtenerCajeros,
    obtenerTickets,
    obtenerJugadores,
    movimientos,
    auditLogs,
    obtenerLiquidacionesCajero,
    actualizarCajero,
    pagarComisionCajero,
  } = useAdminData();
  const { tienePermiso } = useAdminAuth();
  const [tab, setTab] = useState<Tab>('resumen');
  const [form, setForm] = useState({
    nombre: '',
    telefono: '',
    email: '',
    rol: 'cajero' as const,
    porcentajeComision: '5',
    estado: 'activo' as const,
    diaCierreSemanal: 0,
    horaCorteLiquidacion: '18:00',
  });
  const [montoPago, setMontoPago] = useState('');
  const [showPago, setShowPago] = useState(false);

  const cajeros = obtenerCajeros();
  const cajero = cajeros.find((c) => c.id === id);
  const tickets = obtenerTickets();
  const jugadores = obtenerJugadores();

  const metricas = useMemo(() => {
    if (!cajero) return null;
    return calcularMetricasCajero(cajero, jugadores, movimientos, tickets, auditLogs);
  }, [cajero, jugadores, movimientos, tickets, auditLogs]);

  const jugadorIds = metricas?.jugadorIds ?? [];
  const ticketsCajero = useMemo(
    () => tickets.filter((t) => jugadorIds.includes(t.jugadorId)),
    [tickets, jugadorIds]
  );
  const jugadoresAsoc = useMemo(
    () => jugadores.filter((j) => j.cajeroId === id),
    [jugadores, id]
  );
  const liquidaciones = id ? obtenerLiquidacionesCajero(id) : [];
  const auditoria = useMemo(
    () =>
      auditLogs.filter(
        (l) => l.entidadId === id || l.usuarioId === cajero?.usuario || l.accion.includes('comision')
      ),
    [auditLogs, id, cajero?.usuario]
  );

  if (!cajero || !metricas) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center max-w-sm">
          <p className="text-slate-600 mb-6">Cajero no encontrado</p>
          <button
            type="button"
            onClick={() => navigate('/admin/usuarios/cajeros')}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
          >
            ← Volver a cajeros
          </button>
        </div>
      </div>
    );
  }

  const iniciales = cajero.nombre
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || cajero.usuario.slice(0, 2).toUpperCase();

  const com = esComisionable(cajero);
  const prox = proximoCierre(cajero.diaCierreSemanal ?? 0, cajero.horaCorteLiquidacion ?? '18:00');

  const tabs: { k: Tab; l: string }[] = [
    { k: 'resumen', l: 'Resumen' },
    { k: 'finanzas', l: 'Finanzas' },
    { k: 'jugadores', l: 'Jugadores' },
    { k: 'tickets', l: 'Tickets' },
    { k: 'comisiones', l: 'Comisiones' },
    { k: 'liquidaciones', l: 'Liquidaciones' },
    { k: 'auditoria', l: 'Auditoría' },
    { k: 'configuracion', l: 'Configuración' },
  ];

  return (
    <div className="min-h-screen bg-slate-50/95 pb-12">
      {/* Header profesional: avatar + datos + acciones */}
      <div className="border-b border-slate-200 bg-white shadow-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
          <button
            type="button"
            onClick={() => navigate('/admin/usuarios/cajeros')}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 mb-4 inline-flex items-center gap-1 transition-colors"
          >
            ← Volver a gestión de cajeros
          </button>
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0 w-16 h-16 rounded-2xl bg-slate-800 text-white flex items-center justify-center text-xl font-bold shadow-md">
                {iniciales}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{cajero.nombre}</h1>
                <p className="text-sm text-slate-600 mt-0.5">
                  @{cajero.usuario}
                  {cajero.telefono && ` · ${cajero.telefono}`}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-slate-700">
                    {cajero.rol}
                  </span>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      cajero.estado === 'activo' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {cajero.estado}
                  </span>
                </div>
              </div>
            </div>
            <div className="sm:ml-auto flex flex-wrap items-center gap-2">
              {com && (metricas.comisionPendiente || 0) > 0 && tienePermiso('financiero.conciliar') && (
                <button
                  type="button"
                  onClick={() => {
                    setMontoPago((metricas.comisionPendiente / 100).toFixed(2));
                    setShowPago(true);
                  }}
                  className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 shadow-sm transition-colors"
                >
                  Pagar comisión
                </button>
              )}
            </div>
          </div>
          {/* Destacado: Cuanto le debe al administrador */}
          {com && (
            <div className="mt-6 rounded-xl border-2 border-amber-200 bg-amber-50/80 px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-800">Debe al administrador</div>
                  <div className="text-2xl font-bold text-amber-900 mt-1 tabular-nums">
                    {metricas.balancePorEntregar > 0
                      ? pts(metricas.balancePorEntregar)
                      : metricas.balancePorEntregar < 0
                        ? `${pts(Math.abs(metricas.balancePorEntregar))} (a favor del cajero)`
                        : 'Al día'}
                  </div>
                  <p className="text-xs text-amber-700 mt-1">
                    Recargado − Premios − Comisión pagada + Ajustes
                  </p>
                </div>
              </div>
            </div>
          )}
          {/* Resumen rápido */}
          {com && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100">
              <div className="rounded-xl bg-slate-50 px-4 py-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Com. pendiente</div>
                <div className="text-lg font-bold text-orange-700 mt-0.5">{pts(metricas.comisionPendiente)}</div>
              </div>
              <div className="rounded-xl bg-slate-50 px-4 py-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Jugado</div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{pts(metricas.totalJugado)}</div>
              </div>
              <div className="rounded-xl bg-slate-50 px-4 py-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tickets</div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{metricas.ticketsVendidos}</div>
              </div>
              <div className="rounded-xl bg-slate-50 px-4 py-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Próx. liquidación</div>
                <div className="text-sm font-semibold text-slate-700 mt-0.5">{prox.toLocaleString('es-DO', { dateStyle: 'short', timeStyle: 'short' })}</div>
              </div>
            </div>
          )}
          {/* Tabs */}
          <nav className="flex flex-wrap gap-1 mt-6 border-t border-slate-100 pt-4" aria-label="Secciones del perfil">
            {tabs.map((t) => (
              <button
                key={t.k}
                type="button"
                onClick={() => setTab(t.k)}
                className={`px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors ${
                  tab === t.k
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {t.l}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {tab === 'resumen' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              ['Comisión %', `${cajero.porcentajeComision}%`, 'slate'],
              ['Día cierre', `${nombreDia(cajero.diaCierreSemanal ?? 0)} ${cajero.horaCorteLiquidacion ?? '18:00'}`, 'slate'],
              ['Próx. liquidación', prox.toLocaleString('es-DO', { dateStyle: 'medium', timeStyle: 'short' }), 'slate'],
              ['Última actividad', metricas.ultimaActividad ?? '—', 'slate'],
              ['Total recargado', com ? pts(metricas.totalRecargado) : '—', 'slate'],
              ['Total jugado', com ? pts(metricas.totalJugado) : '—', 'slate'],
              ['Premios pagados', com ? pts(metricas.premiosPagados) : '—', 'violet'],
              ['Com. generada', com ? pts(metricas.comisionGenerada) : '—', 'amber'],
              ['Com. pagada', com ? pts(metricas.comisionPagada) : '—', 'emerald'],
              ['Com. pendiente', com ? pts(metricas.comisionPendiente) : '—', 'orange'],
              ['Balance por entregar', com ? pts(metricas.balancePorEntregar) : '—', 'blue'],
              ['Tickets vendidos', String(metricas.ticketsVendidos), 'slate'],
              ['Jugadores asociados', String(metricas.jugadoresAsociados), 'slate'],
            ].map(([k, v, tone]) => (
              <div
                key={k}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow transition-shadow"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{k}</div>
                <div
                  className={`text-lg font-bold mt-1 ${
                    tone === 'orange'
                      ? 'text-orange-700'
                      : tone === 'emerald'
                        ? 'text-emerald-700'
                        : tone === 'amber'
                          ? 'text-amber-800'
                          : tone === 'violet'
                            ? 'text-violet-700'
                            : tone === 'blue'
                              ? 'text-blue-700'
                              : 'text-slate-900'
                  }`}
                >
                  {v}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'finanzas' && com && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-900">Movimientos recientes (jugadores asociados)</h2>
            <div className="overflow-x-auto max-h-96 text-xs">
              <table className="w-full">
                <thead className="bg-slate-100 sticky top-0">
                  <tr>
                    <th className="px-2 py-2 text-left">Fecha</th>
                    <th className="px-2 py-2">Tipo</th>
                    <th className="px-2 py-2 text-right">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {movimientos
                    .filter((m) => jugadorIds.includes(m.jugadorId))
                    .slice(0, 80)
                    .map((m) => (
                      <tr key={m.id} className="border-t">
                        <td className="px-2 py-1">{m.fecha}</td>
                        <td className="px-2 py-1">{m.tipo}</td>
                        <td className="px-2 py-1 text-right">{pts(m.monto)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'jugadores' && (
          <div className="grid sm:grid-cols-2 gap-3">
            {jugadoresAsoc.map((j) => (
              <div key={j.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="font-semibold">{j.nombre}</div>
                <div className="text-xs text-slate-500">{j.usuario}</div>
                <div className="text-sm mt-1">Saldo {pts(j.saldo)}</div>
              </div>
            ))}
            {jugadoresAsoc.length === 0 && <p className="text-slate-500 text-sm">Sin jugadores asignados.</p>}
          </div>
        )}

        {tab === 'tickets' && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="px-3 py-2 text-left">Ticket</th>
                  <th className="px-3 py-2">Fecha</th>
                  <th className="px-3 py-2 text-right">Monto</th>
                  <th className="px-3 py-2">Estado</th>
                </tr>
              </thead>
              <tbody>
                {ticketsCajero.slice(0, 100).map((t) => (
                  <tr key={t.id} className="border-t">
                    <td className="px-3 py-2">{t.numero}</td>
                    <td className="px-3 py-2">{t.fecha}</td>
                    <td className="px-3 py-2 text-right">{pts(t.montoTotal)}</td>
                    <td className="px-3 py-2">{t.estado}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'comisiones' && com && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="rounded-lg bg-amber-50 p-4 border border-amber-100">
                <div className="text-xs text-amber-800 font-bold">Generada</div>
                <div className="text-xl font-bold">{pts(metricas.comisionGenerada)}</div>
              </div>
              <div className="rounded-lg bg-emerald-50 p-4 border border-emerald-100">
                <div className="text-xs text-emerald-800 font-bold">Pagada</div>
                <div className="text-xl font-bold">{pts(metricas.comisionPagada)}</div>
              </div>
              <div className="rounded-lg bg-orange-50 p-4 border border-orange-100">
                <div className="text-xs text-orange-800 font-bold">Pendiente</div>
                <div className="text-xl font-bold">{pts(metricas.comisionPendiente)}</div>
              </div>
            </div>
            <p className="text-xs text-slate-500">Regla: jugado × {cajero.porcentajeComision}% − comisión pagada acumulada en ficha.</p>
            <h3 className="font-bold text-sm">Pagos registrados (auditoría)</h3>
            <ul className="text-xs space-y-1">
              {auditoria
                .filter((l) => l.accion === 'pagar_comision' && l.entidadId === cajero.id)
                .map((l) => (
                  <li key={l.id}>
                    {l.fecha} — {pts(Number((l.cambiosNuevos as { montoPagado?: number })?.montoPagado || 0))}
                  </li>
                ))}
            </ul>
          </div>
        )}

        {tab === 'liquidaciones' && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-slate-100">
                <tr>
                  <th className="px-3 py-2 text-left">Período</th>
                  <th className="px-3 py-2 text-right">Recargado</th>
                  <th className="px-3 py-2 text-right">Jugado</th>
                  <th className="px-3 py-2 text-right">Premios</th>
                  <th className="px-3 py-2 text-right">Com. gen.</th>
                  <th className="px-3 py-2 text-right">Com. pag.</th>
                  <th className="px-3 py-2 text-right">Pend.</th>
                  <th className="px-3 py-2 text-right">Balance</th>
                  <th className="px-3 py-2">Estado</th>
                </tr>
              </thead>
              <tbody>
                {liquidaciones.map((l) => (
                  <tr key={l.id} className="border-t">
                    <td className="px-3 py-2 whitespace-nowrap">
                      {l.periodoDesde} → {l.periodoHasta}
                    </td>
                    <td className="px-3 py-2 text-right">{pts(l.totalRecargado)}</td>
                    <td className="px-3 py-2 text-right">{pts(l.totalJugado)}</td>
                    <td className="px-3 py-2 text-right">{pts(l.premiosPagados)}</td>
                    <td className="px-3 py-2 text-right">{pts(l.comisionGenerada)}</td>
                    <td className="px-3 py-2 text-right">{pts(l.comisionPagadaLiquidacion)}</td>
                    <td className="px-3 py-2 text-right">{pts(l.comisionPendiente)}</td>
                    <td className="px-3 py-2 text-right">{pts(l.balancePorEntregar)}</td>
                    <td className="px-3 py-2">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5">{l.estado}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="p-3 text-[10px] text-slate-500">
              Próxima liquidación: {prox.toLocaleString('es-DO')}
            </p>
          </div>
        )}

        {tab === 'auditoria' && (
          <div className="space-y-2 max-h-[480px] overflow-y-auto text-xs rounded-xl border border-slate-200 bg-white p-4">
            {auditoria.slice(0, 80).map((l) => (
              <div key={l.id} className="border-b border-slate-100 pb-2">
                <span className="font-mono text-slate-500">{l.fecha} {l.hora}</span> · {l.accion} · {l.entidadTipo}
              </div>
            ))}
          </div>
        )}

        {tab === 'configuracion' && (
          <div className="max-w-lg rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <input
              className="w-full rounded-lg border px-3 py-2 text-sm"
              value={form.nombre || cajero.nombre}
              onFocus={() =>
                setForm({
                  nombre: cajero.nombre,
                  telefono: cajero.telefono || '',
                  email: cajero.email || '',
                  rol: cajero.rol,
                  porcentajeComision: String(cajero.porcentajeComision),
                  estado: cajero.estado,
                  diaCierreSemanal: cajero.diaCierreSemanal ?? 0,
                  horaCorteLiquidacion: cajero.horaCorteLiquidacion ?? '18:00',
                })
              }
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            />
            <button
              type="button"
              className="rounded-lg bg-slate-900 px-4 py-2 text-white text-sm font-semibold"
              onClick={() =>
                actualizarCajero(cajero.id, {
                  nombre: form.nombre || cajero.nombre,
                  telefono: form.telefono,
                  email: form.email,
                  rol: form.rol,
                  porcentajeComision: parseFloat(form.porcentajeComision),
                  estado: form.estado,
                  diaCierreSemanal: form.diaCierreSemanal,
                  horaCorteLiquidacion: form.horaCorteLiquidacion,
                })
              }
            >
              Guardar configuración
            </button>
          </div>
        )}
      </div>

      {showPago && com && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full shadow-xl">
            <input
              type="number"
              step="0.01"
              className="w-full border rounded-lg px-3 py-2 mb-3"
              value={montoPago}
              onChange={(e) => setMontoPago(e.target.value)}
            />
            <div className="flex gap-2">
              <button type="button" className="flex-1 border rounded-lg py-2" onClick={() => setShowPago(false)}>
                Cancelar
              </button>
              <button
                type="button"
                className="flex-1 bg-emerald-600 text-white rounded-lg py-2"
                onClick={async () => {
                  const usd = parseFloat(montoPago);
                  if (!Number.isNaN(usd) && usd > 0) {
                    await pagarComisionCajero(cajero.id, usd, 'efectivo');
                    setShowPago(false);
                  }
                }}
              >
                Pagar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
