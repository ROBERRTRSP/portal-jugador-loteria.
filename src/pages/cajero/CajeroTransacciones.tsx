import { useState, useMemo } from 'react';
import CajeroLayout from '../../components/cajero/CajeroLayout';
import { useCajeroData } from '../../context/CajeroDataContext';
import { Movimiento } from '../../types';

export default function CajeroTransacciones() {
  const { movimientos, jugadores } = useCajeroData();
  const [filtroTipo, setFiltroTipo] = useState<string>('todos');
  const [filtroFecha, setFiltroFecha] = useState<string>(new Date().toISOString().split('T')[0]);
  const [busquedaJugador, setBusquedaJugador] = useState('');

  const movimientosFiltrados = useMemo(() => {
    let filtrados: Movimiento[] = [...movimientos];

    // Filtrar por tipo
    if (filtroTipo !== 'todos') {
      filtrados = filtrados.filter((m) => m.tipo === filtroTipo);
    }

    // Filtrar por fecha
    if (filtroFecha) {
      filtrados = filtrados.filter((m) => m.fecha === filtroFecha);
    }

    // Filtrar por jugador
    if (busquedaJugador.trim()) {
      const terminoLower = busquedaJugador.toLowerCase();
      filtrados = filtrados.filter((m) => {
        const jugador = jugadores.find((j) => j.id === m.jugadorId);
        return (
          jugador?.nombre.toLowerCase().includes(terminoLower) ||
          jugador?.usuario.toLowerCase().includes(terminoLower) ||
          m.jugadorId === busquedaJugador
        );
      });
    }

    return filtrados.sort((a, b) => {
      const fechaA = new Date(`${a.fecha} ${a.hora}`);
      const fechaB = new Date(`${b.fecha} ${b.hora}`);
      return fechaB.getTime() - fechaA.getTime();
    });
  }, [movimientos, filtroTipo, filtroFecha, busquedaJugador, jugadores]);

  const estadisticas = useMemo(() => {
    const recargas = movimientosFiltrados.filter((m) => m.tipo === 'recarga');
    const apuestas = movimientosFiltrados.filter((m) => m.tipo === 'apuesta');
    const premios = movimientosFiltrados.filter((m) => m.tipo === 'premio');

    return {
      totalRecargas: recargas.reduce((sum, m) => sum + m.monto, 0),
      totalApuestas: Math.abs(apuestas.reduce((sum, m) => sum + m.monto, 0)),
      totalPremios: premios.reduce((sum, m) => sum + m.monto, 0),
      cantidadTransacciones: movimientosFiltrados.length,
    };
  }, [movimientosFiltrados]);

  const obtenerNombreJugador = (jugadorId: string) => {
    const jugador = jugadores.find((j) => j.id === jugadorId);
    return jugador?.nombre || 'Jugador desconocido';
  };

  const obtenerColorTipo = (tipo: string) => {
    switch (tipo) {
      case 'recarga':
        return 'bg-green-100 text-green-800';
      case 'apuesta':
        return 'bg-blue-100 text-blue-800';
      case 'premio':
        return 'bg-yellow-100 text-yellow-800';
      case 'reembolso':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <CajeroLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Transacciones</h2>
          <p className="text-gray-600 mt-1">Historial completo de transacciones del sistema</p>
        </div>

        {/* Estadísticas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card bg-green-50 border border-green-200">
            <p className="text-sm text-green-700 mb-1">Recargas</p>
            <p className="text-2xl font-bold text-green-900">
              {estadisticas.totalRecargas.toLocaleString()} pts
            </p>
          </div>
          <div className="card bg-blue-50 border border-blue-200">
            <p className="text-sm text-blue-700 mb-1">Apuestas</p>
            <p className="text-2xl font-bold text-blue-900">
              {estadisticas.totalApuestas.toLocaleString()} pts
            </p>
          </div>
          <div className="card bg-yellow-50 border border-yellow-200">
            <p className="text-sm text-yellow-700 mb-1">Premios</p>
            <p className="text-2xl font-bold text-yellow-900">
              {estadisticas.totalPremios.toLocaleString()} pts
            </p>
          </div>
          <div className="card bg-gray-50 border border-gray-200">
            <p className="text-sm text-gray-700 mb-1">Total Transacciones</p>
            <p className="text-2xl font-bold text-gray-900">
              {estadisticas.cantidadTransacciones}
            </p>
          </div>
        </div>

        {/* Filtros */}
        <div className="card">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Tipo</label>
              <select
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value)}
                className="input-field"
              >
                <option value="todos">Todos</option>
                <option value="recarga">Recargas</option>
                <option value="apuesta">Apuestas</option>
                <option value="premio">Premios</option>
                <option value="reembolso">Reembolsos</option>
                <option value="ajuste">Ajustes</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Fecha</label>
              <input
                type="date"
                value={filtroFecha}
                onChange={(e) => setFiltroFecha(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Buscar Jugador</label>
              <input
                type="text"
                value={busquedaJugador}
                onChange={(e) => setBusquedaJugador(e.target.value)}
                className="input-field"
                placeholder="Nombre o usuario..."
              />
            </div>
          </div>
        </div>

        {/* Lista de transacciones */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Transacciones ({movimientosFiltrados.length})
          </h3>
          {movimientosFiltrados.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Fecha/Hora</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Jugador</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Tipo</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Monto</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Saldo Final</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Descripción</th>
                  </tr>
                </thead>
                <tbody>
                  {movimientosFiltrados.map((movimiento) => (
                    <tr key={movimiento.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm text-gray-900">
                        {movimiento.fecha} {movimiento.hora}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900">
                        {obtenerNombreJugador(movimiento.jugadorId)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-1 rounded-full text-xs font-medium capitalize ${obtenerColorTipo(
                            movimiento.tipo
                          )}`}
                        >
                          {movimiento.tipo}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-4 text-sm font-semibold ${
                          movimiento.monto > 0 ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        {movimiento.monto > 0 ? '+' : ''}
                        {movimiento.monto.toLocaleString()} pts
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900">
                        {movimiento.balanceResultante.toLocaleString()} pts
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {movimiento.descripcion}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No hay transacciones que coincidan con los filtros</p>
          )}
        </div>
      </div>
    </CajeroLayout>
  );
}
