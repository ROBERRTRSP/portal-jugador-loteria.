import { useState, useMemo } from 'react';
import { useAdminData } from '../../../context/AdminDataContext';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import AdminStatsCard from '../../../components/admin/AdminStatsCard';
import ResumenFinancieroCajeros from './ResumenFinancieroCajeros';
import LiquidacionesSemanales from './LiquidacionesSemanales';

type VistaActiva = 'caja' | 'conciliacion' | 'movimientos' | 'resumen_cajeros' | 'liquidaciones';

export default function AdminFinanciero() {
  const { obtenerTickets, obtenerMovimientos } = useAdminData();
  const { tienePermiso } = useAdminAuth();
  const [vistaActiva, setVistaActiva] = useState<VistaActiva>('caja');
  const [fechaConciliacion, setFechaConciliacion] = useState(new Date().toISOString().split('T')[0]);
  const [saldoInicial, setSaldoInicial] = useState('');
  const [saldoFinal, setSaldoFinal] = useState('');
  const [observaciones, setObservaciones] = useState('');

  const tickets = obtenerTickets();
  const movimientos = obtenerMovimientos();

  // Calcular estado de caja
  const estadoCaja = useMemo(() => {
    const hoy = new Date().toISOString().split('T')[0];
    
    // Simular saldo inicial (en producción vendría de la base de datos)
    const saldoInicialSimulado = 100000; // 1000 USD
    
    const ventasHoy = tickets
      .filter((t) => t.fecha === hoy)
      .reduce((sum, t) => sum + t.montoTotal, 0);
    
    const recargasHoy = movimientos
      .filter((m) => m.tipo === 'recarga' && m.fecha === hoy)
      .reduce((sum, m) => sum + m.monto, 0);
    
    const premiosHoy = movimientos
      .filter((m) => m.tipo === 'premio' && m.fecha === hoy)
      .reduce((sum, m) => sum + m.monto, 0);
    
    const ajustesHoy = movimientos
      .filter((m) => m.tipo === 'ajuste' && m.fecha === hoy)
      .reduce((sum, m) => sum + m.monto, 0);
    
    const saldoEsperado = saldoInicialSimulado + recargasHoy - ventasHoy + premiosHoy + ajustesHoy;
    
    return {
      saldoInicial: saldoInicialSimulado,
      ventas: ventasHoy,
      recargas: recargasHoy,
      premios: premiosHoy,
      ajustes: ajustesHoy,
      saldoEsperado,
    };
  }, [tickets, movimientos]);

  // Conciliación del día seleccionado
  const conciliacion = useMemo(() => {
    const ventasDia = tickets
      .filter((t) => t.fecha === fechaConciliacion)
      .reduce((sum, t) => sum + t.montoTotal, 0);
    
    const recargasDia = movimientos
      .filter((m) => m.tipo === 'recarga' && m.fecha === fechaConciliacion)
      .reduce((sum, m) => sum + m.monto, 0);
    
    const premiosDia = movimientos
      .filter((m) => m.tipo === 'premio' && m.fecha === fechaConciliacion)
      .reduce((sum, m) => sum + m.monto, 0);
    
    const ajustesDia = movimientos
      .filter((m) => m.tipo === 'ajuste' && m.fecha === fechaConciliacion)
      .reduce((sum, m) => sum + m.monto, 0);
    
    const ticketsDia = tickets.filter((t) => t.fecha === fechaConciliacion);
    
    return {
      fecha: fechaConciliacion,
      ventas: ventasDia,
      recargas: recargasDia,
      premios: premiosDia,
      ajustes: ajustesDia,
      tickets: {
        total: ticketsDia.length,
        pendientes: ticketsDia.filter((t) => t.estado === 'pendiente').length,
        ganadores: ticketsDia.filter((t) => t.estado === 'ganador').length,
        perdedores: ticketsDia.filter((t) => t.estado === 'perdedor').length,
        cancelados: ticketsDia.filter((t) => t.estado === 'cancelado').length,
      },
    };
  }, [tickets, movimientos, fechaConciliacion]);

  // Calcular diferencia en conciliación
  const diferenciaConciliacion = useMemo(() => {
    if (!saldoInicial || !saldoFinal) return null;
    
    const inicial = parseFloat(saldoInicial) * 100;
    const final = parseFloat(saldoFinal) * 100;
    const esperado = inicial + conciliacion.recargas - conciliacion.ventas + conciliacion.premios + conciliacion.ajustes;
    
    return {
      esperado,
      real: final,
      diferencia: final - esperado,
    };
  }, [saldoInicial, saldoFinal, conciliacion]);

  const handleGuardarConciliacion = () => {
    if (!saldoInicial || !saldoFinal) {
      alert('Debe ingresar saldo inicial y final');
      return;
    }

    const inicialPts = Math.round(parseFloat(saldoInicial) * 100);
    const finalPts = Math.round(parseFloat(saldoFinal) * 100);
    const esperadoPts = inicialPts + conciliacion.recargas - conciliacion.ventas + conciliacion.premios + conciliacion.ajustes;
    const registro = {
      fecha: fechaConciliacion,
      saldoInicialPts: inicialPts,
      saldoFinalPts: finalPts,
      esperadoPts,
      diferenciaPts: finalPts - esperadoPts,
      observaciones: observaciones.trim(),
      guardadoEn: new Date().toISOString(),
    };
    try {
      const raw = localStorage.getItem('admin_conciliaciones');
      const list: typeof registro[] = raw ? JSON.parse(raw) : [];
      const idx = list.findIndex((r) => r.fecha === fechaConciliacion);
      if (idx >= 0) list[idx] = registro;
      else list.push(registro);
      list.sort((a, b) => b.fecha.localeCompare(a.fecha));
      localStorage.setItem('admin_conciliaciones', JSON.stringify(list));
    } catch (_) {
      localStorage.setItem('admin_conciliaciones', JSON.stringify([registro]));
    }
    alert('Conciliación guardada correctamente');
    setSaldoInicial('');
    setSaldoFinal('');
    setObservaciones('');
  };

  const puedeVerFinanciero = tienePermiso('financiero.conciliar') || tienePermiso('reportes.ver');
  if (!puedeVerFinanciero) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <p className="text-red-600 font-medium">No tiene permisos para ver el módulo financiero</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestión Financiera</h1>
          <p className="text-gray-600 mt-1">Control de caja, conciliación y movimientos financieros</p>
        </div>
      </div>

      {/* Pestañas */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setVistaActiva('caja')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              vistaActiva === 'caja'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Estado de Caja
          </button>
          <button
            onClick={() => setVistaActiva('conciliacion')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              vistaActiva === 'conciliacion'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Conciliación Diaria
          </button>
          <button
            onClick={() => setVistaActiva('movimientos')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              vistaActiva === 'movimientos'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Movimientos Financieros
          </button>
          <button
            onClick={() => setVistaActiva('resumen_cajeros')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              vistaActiva === 'resumen_cajeros'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Resumen financiero por cajero
          </button>
          <button
            onClick={() => setVistaActiva('liquidaciones')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              vistaActiva === 'liquidaciones'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Liquidaciones semanales
          </button>
        </nav>
      </div>

      {/* Vista: Estado de Caja */}
      {vistaActiva === 'caja' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <AdminStatsCard
              title="Saldo Inicial"
              value={`$${(estadoCaja.saldoInicial / 100).toFixed(2)}`}
              subtitle={`${estadoCaja.saldoInicial.toLocaleString()} pts`}
              color="blue"
            />
            <AdminStatsCard
              title="Ingresos del Día"
              value={`$${((estadoCaja.recargas) / 100).toFixed(2)}`}
              subtitle={`Recargas: ${estadoCaja.recargas.toLocaleString()} pts`}
              color="green"
            />
            <AdminStatsCard
              title="Egresos del Día"
              value={`$${((estadoCaja.ventas + estadoCaja.premios) / 100).toFixed(2)}`}
              subtitle={`Ventas + Premios`}
              color="red"
            />
            <AdminStatsCard
              title="Saldo Esperado"
              value={`$${(estadoCaja.saldoEsperado / 100).toFixed(2)}`}
              subtitle={`${estadoCaja.saldoEsperado.toLocaleString()} pts`}
              color="purple"
            />
          </div>

          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Flujo de Caja del Día</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
                <div>
                  <div className="text-sm text-green-600 font-medium">Ingresos</div>
                  <div className="text-2xl font-bold text-green-900">
                    ${(estadoCaja.recargas / 100).toFixed(2)} USD
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-green-700">Recargas: ${(estadoCaja.recargas / 100).toFixed(2)}</div>
                </div>
              </div>
              <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-200">
                <div>
                  <div className="text-sm text-red-600 font-medium">Egresos</div>
                  <div className="text-2xl font-bold text-red-900">
                    ${((estadoCaja.ventas + estadoCaja.premios) / 100).toFixed(2)} USD
                  </div>
                </div>
                <div className="text-right text-xs text-red-700">
                  <div>Ventas: ${(estadoCaja.ventas / 100).toFixed(2)}</div>
                  <div>Premios: ${(estadoCaja.premios / 100).toFixed(2)}</div>
                </div>
              </div>
              {estadoCaja.ajustes !== 0 && (
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div>
                    <div className="text-sm text-blue-600 font-medium">Ajustes</div>
                    <div className={`text-xl font-bold ${estadoCaja.ajustes >= 0 ? 'text-green-900' : 'text-red-900'}`}>
                      ${(estadoCaja.ajustes / 100).toFixed(2)} USD
                    </div>
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div>
                  <div className="text-sm text-blue-600 font-medium">Balance Final Esperado</div>
                  <div className={`text-2xl font-bold ${
                    estadoCaja.saldoEsperado >= estadoCaja.saldoInicial ? 'text-green-900' : 'text-red-900'
                  }`}>
                    ${(estadoCaja.saldoEsperado / 100).toFixed(2)} USD
                  </div>
                </div>
                <div className="text-xs text-blue-700">
                  Saldo inicial + Ingresos - Egresos + Ajustes
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Vista: Conciliación */}
      {vistaActiva === 'conciliacion' && (
        <>
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Conciliación Diaria</h2>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Fecha a Conciliar</label>
              <input
                type="date"
                value={fechaConciliacion}
                onChange={(e) => setFechaConciliacion(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            {/* Resumen de Operaciones */}
            <div className="space-y-4 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600 font-medium">Ventas del Día</div>
                  <div className="text-2xl font-bold text-gray-900 mt-1">
                    ${(conciliacion.ventas / 100).toFixed(2)}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">{conciliacion.tickets.total} tickets</div>
                </div>
                <div className="bg-green-50 rounded-lg p-4">
                  <div className="text-sm text-green-600 font-medium">Recargas del Día</div>
                  <div className="text-2xl font-bold text-green-900 mt-1">
                    ${(conciliacion.recargas / 100).toFixed(2)}
                  </div>
                </div>
                <div className="bg-purple-50 rounded-lg p-4">
                  <div className="text-sm text-purple-600 font-medium">Premios Pagados</div>
                  <div className="text-2xl font-bold text-purple-900 mt-1">
                    ${(conciliacion.premios / 100).toFixed(2)}
                  </div>
                </div>
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="text-sm text-blue-600 font-medium">Ajustes</div>
                  <div className="text-2xl font-bold text-blue-900 mt-1">
                    ${(conciliacion.ajustes / 100).toFixed(2)}
                  </div>
                </div>
              </div>
            </div>

            {/* Verificación de Saldos */}
            <div className="border-t border-gray-200 pt-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Verificación de Saldos</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Saldo Inicial del Día (USD)</label>
                  <input
                    type="number"
                    value={saldoInicial}
                    onChange={(e) => setSaldoInicial(e.target.value)}
                    placeholder="0.00"
                    step="0.01"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Saldo Final Real en Caja (USD)</label>
                  <input
                    type="number"
                    value={saldoFinal}
                    onChange={(e) => setSaldoFinal(e.target.value)}
                    placeholder="0.00"
                    step="0.01"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                </div>

                {diferenciaConciliacion && (
                  <div className={`p-4 rounded-lg border ${
                    diferenciaConciliacion.diferencia === 0
                      ? 'bg-green-50 border-green-200'
                      : 'bg-yellow-50 border-yellow-200'
                  }`}>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm text-gray-600">Saldo Esperado</div>
                        <div className="text-lg font-bold text-gray-900">
                          ${(diferenciaConciliacion.esperado / 100).toFixed(2)}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600">Saldo Real</div>
                        <div className="text-lg font-bold text-gray-900">
                          ${(diferenciaConciliacion.real / 100).toFixed(2)}
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700">Diferencia:</span>
                        <span className={`text-xl font-bold ${
                          diferenciaConciliacion.diferencia === 0
                            ? 'text-green-600'
                            : diferenciaConciliacion.diferencia > 0
                            ? 'text-green-600'
                            : 'text-red-600'
                        }`}>
                          {diferenciaConciliacion.diferencia >= 0 ? '+' : ''}
                          ${(diferenciaConciliacion.diferencia / 100).toFixed(2)}
                        </span>
                      </div>
                      {diferenciaConciliacion.diferencia !== 0 && (
                        <p className="text-xs text-yellow-700 mt-2">
                          ⚠️ Hay una diferencia. Revise los movimientos del día.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Observaciones</label>
                  <textarea
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Notas sobre la conciliación..."
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                </div>

                {tienePermiso('financiero.conciliar') && (
                  <div className="flex justify-end">
                    <button onClick={handleGuardarConciliacion} className="btn-primary">
                      Guardar Conciliación
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Resumen de Tickets */}
            <div className="border-t border-gray-200 pt-4 mt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Resumen de Tickets</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">{conciliacion.tickets.total}</div>
                  <div className="text-xs text-gray-600 mt-1">Total</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600">{conciliacion.tickets.pendientes}</div>
                  <div className="text-xs text-gray-600 mt-1">Pendientes</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{conciliacion.tickets.ganadores}</div>
                  <div className="text-xs text-gray-600 mt-1">Ganadores</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">{conciliacion.tickets.perdedores}</div>
                  <div className="text-xs text-gray-600 mt-1">Perdedores</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-600">{conciliacion.tickets.cancelados}</div>
                  <div className="text-xs text-gray-600 mt-1">Cancelados</div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {vistaActiva === 'resumen_cajeros' && <ResumenFinancieroCajeros />}
      {vistaActiva === 'liquidaciones' && <LiquidacionesSemanales />}

      {/* Vista: Movimientos Financieros */}
      {vistaActiva === 'movimientos' && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Movimientos Financieros</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha/Hora</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Jugador</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descripción</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Monto</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Saldo Después</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {movimientos.slice(0, 50).map((movimiento) => {
                  const tipos: Record<string, { color: string; label: string }> = {
                    recarga: { color: 'text-green-600', label: 'Recarga' },
                    apuesta: { color: 'text-red-600', label: 'Apuesta' },
                    premio: { color: 'text-purple-600', label: 'Premio' },
                    ajuste: { color: 'text-blue-600', label: 'Ajuste' },
                    reembolso: { color: 'text-orange-600', label: 'Reembolso' },
                  };
                  const tipo = tipos[movimiento.tipo] || { color: 'text-gray-600', label: movimiento.tipo };

                  return (
                    <tr key={movimiento.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(movimiento.fecha).toLocaleDateString('es-DO')}
                        <br />
                        <span className="text-gray-500">{movimiento.hora}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`font-medium ${tipo.color}`}>{tipo.label}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {movimiento.jugadorId}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">{movimiento.descripcion}</td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold ${
                        movimiento.monto >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {movimiento.monto >= 0 ? '+' : ''}${(movimiento.monto / 100).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        ${(movimiento.balanceResultante / 100).toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
