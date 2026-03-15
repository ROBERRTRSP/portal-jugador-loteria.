import { useEffect, useMemo, useState } from 'react';
import { useAdminData } from '../../../context/AdminDataContext';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { LiquidacionSemanal, EstadoLiquidacionSemanal } from '../../../types';
import { nombreDia, proximoCierre } from '../../../utils/liquidacionSemanalUtils';

const pts = (n: number) => `$${(n / 100).toFixed(2)}`;

const ESTADOS: EstadoLiquidacionSemanal[] = [
  'borrador',
  'pendiente',
  'cerrada',
  'pagada',
  'parcial',
  'vencida',
  'reabierta',
];

const badge = (e: EstadoLiquidacionSemanal) => {
  const map: Record<string, string> = {
    borrador: 'bg-slate-100 text-slate-700',
    pendiente: 'bg-amber-100 text-amber-900',
    cerrada: 'bg-blue-100 text-blue-800',
    pagada: 'bg-emerald-100 text-emerald-800',
    parcial: 'bg-orange-100 text-orange-800',
    vencida: 'bg-red-100 text-red-800',
    reabierta: 'bg-purple-100 text-purple-800',
  };
  return map[e] ?? 'bg-gray-100';
};

export default function LiquidacionesSemanales() {
  const {
    cajeros,
    liquidaciones,
    sincronizarLiquidacionesSemanales,
    actualizarCajero,
    aprobarLiquidacion,
    registrarPagoLiquidacion,
    cerrarLiquidacion,
    aplicarAjusteLiquidacion,
    reabrirLiquidacion,
    marcarVencidaLiquidacion,
    exportarLiquidacionCSV,
  } = useAdminData();
  const { tienePermiso } = useAdminAuth();
  const [filtroCajero, setFiltroCajero] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<EstadoLiquidacionSemanal | 'todos'>('todos');
  const [detalle, setDetalle] = useState<LiquidacionSemanal | null>(null);
  const [configCajero, setConfigCajero] = useState<string | null>(null);
  const [montoPago, setMontoPago] = useState('');
  const [montoAjuste, setMontoAjuste] = useState('');
  const [motivoAjuste, setMotivoAjuste] = useState('');
  const [saldoCaja, setSaldoCaja] = useState('');
  const [motivoReabrir, setMotivoReabrir] = useState('');

  useEffect(() => {
    sincronizarLiquidacionesSemanales();
  }, []);

  const lista = useMemo(() => {
    let r = [...liquidaciones];
    if (filtroCajero) {
      const q = filtroCajero.toLowerCase();
      const ids = cajeros.filter((c) => c.nombre.toLowerCase().includes(q) || c.usuario.includes(q)).map((c) => c.id);
      r = r.filter((l) => ids.includes(l.cajeroId));
    }
    if (filtroEstado !== 'todos') r = r.filter((l) => l.estado === filtroEstado);
    return r.sort((a, b) => b.periodoHasta.localeCompare(a.periodoHasta));
  }, [liquidaciones, filtroCajero, filtroEstado, cajeros]);

  const descargarCSV = (l: LiquidacionSemanal) => {
    const csv = exportarLiquidacionCSV(l.id);
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `liquidacion-${l.id}.csv`;
    a.click();
  };

  const imprimirPDF = (l: LiquidacionSemanal) => {
    const w = window.open('', '_blank');
    if (!w) return;
    const c = cajeros.find((x) => x.id === l.cajeroId);
    w.document.write(`
      <html><head><title>Liquidación ${l.periodoHasta}</title></head><body style="font-family:sans-serif;padding:24px">
      <h1>Liquidación semanal</h1>
      <p><b>Cajero:</b> ${c?.nombre ?? l.cajeroId}</p>
      <p><b>Período:</b> ${l.periodoDesde} → ${l.periodoHasta}</p>
      <p><b>Cierre:</b> ${nombreDia(l.diaCierre)} ${l.horaCorte}</p>
      <table border="1" cellpadding="8" style="border-collapse:collapse;margin-top:16px">
      <tr><td>Recargado</td><td>${pts(l.totalRecargado)}</td></tr>
      <tr><td>Jugado</td><td>${pts(l.totalJugado)}</td></tr>
      <tr><td>Premios</td><td>${pts(l.premiosPagados)}</td></tr>
      <tr><td>Comisión gen.</td><td>${pts(l.comisionGenerada)}</td></tr>
      <tr><td>Comisión pag.</td><td>${pts(l.comisionPagadaLiquidacion)}</td></tr>
      <tr><td>Balance</td><td>${pts(l.balancePorEntregar)}</td></tr>
      <tr><td>Estado</td><td>${l.estado}</td></tr>
      </table>
      <script>window.onload=function(){window.print();}</script>
      </body></html>`);
    w.document.close();
  };

  const cConfig = configCajero ? cajeros.find((c) => c.id === configCajero) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Liquidaciones semanales por cajero</h2>
          <p className="text-sm text-gray-600 mt-1">
            Cada cajero tiene día y hora de corte. El sistema genera el período y congela al cerrar; cambios posteriores quedan en auditoría.
          </p>
        </div>
        <button type="button" onClick={() => sincronizarLiquidacionesSemanales()} className="btn-primary text-sm">
          Sincronizar / generar períodos
        </button>
      </div>

      <div className="card p-4 flex flex-wrap gap-3">
        <input
          className="px-3 py-2 border rounded-lg text-sm flex-1 min-w-[160px]"
          placeholder="Filtrar cajero (nombre/usuario)"
          value={filtroCajero}
          onChange={(e) => setFiltroCajero(e.target.value)}
        />
        <select
          className="px-3 py-2 border rounded-lg text-sm"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value as typeof filtroEstado)}
        >
          <option value="todos">Todos los estados</option>
          {ESTADOS.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-800 text-white text-left">
                <th className="px-3 py-3 text-xs uppercase">Cajero</th>
                <th className="px-3 py-3 text-xs uppercase">Día cierre</th>
                <th className="px-3 py-3 text-xs uppercase">Período</th>
                <th className="px-3 py-3 text-xs uppercase text-right">Jugado</th>
                <th className="px-3 py-3 text-xs uppercase text-right">Premios</th>
                <th className="px-3 py-3 text-xs uppercase text-right">Com. gen.</th>
                <th className="px-3 py-3 text-xs uppercase text-right">Com. pend.</th>
                <th className="px-3 py-3 text-xs uppercase text-right">Balance</th>
                <th className="px-3 py-3 text-xs uppercase">Estado</th>
                <th className="px-3 py-3 text-xs uppercase">Próx. liq.</th>
                <th className="px-3 py-3 text-xs uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {lista.map((l) => {
                const c = cajeros.find((x) => x.id === l.cajeroId);
                const dia = c?.diaCierreSemanal ?? l.diaCierre;
                const hora = c?.horaCorteLiquidacion ?? l.horaCorte;
                const prox = proximoCierre(dia, hora);
                return (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-medium">{c?.nombre ?? l.cajeroId}</td>
                    <td className="px-3 py-2 text-xs">
                      {nombreDia(dia)} {hora}
                      <button
                        type="button"
                        className="block text-primary-600 text-[10px] mt-0.5"
                        onClick={() => setConfigCajero(l.cajeroId)}
                      >
                        Configurar
                      </button>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-xs">
                      {l.periodoDesde} → {l.periodoHasta}
                    </td>
                    <td className="px-3 py-2 text-right">{pts(l.totalJugado)}</td>
                    <td className="px-3 py-2 text-right">{pts(l.premiosPagados)}</td>
                    <td className="px-3 py-2 text-right">{pts(l.comisionGenerada)}</td>
                    <td className="px-3 py-2 text-right text-orange-700">{pts(l.comisionPendiente)}</td>
                    <td className="px-3 py-2 text-right font-medium">{pts(l.balancePorEntregar)}</td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${badge(l.estado)}`}>{l.estado}</span>
                      {l.congelada && <span className="text-[10px] text-gray-400 block">Congelada</span>}
                    </td>
                    <td className="px-3 py-2 text-xs whitespace-nowrap">
                      {prox.toLocaleDateString('es-DO')} {hora}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <button type="button" className="text-primary-600 text-xs mr-2" onClick={() => setDetalle(l)}>
                        Ver
                      </button>
                      <button type="button" className="text-gray-600 text-xs" onClick={() => descargarCSV(l)}>
                        Excel
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {lista.length === 0 && <p className="p-6 text-center text-gray-500 text-sm">Sin liquidaciones. Pulse sincronizar.</p>}
      </div>

      {/* Modal detalle + acciones */}
      {detalle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl p-6 my-4">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-bold">Liquidación {detalle.periodoHasta}</h3>
                <p className="text-sm text-gray-600">
                  {cajeros.find((c) => c.id === detalle.cajeroId)?.nombre} · Cierre {nombreDia(detalle.diaCierre)}{' '}
                  {detalle.horaCorte} · {detalle.tipoLiquidacion}
                </p>
              </div>
              <button type="button" className="text-2xl text-gray-500" onClick={() => setDetalle(null)}>
                ×
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm mb-4">
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="text-gray-500 text-xs">Recargado</div>
                <div className="font-bold">{pts(detalle.totalRecargado)}</div>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="text-gray-500 text-xs">Jugado</div>
                <div className="font-bold">{pts(detalle.totalJugado)}</div>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="text-gray-500 text-xs">Premios</div>
                <div className="font-bold">{pts(detalle.premiosPagados)}</div>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="text-gray-500 text-xs">Por tipo apuesta</div>
                <div className="text-xs">
                  Q {pts(detalle.ventasPorTipo.quiniela)} · P {pts(detalle.ventasPorTipo.pale)} · T{' '}
                  {pts(detalle.ventasPorTipo.tripleta)} · SP {pts(detalle.ventasPorTipo.superpale)}
                </div>
              </div>
              <div className="bg-amber-50 p-3 rounded-lg">
                <div className="text-xs text-amber-800">Com. gen. / pag. / pend.</div>
                <div className="font-bold">
                  {pts(detalle.comisionGenerada)} / {pts(detalle.comisionPagadaLiquidacion)} /{' '}
                  {pts(detalle.comisionPendiente)}
                </div>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="text-gray-500 text-xs">Ajustes mov. + liq.</div>
                <div className="font-bold">
                  {pts(detalle.ajustes)}{' '}
                  +{' '}
                  {pts(detalle.ajustesLiquidacion.reduce((s, a) => s + a.monto, 0))}
                </div>
              </div>
              <div className="bg-blue-50 p-3 rounded-lg md:col-span-2">
                <div className="text-xs text-blue-800">Balance por entregar</div>
                <div className="text-xl font-bold">{pts(detalle.balancePorEntregar)}</div>
                {detalle.diferenciaCaja != null && (
                  <div className="text-xs text-red-600">Dif. caja: {pts(detalle.diferenciaCaja)}</div>
                )}
              </div>
            </div>

            {tienePermiso('financiero.conciliar') && (
              <div className="border-t pt-4 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {(detalle.estado === 'pendiente' || detalle.estado === 'borrador') && (
                    <button
                      type="button"
                      className="btn-secondary text-sm"
                      onClick={async () => {
                        await aprobarLiquidacion(detalle.id);
                        sincronizarLiquidacionesSemanales();
                      }}
                    >
                      Aprobar liquidación
                    </button>
                  )}
                  <div className="flex gap-2 items-end flex-wrap">
                    <div>
                      <label className="text-xs text-gray-500">Cerrar (USD caja declarada)</label>
                      <input
                        type="number"
                        step="0.01"
                        className="border rounded px-2 py-1 text-sm w-28"
                        value={saldoCaja}
                        onChange={(e) => setSaldoCaja(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn-primary text-sm"
                      onClick={async () => {
                        await cerrarLiquidacion(detalle.id, saldoCaja ? parseFloat(saldoCaja) : undefined);
                        setDetalle(null);
                      }}
                    >
                      Cerrar liquidación
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 items-end">
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Pago USD"
                    className="border rounded px-2 py-1 text-sm w-24"
                    value={montoPago}
                    onChange={(e) => setMontoPago(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-secondary text-sm"
                    onClick={async () => {
                      const ptsVal = Math.round(parseFloat(montoPago) * 100);
                      if (!Number.isNaN(ptsVal) && ptsVal > 0) {
                        await registrarPagoLiquidacion(detalle.id, ptsVal, 'Pago liquidación');
                        setMontoPago('');
                        sincronizarLiquidacionesSemanales();
                      }
                    }}
                  >
                    Registrar pago / parcial
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 items-end">
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Ajuste USD"
                    className="border rounded px-2 py-1 text-sm w-24"
                    value={montoAjuste}
                    onChange={(e) => setMontoAjuste(e.target.value)}
                  />
                  <input
                    className="border rounded px-2 py-1 text-sm flex-1 min-w-[120px]"
                    placeholder="Motivo ajuste"
                    value={motivoAjuste}
                    onChange={(e) => setMotivoAjuste(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-secondary text-sm"
                    onClick={async () => {
                      const ptsVal = Math.round(parseFloat(montoAjuste) * 100);
                      if (!Number.isNaN(ptsVal) && motivoAjuste.trim()) {
                        await aplicarAjusteLiquidacion(detalle.id, ptsVal, motivoAjuste);
                        setMontoAjuste('');
                        setMotivoAjuste('');
                        sincronizarLiquidacionesSemanales();
                      }
                    }}
                  >
                    Aplicar ajuste
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    className="border rounded px-2 py-1 text-sm flex-1"
                    placeholder="Motivo reabrir"
                    value={motivoReabrir}
                    onChange={(e) => setMotivoReabrir(e.target.value)}
                  />
                  <button
                    type="button"
                    className="text-sm text-purple-700 underline"
                    onClick={async () => {
                      if (motivoReabrir.trim()) {
                        await reabrirLiquidacion(detalle.id, motivoReabrir);
                        setMotivoReabrir('');
                        sincronizarLiquidacionesSemanales();
                      }
                    }}
                  >
                    Reabrir
                  </button>
                  <button type="button" className="text-sm text-red-600" onClick={() => marcarVencidaLiquidacion(detalle.id)}>
                    Marcar vencida
                  </button>
                  <button type="button" className="text-sm" onClick={() => imprimirPDF(detalle)}>
                    PDF (imprimir)
                  </button>
                  <button type="button" className="text-sm" onClick={() => descargarCSV(detalle)}>
                    Excel CSV
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4 text-xs text-gray-500">
              Pagos: {detalle.pagos.length} · Ajustes liq.: {detalle.ajustesLiquidacion.length}
            </div>
          </div>
        </div>
      )}

      {/* Config cajero */}
      {cConfig && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl">
            <h3 className="font-bold mb-4">Config. liquidación — {cConfig.nombre}</h3>
            <div className="space-y-3 text-sm">
              <div>
                <label className="text-xs text-gray-500">Día cierre semanal</label>
                <select
                  className="w-full border rounded px-3 py-2 mt-1"
                  value={cConfig.diaCierreSemanal ?? 0}
                  onChange={(e) =>
                    actualizarCajero(cConfig.id, { diaCierreSemanal: parseInt(e.target.value, 10) })
                  }
                >
                  {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                    <option key={d} value={d}>
                      {nombreDia(d)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500">Hora de corte</label>
                <input
                  type="time"
                  className="w-full border rounded px-3 py-2 mt-1"
                  value={cConfig.horaCorteLiquidacion ?? '18:00'}
                  onChange={(e) => actualizarCajero(cConfig.id, { horaCorteLiquidacion: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs text-gray-500">Tipo liquidación</label>
                <select
                  className="w-full border rounded px-3 py-2 mt-1"
                  value={cConfig.tipoLiquidacion ?? 'semanal'}
                  onChange={(e) =>
                    actualizarCajero(cConfig.id, { tipoLiquidacion: e.target.value as 'semanal' | 'quincenal' })
                  }
                >
                  <option value="semanal">Semanal</option>
                  <option value="quincenal">Quincenal</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500">Estado configuración</label>
                <select
                  className="w-full border rounded px-3 py-2 mt-1"
                  value={cConfig.estadoLiquidacionConfig ?? 'activa'}
                  onChange={(e) =>
                    actualizarCajero(cConfig.id, {
                      estadoLiquidacionConfig: e.target.value as 'activa' | 'pausa',
                    })
                  }
                >
                  <option value="activa">Activa (genera liquidaciones)</option>
                  <option value="pausa">Pausa</option>
                </select>
              </div>
            </div>
            <button type="button" className="btn-primary w-full mt-4" onClick={() => setConfigCajero(null)}>
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
