import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAdminData } from '../../context/AdminDataContext';
import { useInventarioNumeros, InventarioNumero } from '../../hooks/useInventarioNumeros';
export default function InventarioDetalle() {
  const { numero } = useParams<{ numero: string }>();
  const navigate = useNavigate();
  const { obtenerTickets, jugadores, loterias } = useAdminData();
  const tickets = obtenerTickets();
  const { inventario } = useInventarioNumeros(tickets, jugadores);
  
  const detalleNumero = inventario.find((item) => item.numero === numero);

  if (!detalleNumero) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => navigate('/admin/tickets')}
          className="text-primary-600 hover:text-primary-800 mb-4"
        >
          ← Volver al Inventario
        </button>
        <div className="card">
          <p className="text-gray-600">Número no encontrado</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => navigate('/admin/tickets')}
            className="text-primary-600 hover:text-primary-800 mb-4"
          >
            ← Volver al Inventario
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Detalle del Número {detalleNumero.numero}</h1>
          <p className="text-gray-600 mt-1">Análisis completo de este número</p>
        </div>
      </div>

      {/* Estadísticas Principales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card bg-blue-50 border-blue-200">
          <div className="text-sm text-blue-600 font-medium">Total Veces Jugado</div>
          <div className="text-3xl font-bold text-blue-900 mt-1">
            {detalleNumero.cantidadVecesJugado.toLocaleString()}
          </div>
        </div>
        <div className="card bg-green-50 border-green-200">
          <div className="text-sm text-green-600 font-medium">Total Puntos Vendidos</div>
          <div className="text-3xl font-bold text-green-900 mt-1">
            {detalleNumero.puntosTotalesVendidos.toLocaleString()} pts
          </div>
        </div>
        <div className="card bg-purple-50 border-purple-200">
          <div className="text-sm text-purple-600 font-medium">Clientes Únicos</div>
          <div className="text-3xl font-bold text-purple-900 mt-1">
            {detalleNumero.clientesUnicos}
          </div>
        </div>
        <div className="card bg-orange-50 border-orange-200">
          <div className="text-sm text-orange-600 font-medium">Última Vez</div>
          <div className="text-lg font-bold text-orange-900 mt-1">
            {new Date(detalleNumero.ultimaVezJugado).toLocaleDateString('es-DO')}
          </div>
        </div>
      </div>

      {/* Estadísticas por Tipo de Apuesta */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Ventas por Tipo de Apuesta</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <div className="text-sm text-blue-600 font-medium mb-1">Quiniela</div>
            <div className="text-2xl font-bold text-blue-900">
              {detalleNumero.conteoPorTipo.quiniela.toLocaleString()}
            </div>
            <div className="text-xs text-blue-700 mt-1">
              {detalleNumero.puntosPorTipo.quiniela.toLocaleString()} pts vendidos
            </div>
          </div>
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <div className="text-sm text-green-600 font-medium mb-1">Palé</div>
            <div className="text-2xl font-bold text-green-900">
              {detalleNumero.conteoPorTipo.pale.toLocaleString()}
            </div>
            <div className="text-xs text-green-700 mt-1">
              {detalleNumero.puntosPorTipo.pale.toLocaleString()} pts vendidos
            </div>
          </div>
          <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
            <div className="text-sm text-purple-600 font-medium mb-1">Tripleta</div>
            <div className="text-2xl font-bold text-purple-900">
              {detalleNumero.conteoPorTipo.tripleta.toLocaleString()}
            </div>
            <div className="text-xs text-purple-700 mt-1">
              {detalleNumero.puntosPorTipo.tripleta.toLocaleString()} pts vendidos
            </div>
          </div>
          <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
            <div className="text-sm text-orange-600 font-medium mb-1">Super Palé</div>
            <div className="text-2xl font-bold text-orange-900">
              {detalleNumero.conteoPorTipo.superpale.toLocaleString()}
            </div>
            <div className="text-xs text-orange-700 mt-1">
              {detalleNumero.puntosPorTipo.superpale.toLocaleString()} pts vendidos
            </div>
          </div>
        </div>
      </div>

      {/* Información Adicional */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Loterías */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Loterías</h3>
          <div className="space-y-2">
            {detalleNumero.loterias.map((loteriaId) => {
              const loteria = loterias.find((l) => l.id === loteriaId);
              return (
                <div key={loteriaId} className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: loteria?.color || '#gray' }}
                  />
                  <span className="text-gray-700">{loteria?.nombre || loteriaId}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tipos de Apuesta */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Tipos de Apuesta</h3>
          <div className="space-y-2">
            {detalleNumero.tiposApuesta.map((tipo) => {
              const nombres: Record<string, string> = {
                quiniela: 'Quiniela',
                pale: 'Palé',
                tripleta: 'Tripleta',
                superpale: 'Super Palé',
              };
              return (
                <div key={tipo} className="text-gray-700">
                  {nombres[tipo] || tipo}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Clientes que Jugaron este Número */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Clientes que Jugaron este Número ({detalleNumero.clientes.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cliente</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Veces Jugado</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Puntos Jugados</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {detalleNumero.clientes
                .sort((a, b) => b.puntosJugados - a.puntosJugados)
                .map((cliente) => (
                  <tr key={cliente.jugadorId} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{cliente.nombre}</div>
                      <div className="text-xs text-gray-500">ID: {cliente.jugadorId}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {cliente.vecesJugado}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-green-600">
                      {cliente.puntosJugados.toLocaleString()} pts
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm">
                      <button
                        onClick={() => navigate(`/admin/usuarios/jugadores/${cliente.jugadorId}`)}
                        className="text-primary-600 hover:text-primary-800 font-medium"
                      >
                        Ver Cliente
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tickets Relacionados */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Tickets Relacionados ({detalleNumero.tickets.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ticket</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Monto</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {detalleNumero.tickets
                .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                .map((ticket) => {
                  const ticketCompleto = tickets.find((t) => t.id === ticket.ticketId);
                  return (
                    <tr key={ticket.ticketId} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{ticket.ticketNumero}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        {new Date(ticket.fecha).toLocaleDateString('es-DO')}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-green-600">
                        {ticket.monto.toLocaleString()} pts
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm">
                        <button
                          onClick={() => navigate(`/admin/tickets/${ticket.ticketId}`)}
                          className="text-primary-600 hover:text-primary-800 font-medium"
                        >
                          Ver Ticket
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
