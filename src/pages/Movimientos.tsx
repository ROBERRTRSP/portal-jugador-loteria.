import { useState } from 'react';
import { useData } from '../context/DataContext';
import Layout from '../components/Layout';
import { Movimiento } from '../types';

export default function Movimientos() {
  const { movimientos } = useData();
  const [filtroTipo, setFiltroTipo] = useState<string>('todos');
  const [filtroFecha, setFiltroFecha] = useState<string>('todos');

  const hoy = new Date().toISOString().split('T')[0];
  const ayer = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const inicioSemana = new Date();
  inicioSemana.setDate(inicioSemana.getDate() - inicioSemana.getDay());
  const inicioSemanaStr = inicioSemana.toISOString().split('T')[0];

  let movimientosFiltrados = [...movimientos];

  // Filtrar por fecha
  if (filtroFecha === 'hoy') {
    movimientosFiltrados = movimientosFiltrados.filter((m) => m.fecha === hoy);
  } else if (filtroFecha === 'ayer') {
    movimientosFiltrados = movimientosFiltrados.filter((m) => m.fecha === ayer);
  } else if (filtroFecha === 'semana') {
    movimientosFiltrados = movimientosFiltrados.filter((m) => m.fecha >= inicioSemanaStr);
  }

  // Filtrar por tipo
  if (filtroTipo !== 'todos') {
    movimientosFiltrados = movimientosFiltrados.filter((m) => m.tipo === filtroTipo);
  }

  const getTipoInfo = (tipo: Movimiento['tipo']) => {
    switch (tipo) {
      case 'recarga':
        return { label: 'Recarga', color: 'text-green-600', icon: '↑', bg: 'bg-green-50' };
      case 'apuesta':
        return { label: 'Apuesta', color: 'text-red-600', icon: '↓', bg: 'bg-red-50' };
      case 'premio':
        return { label: 'Premio', color: 'text-green-600', icon: '↑', bg: 'bg-green-50' };
      case 'ajuste':
        return { label: 'Ajuste', color: 'text-blue-600', icon: '↔', bg: 'bg-blue-50' };
      case 'reembolso':
        return { label: 'Reembolso', color: 'text-purple-600', icon: '↩', bg: 'bg-purple-50' };
      default:
        return { label: tipo, color: 'text-gray-600', icon: '•', bg: 'bg-gray-50' };
    }
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Historial de Movimientos</h2>

        {/* Filtros */}
        <div className="card mb-6">
          {/* Filtros de fecha */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Fecha</label>
            <div className="flex flex-wrap gap-2">
              {[
                { value: 'hoy', label: 'Hoy' },
                { value: 'ayer', label: 'Ayer' },
                { value: 'semana', label: 'Esta semana' },
                { value: 'todos', label: 'Todos' },
              ].map((opcion) => (
                <button
                  key={opcion.value}
                  onClick={() => setFiltroFecha(opcion.value)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filtroFecha === opcion.value
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {opcion.label}
                </button>
              ))}
            </div>
          </div>

          {/* Filtros de tipo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tipo</label>
            <div className="flex flex-wrap gap-2">
              {[
                { value: 'todos', label: 'Todos' },
                { value: 'recarga', label: 'Recargas' },
                { value: 'apuesta', label: 'Apuestas' },
                { value: 'premio', label: 'Premios' },
                { value: 'ajuste', label: 'Ajustes' },
                { value: 'reembolso', label: 'Reembolsos' },
              ].map((opcion) => (
                <button
                  key={opcion.value}
                  onClick={() => setFiltroTipo(opcion.value)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filtroTipo === opcion.value
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {opcion.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Lista de movimientos */}
        {movimientosFiltrados.length > 0 ? (
          <div className="space-y-3">
            {movimientosFiltrados.map((movimiento) => {
              const tipoInfo = getTipoInfo(movimiento.tipo);
              const esPositivo = movimiento.monto > 0;

              return (
                <div key={movimiento.id} className="card">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center ${tipoInfo.bg}`}
                      >
                        <span className={`text-xl font-bold ${tipoInfo.color}`}>
                          {tipoInfo.icon}
                        </span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900">{tipoInfo.label}</h3>
                          {movimiento.ticketId && (
                            <span className="text-xs text-gray-500">
                              Ticket {movimiento.ticketId.slice(-6)}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600">{movimiento.descripcion}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {movimiento.fecha} {movimiento.hora}
                        </p>
                      </div>
                    </div>
                    <div className="text-right ml-4">
                      <div
                        className={`text-xl font-bold ${
                          esPositivo ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        {esPositivo ? '+' : ''}
                        {movimiento.monto.toLocaleString()} pts
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Balance: {movimiento.balanceResultante.toLocaleString()} pts
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card text-center py-12">
            <svg
              className="w-16 h-16 mx-auto text-gray-400 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
            <p className="text-gray-600">No se encontraron movimientos</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
