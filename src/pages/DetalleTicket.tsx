import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import Layout from '../components/Layout';
import { useAdminData } from '../context/AdminDataContext';

export default function DetalleTicket() {
  const { id } = useParams<{ id: string }>();
  const { tickets, cancelarTicket, puedeCancelarTicket } = useData();
  const { loterias: mockLoterias } = useAdminData();
  const navigate = useNavigate();
  const [cancelando, setCancelando] = useState(false);

  const ticket = tickets.find((t) => t.id === id);
  const puedeCancelar = ticket ? puedeCancelarTicket(ticket) : false;

  if (!ticket) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto">
          <div className="card text-center py-12">
            <p className="text-gray-600 mb-4">Ticket no encontrado</p>
            <button onClick={() => navigate('/tickets')} className="btn-primary">
              Volver a Tickets
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  const getEstadoColor = (estado: string) => {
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

  const tiposApuesta: Record<string, string> = {
    quiniela: 'Quiniela',
    pale: 'Palé',
    tripleta: 'Tripleta',
    superpale: 'Super Palé',
  };

  const handleCancelar = async () => {
    if (!ticket) return;
    
    if (!window.confirm(`¿Estás seguro de que quieres cancelar el ticket ${ticket.numero}? Se reembolsarán ${ticket.montoTotal} pts a tu saldo.`)) {
      return;
    }

    setCancelando(true);
    const resultado = cancelarTicket(ticket.id);
    
    if (resultado.exito) {
      alert(resultado.mensaje);
      navigate('/tickets');
    } else {
      alert(resultado.mensaje);
    }
    
    setCancelando(false);
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => navigate('/tickets')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Volver a Tickets
        </button>

        {/* Recibo de lotería - Estilo real */}
        <div className="bg-white border border-gray-400 shadow-lg max-w-xs mx-auto mb-6 font-mono text-xs">
          {/* Encabezado */}
          <div className="p-2 text-center border-b border-gray-400">
            <div className="text-sm font-bold">PORTAL DEL JUGADOR ** COPIA **</div>
            <div className="text-[10px] text-gray-600 mt-0.5">
              {new Date().toLocaleDateString('es-DO', { 
                day: '2-digit', 
                month: '2-digit', 
                year: 'numeric' 
              })} {new Date().toLocaleTimeString('es-DO', { 
                hour: '2-digit', 
                minute: '2-digit',
                hour12: true 
              })}
            </div>
          </div>

          {/* Información del ticket */}
          <div className="p-2 space-y-0.5 border-b border-gray-400">
            <div className="flex justify-between">
              <span className="font-semibold">Ticket:</span>
              <span className="font-bold">{ticket.numero}</span>
            </div>
            <div className="flex justify-between">
              <span>Fecha:</span>
              <span>{ticket.fecha} {ticket.hora}</span>
            </div>
            <div className="text-[9px] text-gray-500 break-all mt-1">
              {ticket.id.toUpperCase()}
            </div>
          </div>

          {/* Separador */}
          <div className="text-center py-1 border-b border-gray-400">
            <div className="text-[10px]">================================</div>
          </div>

          {/* Agrupar jugadas por lotería */}
          {(() => {
            const jugadasPorLoteria = ticket.jugadas.reduce((acc, jugada) => {
              const loteriaId = jugada.loteriaId;
              if (!acc[loteriaId]) {
                acc[loteriaId] = [];
              }
              acc[loteriaId].push(jugada);
              return acc;
            }, {} as Record<string, typeof ticket.jugadas>);

            return Object.entries(jugadasPorLoteria).map(([loteriaId, jugadas]) => {
              const loteria = mockLoterias.find((l) => l.id === loteriaId);
              const totalLoteria = jugadas.reduce((sum, j) => sum + j.monto, 0);
              
              return (
                <div key={loteriaId} className="border-b border-gray-400">
                  {/* Nombre de lotería y total */}
                  <div className="p-2 text-center border-b border-gray-400">
                    <div className="font-bold uppercase">
                      {tiposApuesta[jugadas[0].tipoApuesta] || jugadas[0].tipoApuesta} {loteria?.nombre?.toUpperCase()}: {totalLoteria.toFixed(2)} pts
                    </div>
                  </div>

                  {/* Separador */}
                  <div className="text-center py-0.5">
                    <div className="text-[10px]">================================</div>
                  </div>

                  {/* Encabezado de columnas */}
                  <div className="p-2 pb-1 border-b border-dashed border-gray-300">
                    <div className="grid grid-cols-4 gap-1 text-[10px] font-semibold">
                      <span>JUGADA</span>
                      <span className="text-right">MONTO</span>
                      <span>JUGADA</span>
                      <span className="text-right">MONTO</span>
                    </div>
                  </div>

                  {/* Jugadas en formato de dos columnas */}
                  <div className="p-2">
                    {Array.from({ length: Math.ceil(jugadas.length / 2) }).map((_, rowIdx) => {
                      const jugada1 = jugadas[rowIdx * 2];
                      const jugada2 = jugadas[rowIdx * 2 + 1];
                      const numerosStr1 = jugada1.numeros.join('-');
                      const numerosStr2 = jugada2 ? jugada2.numeros.join('-') : '';
                      
                      return (
                        <div key={jugada1.id} className="grid grid-cols-4 gap-1 text-[10px] py-0.5">
                          <span className="truncate">{numerosStr1}</span>
                          <span className="text-right">{jugada1.monto.toFixed(2)}</span>
                          {jugada2 ? (
                            <>
                              <span className="truncate">{numerosStr2}</span>
                              <span className="text-right">{jugada2.monto.toFixed(2)}</span>
                            </>
                          ) : (
                            <>
                              <span></span>
                              <span></span>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            });
          })()}

          {/* Total */}
          <div className="p-2 text-center border-t-2 border-gray-400 border-b border-gray-400">
            <div className="text-xs font-bold">
              -- TOTAL: {ticket.montoTotal.toFixed(2)} pts --
            </div>
          </div>

          {/* Información de premios */}
          {ticket.posiblePremio && (
            <div className="p-2 text-[9px] space-y-0.5 border-b border-gray-400">
              <div className="font-semibold">Premios:</div>
              <div>1st: {ticket.posiblePremio.toFixed(2)} pts</div>
              <div>Pale: {(ticket.posiblePremio * 0.5).toFixed(2)} pts</div>
              <div>Tripleta: {(ticket.posiblePremio * 2).toFixed(2)} pts</div>
            </div>
          )}

          {/* Advertencia */}
          <div className="p-2 text-center border-b border-gray-400">
            <div className="text-[10px] font-bold">NO TICKET, NO MONEY</div>
          </div>

          {/* Pie */}
          <div className="p-2 text-center">
            <div className="text-[9px] text-gray-600">
              -- 1 of 1 --
            </div>
          </div>
        </div>

        {/* Acciones */}
        <div className="max-w-sm mx-auto space-y-3">
          {puedeCancelar && (
            <button
              onClick={handleCancelar}
              disabled={cancelando}
              className="w-full px-4 py-3 bg-red-50 hover:bg-red-100 text-red-700 font-semibold rounded-lg border-2 border-red-200 transition-colors disabled:opacity-50"
            >
              {cancelando ? 'Cancelando...' : `Cancelar Ticket (Reembolsar ${ticket.montoTotal} pts)`}
            </button>
          )}
          <div className="flex gap-4">
            <button onClick={() => navigate('/apostar')} className="btn-primary flex-1">
              Nueva Apuesta Similar
            </button>
            <button onClick={() => navigate('/tickets')} className="btn-secondary flex-1">
              Ver Todos los Tickets
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
