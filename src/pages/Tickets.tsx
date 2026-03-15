import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import Layout from '../components/Layout';
import { Ticket } from '../types';
import { useAdminData } from '../context/AdminDataContext';

export default function Tickets() {
  const { tickets, cancelarTicket, puedeCancelarTicket } = useData();
  const { loterias: mockLoterias } = useAdminData();
  const navigate = useNavigate();
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');
  const [filtroFecha, setFiltroFecha] = useState<string>('hoy');
  const [busqueda, setBusqueda] = useState('');
  const [cancelandoId, setCancelandoId] = useState<string | null>(null);

  const hoy = new Date().toISOString().split('T')[0];
  const ayer = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const inicioSemana = new Date();
  inicioSemana.setDate(inicioSemana.getDate() - inicioSemana.getDay());
  const inicioSemanaStr = inicioSemana.toISOString().split('T')[0];

  let ticketsFiltrados = [...tickets];

  // Filtrar por fecha
  if (filtroFecha === 'hoy') {
    ticketsFiltrados = ticketsFiltrados.filter((t) => t.fecha === hoy);
  } else if (filtroFecha === 'ayer') {
    ticketsFiltrados = ticketsFiltrados.filter((t) => t.fecha === ayer);
  } else if (filtroFecha === 'semana') {
    ticketsFiltrados = ticketsFiltrados.filter((t) => t.fecha >= inicioSemanaStr);
  }

  // Filtrar por estado
  if (filtroEstado !== 'todos') {
    ticketsFiltrados = ticketsFiltrados.filter((t) => t.estado === filtroEstado);
  }

  // Buscar por número de ticket
  if (busqueda) {
    ticketsFiltrados = ticketsFiltrados.filter((t) =>
      t.numero.toLowerCase().includes(busqueda.toLowerCase())
    );
  }

  const getEstadoColor = (estado: Ticket['estado']) => {
    switch (estado) {
      case 'pendiente':
        return 'bg-yellow-100 text-yellow-800';
      case 'ganador':
        return 'bg-green-100 text-green-800';
      case 'perdedor':
        return 'bg-red-100 text-red-800';
      case 'cancelado':
        return 'bg-gray-100 text-gray-800';
      case 'expirado':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleCancelarTicket = async (e: React.MouseEvent, ticketId: string) => {
    e.stopPropagation(); // Evitar navegar al detalle
    
    if (!window.confirm('¿Estás seguro de que quieres cancelar este ticket?')) {
      return;
    }

    setCancelandoId(ticketId);
    const resultado = cancelarTicket(ticketId);
    
    if (resultado.exito) {
      alert(resultado.mensaje);
    } else {
      alert(resultado.mensaje);
    }
    
    setCancelandoId(null);
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Mis Tickets</h2>

        {/* Filtros */}
        <div className="card mb-6">
          {/* Busqueda */}
          <div className="mb-4">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="input-field"
              placeholder="Buscar por número de ticket..."
            />
          </div>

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

          {/* Filtros de estado */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
            <div className="flex flex-wrap gap-2">
              {[
                { value: 'todos', label: 'Todos' },
                { value: 'pendiente', label: 'Pendiente' },
                { value: 'ganador', label: 'Ganador' },
                { value: 'perdedor', label: 'Perdedor' },
                { value: 'cancelado', label: 'Cancelado' },
              ].map((opcion) => (
                <button
                  key={opcion.value}
                  onClick={() => setFiltroEstado(opcion.value)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filtroEstado === opcion.value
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

        {/* Lista de tickets */}
        {ticketsFiltrados.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ticketsFiltrados.map((ticket) => {
              const primeraJugada = ticket.jugadas[0];
              const loteria = mockLoterias.find((l) => l.id === primeraJugada.loteriaId);
              const puedeCancelar = puedeCancelarTicket(ticket);
              
              return (
                <div
                  key={ticket.id}
                  className="bg-white border-2 border-gray-800 shadow-md hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => navigate(`/tickets/${ticket.id}`)}
                >
                  {/* Encabezado del recibo */}
                  <div className="border-b-2 border-gray-800 p-2 text-center bg-gray-50">
                    <div className="text-sm font-bold">PORTAL DEL JUGADOR</div>
                    <div className="text-[10px] text-gray-600">Lotería Nacional</div>
                  </div>

                  {/* Contenido */}
                  <div className="p-3 space-y-2">
                    <div className="flex justify-between items-center border-b border-dashed border-gray-300 pb-2">
                      <span className="text-xs font-semibold">TICKET:</span>
                      <span className="font-mono font-bold text-base">{ticket.numero}</span>
                    </div>
                    
                    <div className="flex justify-between text-xs">
                      <span>{ticket.fecha} {ticket.hora}</span>
                      <span className={`font-semibold uppercase ${getEstadoColor(ticket.estado).split(' ')[1]}`}>
                        {ticket.estado}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1 border-t border-dashed border-gray-300">
                      <div
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: loteria?.color }}
                      />
                      <span className="text-xs font-semibold uppercase flex-1">{loteria?.nombre}</span>
                    </div>

                    <div className="text-xs text-gray-600">
                      Sorteo: {ticket.sorteoFecha} {ticket.sorteoHora}
                    </div>

                    <div className="flex gap-1 flex-wrap">
                      {primeraJugada.numeros.slice(0, 3).map((numero, i) => (
                        <span
                          key={i}
                          className="px-1.5 py-0.5 bg-gray-100 border border-gray-400 rounded text-[10px] font-mono font-bold"
                        >
                          {numero}
                        </span>
                      ))}
                      {primeraJugada.numeros.length > 3 && (
                        <span className="px-1.5 py-0.5 text-[10px] text-gray-500">+{primeraJugada.numeros.length - 3}</span>
                      )}
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t-2 border-gray-800">
                      <span className="text-xs font-bold uppercase">Total:</span>
                      <span className="text-base font-mono font-bold">{ticket.montoTotal.toLocaleString()} pts</span>
                    </div>

                    {ticket.posiblePremio && (
                      <div className="flex justify-between items-center pt-1 border-t border-dashed border-gray-300">
                        <span className="text-[10px] font-semibold text-green-700 uppercase">Premio:</span>
                        <span className="text-sm font-mono font-bold text-green-700">
                          {ticket.posiblePremio.toLocaleString()} pts
                        </span>
                      </div>
                    )}

                    {puedeCancelar && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCancelarTicket(e, ticket.id);
                        }}
                        disabled={cancelandoId === ticket.id}
                        className="w-full mt-2 px-2 py-1.5 text-[10px] font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors disabled:opacity-50"
                      >
                        {cancelandoId === ticket.id ? 'Cancelando...' : 'Cancelar Ticket'}
                      </button>
                    )}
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
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <p className="text-gray-600 mb-2">No se encontraron tickets</p>
            <button
              onClick={() => navigate('/apostar')}
              className="text-primary-600 font-medium hover:text-primary-700"
            >
              Crear nueva apuesta
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}
