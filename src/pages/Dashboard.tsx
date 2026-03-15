import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import Layout from '../components/Layout';
import { useAdminData } from '../context/AdminDataContext';

export default function Dashboard() {
  const { jugador } = useAuth();
  const { tickets } = useData();
  const { loterias: mockLoterias } = useAdminData();
  const navigate = useNavigate();

  // Filtrar tickets de hoy
  const hoy = new Date().toISOString().split('T')[0];
  const ticketsHoy = tickets
    .filter((t) => t.fecha === hoy)
    .slice(0, 3)
    .map((t) => {
      const primeraJugada = t.jugadas[0];
      const loteria = mockLoterias.find((l) => l.id === primeraJugada.loteriaId);
      return {
        id: t.id,
        numero: t.numero,
        monto: t.montoTotal,
        estado: t.estado,
        loteria: loteria?.nombre || 'N/A',
      };
    });

  const loteriasDisponibles = mockLoterias.map((l) => ({
    ...l,
    proximoCierre: '14:30', // TODO: Calcular desde sorteos reales
  }));

  return (
    <Layout>
      {/* Saludo y saldo destacado */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Hola, {jugador?.nombre.split(' ')[0] || 'Jugador'}
        </h2>
        <div className="card bg-gradient-to-r from-primary-600 to-primary-700 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-100 text-sm mb-1">Saldo disponible</p>
              <p className="text-3xl font-bold">{jugador?.saldo.toLocaleString() || 0} pts</p>
              <p className="text-primary-200 text-sm mt-1">
                ${(jugador?.saldo || 0).toFixed(2)} USD
              </p>
            </div>
            <button
              onClick={() => navigate('/recargar')}
              className="bg-white text-primary-600 px-4 py-2 rounded-lg font-semibold hover:bg-primary-50 transition-colors"
            >
              Recargar
            </button>
          </div>
        </div>
      </div>

      {/* Botón principal: Apostar */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/apostar')}
          className="btn-primary w-full text-lg py-4 flex items-center justify-center gap-2"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nueva Apuesta
        </button>
      </div>

      {/* Tickets de hoy */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Tickets de hoy</h3>
          <button
            onClick={() => navigate('/tickets')}
            className="text-primary-600 text-sm font-medium hover:text-primary-700"
          >
            Ver todos
          </button>
        </div>
        {ticketsHoy.length > 0 ? (
          <div className="space-y-3">
            {ticketsHoy.map((ticket) => (
              <div
                key={ticket.id}
                className="card cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => navigate(`/tickets/${ticket.id}`)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">{ticket.numero}</p>
                    <p className="text-sm text-gray-600">{ticket.loteria}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">{ticket.monto} pts</p>
                    <span
                      className={`inline-block px-2 py-1 text-xs rounded-full ${
                        ticket.estado === 'pendiente'
                          ? 'bg-yellow-100 text-yellow-800'
                          : ticket.estado === 'ganador'
                          ? 'bg-green-100 text-green-800'
                          : ticket.estado === 'perdedor'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {ticket.estado}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card text-center py-8 text-gray-500">
            <p>No tienes tickets hoy</p>
            <button
              onClick={() => navigate('/apostar')}
              className="text-primary-600 font-medium mt-2 hover:text-primary-700"
            >
              Haz tu primera apuesta
            </button>
          </div>
        )}
      </div>

      {/* Loterías disponibles */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Loterías disponibles hoy</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loteriasDisponibles.map((loteria) => (
            <div
              key={loteria.id}
              className="card cursor-pointer hover:shadow-lg transition-all duration-200 hover:scale-[1.02] border-2 border-gray-100 hover:border-gray-200"
              onClick={() => navigate('/apostar')}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-6 h-6 rounded-full shadow-sm"
                    style={{ backgroundColor: loteria.color }}
                  />
                  <h4 className="font-bold text-lg text-gray-900">{loteria.nombre}</h4>
                </div>
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <div className="pt-3 border-t border-gray-100">
                <p className="text-sm text-gray-600">
                  Próximo cierre: <span className="font-semibold text-gray-900">{loteria.proximoCierre}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Accesos rápidos */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button
          onClick={() => navigate('/tickets')}
          className="card text-center hover:shadow-md transition-shadow"
        >
          <svg className="w-8 h-8 mx-auto mb-2 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-sm font-medium text-gray-900">Mis Tickets</p>
        </button>

        <button
          onClick={() => navigate('/movimientos')}
          className="card text-center hover:shadow-md transition-shadow"
        >
          <svg className="w-8 h-8 mx-auto mb-2 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p className="text-sm font-medium text-gray-900">Movimientos</p>
        </button>

        <button
          onClick={() => navigate('/resultados')}
          className="card text-center hover:shadow-md transition-shadow"
        >
          <svg className="w-8 h-8 mx-auto mb-2 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <p className="text-sm font-medium text-gray-900">Resultados</p>
        </button>

        <button
          onClick={() => navigate('/perfil')}
          className="card text-center hover:shadow-md transition-shadow"
        >
          <svg className="w-8 h-8 mx-auto mb-2 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <p className="text-sm font-medium text-gray-900">Perfil</p>
        </button>
      </div>
    </Layout>
  );
}
