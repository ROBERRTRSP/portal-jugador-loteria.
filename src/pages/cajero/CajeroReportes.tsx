import { useMemo } from 'react';
import CajeroLayout from '../../components/cajero/CajeroLayout';
import { useCajeroData } from '../../context/CajeroDataContext';

export default function CajeroReportes() {
  const { obtenerEstadisticas, recargas, movimientos, jugadores } = useCajeroData();
  const estadisticas = obtenerEstadisticas();

  const reporteDiario = useMemo(() => {
    const hoy = new Date().toISOString().split('T')[0];
    const recargasHoy = recargas.filter((r) => r.fecha === hoy && r.estado === 'completada');
    const movimientosHoy = movimientos.filter((m) => m.fecha === hoy);

    const recargasPorMetodo = recargasHoy.reduce((acc, r) => {
      acc[r.metodoPago] = (acc[r.metodoPago] || 0) + r.monto;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalRecargas: recargasHoy.length,
      montoTotalRecargas: recargasHoy.reduce((sum, r) => sum + r.monto, 0),
      recargasPorMetodo,
      totalMovimientos: movimientosHoy.length,
    };
  }, [recargas, movimientos]);

  const reporteSemanal = useMemo(() => {
    const ultimos7Dias = estadisticas.recargasUltimos7Dias;
    const totalSemana = ultimos7Dias.reduce((sum, dia) => sum + dia.monto, 0);
    const promedioDiario = totalSemana / 7;

    return {
      totalSemana,
      promedioDiario,
      dias: ultimos7Dias,
    };
  }, [estadisticas]);

  const reporteJugadores = useMemo(() => {
    const jugadoresActivos = jugadores.filter((j) => j.estado === 'activo');
    const jugadoresBloqueados = jugadores.filter((j) => j.estado === 'bloqueado');
    const saldoTotal = jugadores.reduce((sum, j) => sum + j.saldo, 0);
    const saldoPromedio = jugadores.length > 0 ? saldoTotal / jugadores.length : 0;

    return {
      total: jugadores.length,
      activos: jugadoresActivos.length,
      bloqueados: jugadoresBloqueados.length,
      saldoTotal,
      saldoPromedio,
    };
  }, [jugadores]);

  return (
    <CajeroLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Reportes y Estadísticas</h2>
          <p className="text-gray-600 mt-1">Análisis detallado del sistema</p>
        </div>

        {/* Reporte del día */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Reporte del Día</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <p className="text-sm text-green-700 mb-1">Total Recargas</p>
              <p className="text-2xl font-bold text-green-900">{reporteDiario.totalRecargas}</p>
              <p className="text-sm text-green-600 mt-1">
                {reporteDiario.montoTotalRecargas.toLocaleString()} pts
              </p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-700 mb-1">Total Movimientos</p>
              <p className="text-2xl font-bold text-blue-900">{reporteDiario.totalMovimientos}</p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
              <p className="text-sm text-purple-700 mb-1">Monto Total</p>
              <p className="text-2xl font-bold text-purple-900">
                ${reporteDiario.montoTotalRecargas.toFixed(2)}
              </p>
            </div>
          </div>

          {/* Recargas por método de pago */}
          {Object.keys(reporteDiario.recargasPorMetodo).length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <h4 className="font-semibold text-gray-900 mb-3">Recargas por Método de Pago</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(reporteDiario.recargasPorMetodo).map(([metodo, monto]) => (
                  <div key={metodo} className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-xs text-gray-600 capitalize mb-1">{metodo}</p>
                    <p className="font-bold text-gray-900">{monto.toLocaleString()} pts</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Reporte semanal */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Reporte Semanal</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-700 mb-1">Total Semana</p>
              <p className="text-2xl font-bold text-blue-900">
                {reporteSemanal.totalSemana.toLocaleString()} pts
              </p>
              <p className="text-sm text-blue-600 mt-1">
                ${reporteSemanal.totalSemana.toFixed(2)} USD
              </p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <p className="text-sm text-green-700 mb-1">Promedio Diario</p>
              <p className="text-2xl font-bold text-green-900">
                {reporteSemanal.promedioDiario.toLocaleString()} pts
              </p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
              <p className="text-sm text-purple-700 mb-1">Días con Recargas</p>
              <p className="text-2xl font-bold text-purple-900">
                {reporteSemanal.dias.filter((d) => d.cantidad > 0).length}
              </p>
            </div>
          </div>
        </div>

        {/* Reporte de jugadores */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Reporte de Jugadores</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <p className="text-sm text-gray-700 mb-1">Total Jugadores</p>
              <p className="text-2xl font-bold text-gray-900">{reporteJugadores.total}</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <p className="text-sm text-green-700 mb-1">Activos</p>
              <p className="text-2xl font-bold text-green-900">{reporteJugadores.activos}</p>
            </div>
            <div className="bg-red-50 p-4 rounded-lg border border-red-200">
              <p className="text-sm text-red-700 mb-1">Bloqueados</p>
              <p className="text-2xl font-bold text-red-900">{reporteJugadores.bloqueados}</p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-700 mb-1">Saldo Promedio</p>
              <p className="text-2xl font-bold text-blue-900">
                {reporteJugadores.saldoPromedio.toLocaleString()} pts
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex justify-between items-center">
              <span className="text-gray-700">Saldo Total en el Sistema:</span>
              <span className="text-xl font-bold text-gray-900">
                {reporteJugadores.saldoTotal.toLocaleString()} pts
              </span>
            </div>
            <div className="flex justify-between items-center mt-2">
              <span className="text-gray-700">Equivalente en USD:</span>
              <span className="text-xl font-bold text-gray-900">
                ${reporteJugadores.saldoTotal.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </CajeroLayout>
  );
}
