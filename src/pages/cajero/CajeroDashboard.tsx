import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import CajeroLayout from '../../components/cajero/CajeroLayout';
import { useCajeroData } from '../../context/CajeroDataContext';
import { useCajeroAuth } from '../../context/CajeroAuthContext';

export default function CajeroDashboard() {
  const navigate = useNavigate();
  const { obtenerEstadisticas } = useCajeroData();
  const { cajero } = useCajeroAuth();
  const estadisticas = obtenerEstadisticas();

  const fechaHoy = useMemo(() => {
    return new Date().toLocaleDateString('es-DO', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }, []);

  return (
    <CajeroLayout>
      <div className="space-y-6">
        {/* Encabezado */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
          <p className="text-gray-600 mt-1">{fechaHoy}</p>
        </div>

        {/* ACCIÓN PRINCIPAL: VENDER PUNTOS - DESTACADO */}
        <div className="card bg-gradient-to-r from-green-600 to-green-700 text-white shadow-lg">
          <button
            onClick={() => navigate('/cajero/recargar')}
            className="w-full text-left"
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-green-100 text-sm mb-2">Acción Principal</p>
                <h3 className="text-2xl font-bold mb-1">Vender Puntos</h3>
                <p className="text-green-100 text-sm">Procesar recarga de saldo para jugadores</p>
              </div>
              <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
            </div>
          </button>
        </div>

        {/* Información del cajero y comisión */}
        {cajero && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card bg-gradient-to-r from-indigo-600 to-indigo-700 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-indigo-100 text-sm mb-1">Cajero</p>
                  <p className="text-xl font-semibold">{cajero.nombre}</p>
                </div>
                <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="card bg-gradient-to-r from-yellow-600 to-yellow-700 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-yellow-100 text-sm mb-1">Comisión Acumulada</p>
                  <p className="text-2xl font-bold">
                    {(cajero.comisionAcumulada || 0).toLocaleString()} pts
                  </p>
                  <p className="text-yellow-100 text-xs mt-1">
                    ${((cajero.comisionAcumulada || 0)).toFixed(2)} USD
                  </p>
                </div>
                <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Estadísticas de Venta del Día - PRIORIDAD */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card bg-gradient-to-br from-green-500 to-green-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm mb-1">Recargas Hoy</p>
                <p className="text-3xl font-bold">{estadisticas.totalRecargasHoy}</p>
                <p className="text-green-100 text-sm mt-1">
                  {estadisticas.montoRecargasHoy.toLocaleString()} pts
                </p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
            </div>
          </div>

          <div className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm mb-1">Monto Vendido Hoy</p>
                <p className="text-3xl font-bold">${(estadisticas.montoRecargasHoy).toFixed(2)}</p>
                <p className="text-blue-100 text-sm mt-1">
                  {estadisticas.montoRecargasHoy.toLocaleString()} pts
                </p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="card bg-gradient-to-br from-yellow-500 to-yellow-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-yellow-100 text-sm mb-1">Comisión Hoy</p>
                <p className="text-3xl font-bold">{estadisticas.comisionHoy.toLocaleString()}</p>
                <p className="text-yellow-100 text-sm mt-1">
                  ${(estadisticas.comisionHoy).toFixed(2)} USD
                </p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Gráfico de recargas últimos 7 días */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recargas - Últimos 7 Días</h3>
          <div className="space-y-3">
            {estadisticas.recargasUltimos7Dias.map((dia, index) => {
              const fechaFormateada = new Date(dia.fecha).toLocaleDateString('es-DO', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              });
              const maxMonto = Math.max(...estadisticas.recargasUltimos7Dias.map((d) => d.monto), 1);
              const porcentaje = (dia.monto / maxMonto) * 100;

              return (
                <div key={index} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-700 font-medium">{fechaFormateada}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-gray-600">{dia.cantidad} recargas</span>
                      <span className="text-gray-900 font-semibold">{dia.monto.toLocaleString()} pts</span>
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full transition-all"
                      style={{ width: `${porcentaje}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Acciones Rápidas - Reorganizadas por Prioridad */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Acciones Rápidas</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Crear perfil de jugador */}
            <button
              onClick={() => navigate('/cajero/jugadores/nuevo')}
              className="card hover:shadow-lg transition-shadow text-left group border-2 border-green-200 hover:border-green-400"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center group-hover:bg-green-200 transition-colors">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Crear jugador</h3>
                  <p className="text-sm text-gray-600">Registrar nuevo perfil de jugador</p>
                </div>
              </div>
            </button>

            {/* Buscar Jugador para Vender */}
            <button
              onClick={() => navigate('/cajero/jugadores')}
              className="card hover:shadow-lg transition-shadow text-left group border-2 border-blue-200 hover:border-blue-400"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Buscar Jugador</h3>
                  <p className="text-sm text-gray-600">Buscar jugador para vender puntos</p>
                </div>
              </div>
            </button>

            {/* Segunda prioridad: Panel de Venta */}
            <button
              onClick={() => navigate('/cajero/venta')}
              className="card hover:shadow-lg transition-shadow text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center group-hover:bg-indigo-200 transition-colors">
                  <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Panel de Venta</h3>
                  <p className="text-sm text-gray-600">Resumen de venta y balance</p>
                </div>
              </div>
            </button>

            {/* Tercera prioridad: Transacciones */}
            <button
              onClick={() => navigate('/cajero/transacciones')}
              className="card hover:shadow-lg transition-shadow text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                  <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Transacciones</h3>
                  <p className="text-sm text-gray-600">Historial de transacciones</p>
                </div>
              </div>
            </button>

            {/* Cuarta prioridad: Reportes */}
            <button
              onClick={() => navigate('/cajero/reportes')}
              className="card hover:shadow-lg transition-shadow text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center group-hover:bg-orange-200 transition-colors">
                  <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Reportes</h3>
                  <p className="text-sm text-gray-600">Estadísticas y reportes</p>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Estadísticas Adicionales - Comisiones y Otros */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card bg-gradient-to-br from-orange-500 to-orange-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm mb-1">Comisión Semana</p>
                <p className="text-2xl font-bold">{estadisticas.comisionSemana.toLocaleString()}</p>
                <p className="text-orange-100 text-xs mt-1">pts</p>
              </div>
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="card bg-gradient-to-br from-pink-500 to-pink-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-pink-100 text-sm mb-1">Comisión Mes</p>
                <p className="text-2xl font-bold">{estadisticas.comisionMes.toLocaleString()}</p>
                <p className="text-pink-100 text-xs mt-1">pts</p>
              </div>
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm mb-1">Jugadores Activos</p>
                <p className="text-3xl font-bold">{estadisticas.totalJugadores}</p>
                <p className="text-purple-100 text-sm mt-1">En el sistema</p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CajeroLayout>
  );
}
