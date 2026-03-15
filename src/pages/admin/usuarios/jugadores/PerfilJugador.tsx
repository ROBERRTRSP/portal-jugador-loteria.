import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAdminData } from '../../../../context/AdminDataContext';
import { useAdminAuth } from '../../../../context/AdminAuthContext';
import { Jugador } from '../../../../types';
import { mockLoterias } from '../../../../data/mockData';

type TabActivo = 'resumen' | 'jugadas' | 'tickets' | 'premios' | 'pagos' | 'auditoria';

export default function PerfilJugador() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    obtenerJugadores,
    obtenerCajeros,
    obtenerTickets,
    obtenerMovimientos,
    actualizarJugador,
    bloquearJugador,
    desbloquearJugador,
    ajustarSaldoJugador,
    auditLogs,
  } = useAdminData();
  const { tienePermiso } = useAdminAuth();

  const [tabActivo, setTabActivo] = useState<TabActivo>('resumen');
  const [mostrarModalEditar, setMostrarModalEditar] = useState(false);
  const [mostrarModalAjuste, setMostrarModalAjuste] = useState(false);
  const [montoAjuste, setMontoAjuste] = useState('');
  const [tipoAjuste, setTipoAjuste] = useState<'sumar' | 'restar'>('sumar');
  const [razonAjuste, setRazonAjuste] = useState('');
  const [formJugador, setFormJugador] = useState({
    nombre: '',
    telefono: '',
    usuario: '',
    cajeroId: '',
    estado: 'activo' as 'activo' | 'bloqueado',
  });

  const jugadores = obtenerJugadores();
  const cajeros = obtenerCajeros();
  const tickets = obtenerTickets();
  const movimientos = obtenerMovimientos();

  const jugador = jugadores.find((j) => j.id === id);

  if (!jugador) {
    return (
      <div className="space-y-6">
        <div className="card text-center py-12">
          <p className="text-gray-600 mb-4">Jugador no encontrado</p>
          <button onClick={() => navigate('/admin/usuarios/jugadores')} className="btn-primary">
            Volver a Jugadores
          </button>
        </div>
      </div>
    );
  }

  // Calcular estadísticas del jugador
  const estadisticas = useMemo(() => {
    const ticketsJugador = tickets.filter((t) => t.jugadorId === jugador.id);
    const movimientosJugador = movimientos.filter((m) => m.jugadorId === jugador.id);

    const totalJugado = ticketsJugador.reduce((sum, t) => sum + t.montoTotal, 0);
    const ticketsGanadores = ticketsJugador.filter((t) => t.estado === 'ganador');
    const totalGanado = ticketsGanadores.reduce((sum, t) => sum + (t.posiblePremio || 0), 0);
    const premiosPagados = movimientosJugador
      .filter((m) => m.tipo === 'premio')
      .reduce((sum, m) => sum + Math.abs(m.monto), 0);
    const premiosPendientes = totalGanado - premiosPagados;

    const recargasTotales = movimientosJugador
      .filter((m) => m.tipo === 'recarga')
      .reduce((sum, m) => sum + Math.abs(m.monto), 0);

    const apuestasTotales = movimientosJugador
      .filter((m) => m.tipo === 'apuesta')
      .reduce((sum, m) => sum + Math.abs(m.monto), 0);

    const balanceNeto = recargasTotales + totalGanado - apuestasTotales;

    const promedioPorTicket = ticketsJugador.length > 0 ? totalJugado / ticketsJugador.length : 0;

    // Calcular primera y última jugada
    const fechasTickets = ticketsJugador.map((t) => new Date(t.fecha).getTime()).filter((t) => !isNaN(t));
    const primeraJugada = fechasTickets.length > 0 ? new Date(Math.min(...fechasTickets)).toISOString() : null;
    const ultimaJugada = fechasTickets.length > 0 ? new Date(Math.max(...fechasTickets)).toISOString() : null;

    // Tipo de apuesta favorito
    const tiposApuesta: Record<string, number> = {};
    ticketsJugador.forEach((t) => {
      t.jugadas.forEach((j) => {
        tiposApuesta[j.tipoApuesta] = (tiposApuesta[j.tipoApuesta] || 0) + 1;
      });
    });
    const tipoApuestaFavorito = Object.entries(tiposApuesta).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

    // Lotería favorita
    const loterias: Record<string, number> = {};
    ticketsJugador.forEach((t) => {
      t.jugadas.forEach((j) => {
        loterias[j.loteriaId] = (loterias[j.loteriaId] || 0) + 1;
      });
    });
    const loteriaFavorita = Object.entries(loterias).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
    const loteriaFavoritaNombre = loteriaFavorita !== 'N/A' ? mockLoterias.find((l) => l.id === loteriaFavorita)?.nombre : 'N/A';

    return {
      totalJugado,
      totalGanado,
      premiosPagados,
      premiosPendientes,
      ticketsEmitidos: ticketsJugador.length,
      ticketsGanadores: ticketsGanadores.length,
      balanceActual: jugador.saldo,
      recargasTotales,
      apuestasTotales,
      balanceNeto,
      promedioPorTicket,
      primeraJugada,
      ultimaJugada,
      tipoApuestaFavorito,
      loteriaFavorita: loteriaFavoritaNombre,
    };
  }, [jugador, tickets, movimientos]);

  // Tickets del jugador
  const ticketsJugador = useMemo(() => {
    return tickets.filter((t) => t.jugadorId === jugador.id);
  }, [tickets, jugador]);

  // Jugadas del jugador (todas las jugadas de todos los tickets)
  const jugadasJugador = useMemo(() => {
    const jugadas: Array<{
      ticketId: string;
      ticketNumero: string;
      fecha: string;
      hora: string;
      tipoApuesta: string;
      numeros: string;
      loteria: string;
      monto: number;
      estado: string;
    }> = [];

    ticketsJugador.forEach((ticket) => {
      ticket.jugadas.forEach((jugada) => {
        const loteria = mockLoterias.find((l) => l.id === jugada.loteriaId);
        jugadas.push({
          ticketId: ticket.id,
          ticketNumero: ticket.numero,
          fecha: ticket.fecha,
          hora: ticket.hora,
          tipoApuesta: jugada.tipoApuesta,
          numeros: jugada.numeros.join(' - '),
          loteria: loteria?.nombre || jugada.loteriaId,
          monto: jugada.monto,
          estado: ticket.estado,
        });
      });
    });

    return jugadas.sort((a, b) => {
      const fechaA = new Date(`${a.fecha} ${a.hora}`).getTime();
      const fechaB = new Date(`${b.fecha} ${b.hora}`).getTime();
      return fechaB - fechaA;
    });
  }, [ticketsJugador]);

  // Premios del jugador
  const premiosJugador = useMemo(() => {
    return ticketsJugador
      .filter((t) => t.estado === 'ganador')
      .map((t) => ({
        ticketId: t.id,
        ticketNumero: t.numero,
        fecha: t.fecha,
        hora: t.hora,
        montoPremio: t.posiblePremio || 0,
        estado: 'pagado' as 'pagado' | 'pendiente', // Simplificado
        fechaPago: t.fecha, // Simplificado
      }));
  }, [ticketsJugador]);

  // Movimientos del jugador
  const movimientosJugador = useMemo(() => {
    return movimientos.filter((m) => m.jugadorId === jugador.id).sort((a, b) => {
      const fechaA = new Date(`${a.fecha} ${a.hora}`).getTime();
      const fechaB = new Date(`${b.fecha} ${b.hora}`).getTime();
      return fechaB - fechaA;
    });
  }, [movimientos, jugador]);

  // Auditoría del jugador
  const auditoriaJugador = useMemo(() => {
    return auditLogs
      .filter((log) => log.entidadId === jugador.id && log.entidadTipo === 'jugador')
      .slice(0, 50);
  }, [auditLogs, jugador]);

  const cajeroAsociado = cajeros.find((c) => c.id === jugador.cajeroId);

  const handleEditar = () => {
    setFormJugador({
      nombre: jugador.nombre,
      telefono: jugador.telefono,
      usuario: jugador.usuario,
      cajeroId: jugador.cajeroId || '',
      estado: jugador.estado,
    });
    setMostrarModalEditar(true);
  };

  const handleGuardarEdicion = async () => {
    try {
      await actualizarJugador(jugador.id, {
        nombre: formJugador.nombre,
        telefono: formJugador.telefono,
        usuario: formJugador.usuario,
        cajeroId: formJugador.cajeroId || undefined,
        estado: formJugador.estado,
      });
      setMostrarModalEditar(false);
      alert('Jugador actualizado exitosamente');
    } catch (error) {
      console.error('Error al actualizar jugador:', error);
      alert('Error al actualizar el jugador');
    }
  };

  const handleAjustarSaldo = () => {
    setMontoAjuste('');
    setTipoAjuste('sumar');
    setRazonAjuste('');
    setMostrarModalAjuste(true);
  };

  const handleConfirmarAjuste = async () => {
    const monto = parseFloat(montoAjuste);
    if (isNaN(monto) || monto <= 0) {
      alert('Debe ingresar un monto válido');
      return;
    }

    if (!razonAjuste.trim()) {
      alert('Debe ingresar una razón para el ajuste');
      return;
    }

    try {
      await ajustarSaldoJugador(jugador.id, tipoAjuste === 'sumar' ? monto * 100 : -monto * 100, razonAjuste);
      setMostrarModalAjuste(false);
      setMontoAjuste('');
      setRazonAjuste('');
      alert(`Saldo ajustado exitosamente: ${tipoAjuste === 'sumar' ? '+' : '-'}$${monto.toFixed(2)}`);
    } catch (error: any) {
      console.error('Error al ajustar saldo:', error);
      alert(error.message || 'Error al ajustar el saldo');
    }
  };

  const handleBloquear = async () => {
    if (confirm(`¿Estás seguro de bloquear a ${jugador.nombre}?`)) {
      try {
        await bloquearJugador(jugador.id, 'Bloqueado desde perfil');
        alert('Jugador bloqueado exitosamente');
      } catch (error) {
        console.error('Error al bloquear jugador:', error);
        alert('Error al bloquear el jugador');
      }
    }
  };

  const handleDesbloquear = async () => {
    if (confirm(`¿Estás seguro de desbloquear a ${jugador.nombre}?`)) {
      try {
        await desbloquearJugador(jugador.id);
        alert('Jugador desbloqueado exitosamente');
      } catch (error) {
        console.error('Error al desbloquear jugador:', error);
        alert('Error al desbloquear el jugador');
      }
    }
  };

  const tabs = [
    { id: 'resumen', label: 'Resumen', icon: '📊' },
    { id: 'jugadas', label: 'Jugadas', icon: '🎲' },
    { id: 'tickets', label: 'Tickets', icon: '🎫' },
    { id: 'premios', label: 'Premios', icon: '🎁' },
    { id: 'pagos', label: 'Pagos', icon: '💰' },
    { id: 'auditoria', label: 'Auditoría', icon: '🔍' },
  ] as Array<{ id: TabActivo; label: string; icon: string }>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/admin/usuarios/jugadores')}
            className="text-primary-600 hover:text-primary-800 flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Volver a Jugadores
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{jugador.nombre}</h1>
            <p className="text-gray-600 mt-1">
              {jugador.usuario} • {cajeroAsociado ? `Cajero: ${cajeroAsociado.nombre}` : 'Sin cajero asignado'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {tienePermiso('usuarios.editar') && (
            <button onClick={handleEditar} className="btn-secondary">
              Editar
            </button>
          )}
          {tienePermiso('jugadores.ajustar_saldo') && (
            <button onClick={handleAjustarSaldo} className="btn-primary">
              Ajustar Saldo
            </button>
          )}
          {jugador.estado === 'activo' && tienePermiso('usuarios.bloquear') && (
            <button onClick={handleBloquear} className="btn-secondary text-red-600">
              Bloquear
            </button>
          )}
          {jugador.estado === 'bloqueado' && tienePermiso('usuarios.bloquear') && (
            <button onClick={handleDesbloquear} className="btn-secondary text-green-600">
              Desbloquear
            </button>
          )}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card bg-blue-50 border-blue-200">
          <div className="text-sm text-blue-600 font-medium">Saldo Actual</div>
          <div className="text-2xl font-bold text-blue-900 mt-1">
            ${(jugador.saldo / 100).toFixed(2)}
          </div>
          <div className="text-xs text-blue-600 mt-1">{jugador.saldo.toLocaleString()} pts</div>
        </div>
        <div className="card bg-green-50 border-green-200">
          <div className="text-sm text-green-600 font-medium">Total Jugado</div>
          <div className="text-2xl font-bold text-green-900 mt-1">
            ${(estadisticas.totalJugado / 100).toFixed(2)}
          </div>
          <div className="text-xs text-green-600 mt-1">{estadisticas.ticketsEmitidos} tickets</div>
        </div>
        <div className="card bg-purple-50 border-purple-200">
          <div className="text-sm text-purple-600 font-medium">Total Ganado</div>
          <div className="text-2xl font-bold text-purple-900 mt-1">
            ${(estadisticas.totalGanado / 100).toFixed(2)}
          </div>
          <div className="text-xs text-purple-600 mt-1">{estadisticas.ticketsGanadores} ganadores</div>
        </div>
        <div className="card bg-orange-50 border-orange-200">
          <div className="text-sm text-orange-600 font-medium">Balance Neto</div>
          <div className={`text-2xl font-bold mt-1 ${estadisticas.balanceNeto >= 0 ? 'text-green-900' : 'text-red-900'}`}>
            ${(estadisticas.balanceNeto / 100).toFixed(2)}
          </div>
          <div className="text-xs text-orange-600 mt-1">
            {estadisticas.balanceNeto >= 0 ? 'Positivo' : 'Negativo'}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setTabActivo(tab.id)}
                className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                  tabActivo === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-6">
          {/* Tab: Resumen */}
          {tabActivo === 'resumen' && (
            <div className="space-y-6">
              {/* Información Personal */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Información Personal</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-gray-600">Nombre</label>
                    <div className="text-base font-medium text-gray-900">{jugador.nombre}</div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Usuario</label>
                    <div className="text-base font-medium text-gray-900">{jugador.usuario}</div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Teléfono</label>
                    <div className="text-base font-medium text-gray-900">{jugador.telefono}</div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Cajero Asociado</label>
                    <div className="text-base font-medium text-gray-900">
                      {cajeroAsociado ? cajeroAsociado.nombre : 'Sin asignar'}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Estado</label>
                    <div>
                      <span
                        className={`inline-block px-2 py-1 text-xs rounded-full ${
                          jugador.estado === 'activo'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {jugador.estado === 'activo' ? 'Activo' : 'Bloqueado'}
                      </span>
                    </div>
                  </div>
                  {estadisticas.primeraJugada && (
                    <div>
                      <label className="text-sm text-gray-600">Primera Jugada</label>
                      <div className="text-base font-medium text-gray-900">
                        {new Date(estadisticas.primeraJugada).toLocaleDateString('es-DO')}
                      </div>
                    </div>
                  )}
                  {estadisticas.ultimaJugada && (
                    <div>
                      <label className="text-sm text-gray-600">Última Jugada</label>
                      <div className="text-base font-medium text-gray-900">
                        {new Date(estadisticas.ultimaJugada).toLocaleDateString('es-DO')}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Estadísticas Detalladas */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Estadísticas Detalladas</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600">Promedio por Ticket</div>
                    <div className="text-xl font-bold text-gray-900">
                      ${(estadisticas.promedioPorTicket / 100).toFixed(2)}
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600">Tipo de Apuesta Favorito</div>
                    <div className="text-xl font-bold text-gray-900 capitalize">
                      {estadisticas.tipoApuestaFavorito}
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600">Lotería Favorita</div>
                    <div className="text-xl font-bold text-gray-900">{estadisticas.loteriaFavorita}</div>
                  </div>
                </div>
              </div>

              {/* Timeline Reciente */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Actividad Reciente</h3>
                <div className="space-y-2">
                  {movimientosJugador.slice(0, 10).map((mov) => (
                    <div key={mov.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className="text-xs text-gray-500 w-20">{mov.hora}</div>
                      <div className="flex-1">
                        <div className="text-sm text-gray-900">
                          {mov.tipo === 'recarga' && '💰 Recarga'}
                          {mov.tipo === 'apuesta' && '🎫 Apuesta'}
                          {mov.tipo === 'premio' && '🎁 Premio'}
                          {mov.tipo === 'ajuste' && '✏️ Ajuste'}
                          {mov.tipo === 'retiro' && '💸 Retiro'}
                          : ${(Math.abs(mov.monto) / 100).toFixed(2)}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">{mov.descripcion}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab: Jugadas */}
          {tabActivo === 'jugadas' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Jugadas ({jugadasJugador.length})
                </h3>
              </div>
              {jugadasJugador.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  Este jugador no ha realizado jugadas aún
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha/Hora</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ticket</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Números</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Lotería</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Monto</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {jugadasJugador.slice(0, 100).map((jugada, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                            {new Date(jugada.fecha).toLocaleDateString('es-DO')} {jugada.hora}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-primary-600">
                            {jugada.ticketNumero}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 capitalize">
                            {jugada.tipoApuesta}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm font-mono text-gray-900">
                            {jugada.numeros}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">{jugada.loteria}</td>
                          <td className="px-4 py-3 whitespace-nowrap text-right text-sm text-gray-900">
                            ${(jugada.monto / 100).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-1 text-xs rounded-full ${
                                jugada.estado === 'pendiente'
                                  ? 'bg-yellow-100 text-yellow-800'
                                  : jugada.estado === 'ganador'
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {jugada.estado === 'pendiente' ? 'Pendiente' :
                               jugada.estado === 'ganador' ? 'Ganador' : 'Perdedor'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab: Tickets */}
          {tabActivo === 'tickets' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Tickets ({ticketsJugador.length})
                </h3>
              </div>
              {ticketsJugador.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  Este jugador no tiene tickets aún
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ticket #</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha/Hora</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Jugadas</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Monto</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Premio</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {ticketsJugador.map((ticket) => (
                        <tr key={ticket.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-primary-600">
                            {ticket.numero}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                            {new Date(ticket.fecha).toLocaleDateString('es-DO')} {ticket.hora}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                            {ticket.jugadas.length}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-right text-sm text-gray-900">
                            ${(ticket.montoTotal / 100).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-1 text-xs rounded-full ${
                                ticket.estado === 'pendiente'
                                  ? 'bg-yellow-100 text-yellow-800'
                                  : ticket.estado === 'ganador'
                                  ? 'bg-green-100 text-green-800'
                                  : ticket.estado === 'perdedor'
                                  ? 'bg-gray-100 text-gray-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {ticket.estado === 'pendiente' ? 'Pendiente' :
                               ticket.estado === 'ganador' ? 'Ganador' :
                               ticket.estado === 'perdedor' ? 'Perdedor' : 'Cancelado'}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-right text-sm text-gray-900">
                            {ticket.posiblePremio ? `$${(ticket.posiblePremio / 100).toFixed(2)}` : '-'}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm">
                            <button
                              onClick={() => navigate(`/admin/tickets/${ticket.id}`)}
                              className="text-primary-600 hover:text-primary-800 font-medium"
                            >
                              Ver
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab: Premios */}
          {tabActivo === 'premios' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                  <div className="text-sm text-green-600 font-medium">Total Ganado</div>
                  <div className="text-2xl font-bold text-green-900 mt-1">
                    ${(estadisticas.totalGanado / 100).toFixed(2)}
                  </div>
                </div>
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <div className="text-sm text-blue-600 font-medium">Premios Pagados</div>
                  <div className="text-2xl font-bold text-blue-900 mt-1">
                    ${(estadisticas.premiosPagados / 100).toFixed(2)}
                  </div>
                </div>
                <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                  <div className="text-sm text-orange-600 font-medium">Premios Pendientes</div>
                  <div className="text-2xl font-bold text-orange-900 mt-1">
                    ${(estadisticas.premiosPendientes / 100).toFixed(2)}
                  </div>
                </div>
              </div>
              {premiosJugador.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  Este jugador no ha ganado premios aún
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ticket #</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Monto</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha Pago</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {premiosJugador.map((premio) => (
                        <tr key={premio.ticketId} className="hover:bg-gray-50">
                          <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-primary-600">
                            {premio.ticketNumero}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                            {new Date(premio.fecha).toLocaleDateString('es-DO')} {premio.hora}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium text-green-600">
                            ${(premio.montoPremio / 100).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-1 text-xs rounded-full ${
                                premio.estado === 'pagado'
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}
                            >
                              {premio.estado === 'pagado' ? 'Pagado' : 'Pendiente'}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                            {premio.estado === 'pagado' ? new Date(premio.fechaPago).toLocaleDateString('es-DO') : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab: Pagos */}
          {tabActivo === 'pagos' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Movimientos Financieros ({movimientosJugador.length})
                </h3>
              </div>
              {movimientosJugador.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  No hay movimientos registrados
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha/Hora</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Monto</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Balance Anterior</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Balance Resultante</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descripción</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {movimientosJugador.map((mov) => (
                        <tr key={mov.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                            {new Date(mov.fecha).toLocaleDateString('es-DO')} {mov.hora}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-1 text-xs rounded-full capitalize ${
                                mov.tipo === 'recarga'
                                  ? 'bg-green-100 text-green-800'
                                  : mov.tipo === 'apuesta'
                                  ? 'bg-red-100 text-red-800'
                                  : mov.tipo === 'premio'
                                  ? 'bg-purple-100 text-purple-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {mov.tipo}
                            </span>
                          </td>
                          <td
                            className={`px-4 py-3 whitespace-nowrap text-right text-sm font-medium ${
                              mov.monto >= 0 ? 'text-green-600' : 'text-red-600'
                            }`}
                          >
                            {mov.monto >= 0 ? '+' : ''}${(mov.monto / 100).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-right text-sm text-gray-900">
                            ${((mov.balanceAnterior || 0) / 100).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium text-gray-900">
                            ${((mov.balanceResultante || 0) / 100).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">{mov.descripcion}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab: Auditoría */}
          {tabActivo === 'auditoria' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Auditoría Completa ({auditoriaJugador.length})
                </h3>
              </div>
              {auditoriaJugador.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  No hay eventos de auditoría para este jugador
                </div>
              ) : (
                <div className="space-y-2">
                  {auditoriaJugador.map((log) => (
                    <div key={log.id} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-gray-900">{log.accion}</span>
                            <span className="text-xs text-gray-500">•</span>
                            <span className="text-xs text-gray-500">{log.modulo}</span>
                          </div>
                          <div className="text-xs text-gray-600">
                            {log.fecha} {log.hora} • {log.usuarioId} ({log.usuarioTipo})
                          </div>
                          {log.cambiosNuevos && (
                            <div className="mt-2 text-xs text-gray-600">
                              <pre className="bg-white p-2 rounded border overflow-x-auto">
                                {JSON.stringify(log.cambiosNuevos, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal Editar Jugador */}
      {mostrarModalEditar && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">Editar Jugador</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nombre Completo *</label>
                <input
                  type="text"
                  value={formJugador.nombre}
                  onChange={(e) => setFormJugador({ ...formJugador, nombre: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Usuario *</label>
                <input
                  type="text"
                  value={formJugador.usuario}
                  onChange={(e) => setFormJugador({ ...formJugador, usuario: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Teléfono</label>
                <input
                  type="text"
                  value={formJugador.telefono}
                  onChange={(e) => setFormJugador({ ...formJugador, telefono: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Cajero Asociado</label>
                <select
                  value={formJugador.cajeroId}
                  onChange={(e) => setFormJugador({ ...formJugador, cajeroId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">Sin asignar</option>
                  {cajeros.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} ({c.usuario})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
                <select
                  value={formJugador.estado}
                  onChange={(e) => setFormJugador({ ...formJugador, estado: e.target.value as any })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="activo">Activo</option>
                  <option value="bloqueado">Bloqueado</option>
                </select>
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-2 justify-end">
              <button
                onClick={() => setMostrarModalEditar(false)}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button onClick={handleGuardarEdicion} className="btn-primary">
                Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ajustar Saldo */}
      {mostrarModalAjuste && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">Ajustar Saldo</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm text-gray-600">Saldo Actual</div>
                <div className="text-2xl font-bold text-gray-900 mt-1">
                  ${(jugador.saldo / 100).toFixed(2)}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Ajuste *</label>
                <select
                  value={tipoAjuste}
                  onChange={(e) => setTipoAjuste(e.target.value as any)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="sumar">Sumar</option>
                  <option value="restar">Restar</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Monto (USD) *</label>
                <input
                  type="number"
                  value={montoAjuste}
                  onChange={(e) => setMontoAjuste(e.target.value)}
                  step="0.01"
                  min="0"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Razón *</label>
                <textarea
                  value={razonAjuste}
                  onChange={(e) => setRazonAjuste(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="Describe la razón del ajuste..."
                />
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-2 justify-end">
              <button
                onClick={() => {
                  setMostrarModalAjuste(false);
                  setMontoAjuste('');
                  setRazonAjuste('');
                }}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button onClick={handleConfirmarAjuste} className="btn-primary">
                Confirmar Ajuste
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
