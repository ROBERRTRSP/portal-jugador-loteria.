import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminData } from '../../../context/AdminDataContext';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { Jugador, Ticket, Movimiento } from '../../../types';

type VistaActiva = 'lista' | 'detalle';

export default function AdminJugadoresMejorado() {
  const navigate = useNavigate();
  const {
    obtenerJugadores,
    obtenerCajeros,
    obtenerTickets,
    obtenerMovimientos,
    bloquearJugador,
    desbloquearJugador,
    ajustarSaldoJugador,
    agregarAuditLog,
    loterias: mockLoterias,
  } = useAdminData();
  const { tienePermiso } = useAdminAuth();

  const [vistaActiva, setVistaActiva] = useState<VistaActiva>('lista');
  const [jugadorSeleccionado, setJugadorSeleccionado] = useState<Jugador | null>(null);
  const [mostrarModalAjusteSaldo, setMostrarModalAjusteSaldo] = useState(false);
  const [mostrarModalBloquear, setMostrarModalBloquear] = useState(false);
  const [montoAjuste, setMontoAjuste] = useState('');
  const [tipoAjuste, setTipoAjuste] = useState<'sumar' | 'restar'>('sumar');
  const [razonAjuste, setRazonAjuste] = useState('');
  const [razonBloqueo, setRazonBloqueo] = useState('');

  const [filtros, setFiltros] = useState({
    estado: 'todos' as 'activo' | 'bloqueado' | 'todos',
    busqueda: '',
    saldoMinimo: '',
    saldoMaximo: '',
    fechaRegistroDesde: '',
    fechaRegistroHasta: '',
    cajeroId: '',
  });
  const [filtrosExpandidos, setFiltrosExpandidos] = useState(false);
  const [paginaActual, setPaginaActual] = useState(1);
  const filasPorPagina = 15;

  const jugadores = obtenerJugadores();
  const cajeros = obtenerCajeros();

  // Filtrar jugadores
  const jugadoresFiltrados = useMemo(() => {
    let resultado = [...jugadores];

    // Filtro por estado
    if (filtros.estado !== 'todos') {
      resultado = resultado.filter((j) => j.estado === filtros.estado);
    }

    // Filtro por búsqueda
    if (filtros.busqueda) {
      const busqueda = filtros.busqueda.toLowerCase();
      resultado = resultado.filter(
        (j) =>
          j.nombre.toLowerCase().includes(busqueda) ||
          j.usuario.toLowerCase().includes(busqueda) ||
          j.telefono.includes(busqueda)
      );
    }

    // Filtro por saldo
    if (filtros.saldoMinimo) {
      const minimo = parseFloat(filtros.saldoMinimo) * 100;
      resultado = resultado.filter((j) => j.saldo >= minimo);
    }
    if (filtros.saldoMaximo) {
      const maximo = parseFloat(filtros.saldoMaximo) * 100;
      resultado = resultado.filter((j) => j.saldo <= maximo);
    }

    // Filtro por cajero
    if (filtros.cajeroId) {
      resultado = resultado.filter((j) => j.cajeroId === filtros.cajeroId);
    }

    return resultado;
  }, [jugadores, filtros]);

  // Paginación
  const totalPaginas = Math.max(1, Math.ceil(jugadoresFiltrados.length / filasPorPagina));
  const paginaValida = Math.min(Math.max(1, paginaActual), totalPaginas);
  const jugadoresPagina = useMemo(() => {
    const inicio = (paginaValida - 1) * filasPorPagina;
    return jugadoresFiltrados.slice(inicio, inicio + filasPorPagina);
  }, [jugadoresFiltrados, paginaValida, filasPorPagina]);

  useEffect(() => {
    if (totalPaginas > 0 && paginaActual > totalPaginas) setPaginaActual(totalPaginas);
  }, [totalPaginas, paginaActual]);

  // Estadísticas de jugadores
  const estadisticasJugadores = useMemo(() => {
    return {
      total: jugadores.length,
      activos: jugadores.filter((j) => j.estado === 'activo').length,
      bloqueados: jugadores.filter((j) => j.estado === 'bloqueado').length,
      saldoTotal: jugadores.reduce((sum, j) => sum + j.saldo, 0),
      saldoPromedio: jugadores.length > 0 ? jugadores.reduce((sum, j) => sum + j.saldo, 0) / jugadores.length : 0,
    };
  }, [jugadores]);

  // Estadísticas del jugador seleccionado
  const estadisticasJugador = useMemo(() => {
    if (!jugadorSeleccionado) return null;

    const ticketsJugador = obtenerTickets({ jugadorId: jugadorSeleccionado.id });
    const movimientosJugador = obtenerMovimientos(jugadorSeleccionado.id);

    const ticketsGanadores = ticketsJugador.filter((t) => t.estado === 'ganador');
    const premiosTotales = ticketsGanadores.reduce((sum, t) => sum + (t.posiblePremio || 0), 0);

    const recargasTotales = movimientosJugador
      .filter((m) => m.tipo === 'recarga')
      .reduce((sum, m) => sum + m.monto, 0);

    const apuestasTotales = movimientosJugador
      .filter((m) => m.tipo === 'apuesta')
      .reduce((sum, m) => sum + Math.abs(m.monto), 0);

    const ticketPromedio =
      ticketsJugador.length > 0 ? ticketsJugador.reduce((sum, t) => sum + t.montoTotal, 0) / ticketsJugador.length : 0;

    const ticketMasAlto = ticketsJugador.length > 0
      ? Math.max(...ticketsJugador.map((t) => t.montoTotal))
      : 0;

    // Loterías favoritas
    const loteriasCount = new Map<string, number>();
    ticketsJugador.forEach((ticket) => {
      ticket.jugadas.forEach((jugada) => {
        const count = loteriasCount.get(jugada.loteriaId) || 0;
        loteriasCount.set(jugada.loteriaId, count + 1);
      });
    });
    const loteriasFavoritas = Array.from(loteriasCount.entries())
      .map(([id, count]) => ({
        loteria: mockLoterias.find((l) => l.id === id)?.nombre || 'N/A',
        tickets: count,
      }))
      .sort((a, b) => b.tickets - a.tickets)
      .slice(0, 3);

    return {
      totalTickets: ticketsJugador.length,
      ticketsGanadores: ticketsGanadores.length,
      ticketsPerdedores: ticketsJugador.filter((t) => t.estado === 'perdedor').length,
      ticketsPendientes: ticketsJugador.filter((t) => t.estado === 'pendiente').length,
      premiosTotales,
      recargasTotales,
      apuestasTotales,
      ticketPromedio,
      ticketMasAlto,
      loteriasFavoritas,
      balanceNeto: recargasTotales - apuestasTotales + premiosTotales,
    };
  }, [jugadorSeleccionado, obtenerTickets, obtenerMovimientos]);

  // Handlers
  const handleVerDetalle = (jugador: Jugador) => {
    setJugadorSeleccionado(jugador);
    setVistaActiva('detalle');
  };

  const handleAjustarSaldo = (jugador: Jugador) => {
    setJugadorSeleccionado(jugador);
    setMontoAjuste('');
    setRazonAjuste('');
    setTipoAjuste('sumar');
    setMostrarModalAjusteSaldo(true);
  };

  const handleConfirmarAjuste = async () => {
    if (!jugadorSeleccionado || !montoAjuste || !razonAjuste.trim()) {
      alert('Debe completar todos los campos');
      return;
    }

    const monto = parseFloat(montoAjuste) * 100;
    const montoFinal = tipoAjuste === 'sumar' ? monto : -monto;

    try {
      await ajustarSaldoJugador(jugadorSeleccionado.id, montoFinal, razonAjuste);
      setMostrarModalAjusteSaldo(false);
      setJugadorSeleccionado(null);
      setMontoAjuste('');
      setRazonAjuste('');
      alert('Saldo ajustado exitosamente');
    } catch (error) {
      console.error('Error al ajustar saldo:', error);
      alert('Error al ajustar el saldo');
    }
  };

  const handleBloquear = (jugador: Jugador) => {
    setJugadorSeleccionado(jugador);
    setRazonBloqueo('');
    setMostrarModalBloquear(true);
  };

  const handleConfirmarBloqueo = async () => {
    if (!jugadorSeleccionado || !razonBloqueo.trim()) {
      alert('Debe ingresar una razón');
      return;
    }

    try {
      await bloquearJugador(jugadorSeleccionado.id, razonBloqueo);
      setMostrarModalBloquear(false);
      setJugadorSeleccionado(null);
      setRazonBloqueo('');
      alert('Jugador bloqueado exitosamente');
    } catch (error) {
      console.error('Error al bloquear jugador:', error);
      alert('Error al bloquear el jugador');
    }
  };

  const handleDesbloquear = async (jugador: Jugador) => {
    if (confirm(`¿Desbloquear a ${jugador.nombre}?`)) {
      try {
        await desbloquearJugador(jugador.id);
        alert('Jugador desbloqueado exitosamente');
      } catch (error) {
        console.error('Error al desbloquear jugador:', error);
        alert('Error al desbloquear el jugador');
      }
    }
  };

  // Exportar jugadores
  const exportarJugadores = () => {
    const headers = ['Nombre', 'Usuario', 'Teléfono', 'Saldo (pts)', 'Saldo (USD)', 'Estado', 'Cajero'];
    const rows = jugadoresFiltrados.map((j) => {
      const cajero = j.cajeroId ? cajeros.find((c) => c.id === j.cajeroId) : null;
      return [
        j.nombre,
        j.usuario,
        j.telefono,
        j.saldo.toString(),
        (j.saldo / 100).toFixed(2),
        j.estado,
        cajero ? cajero.nombre : 'Sin asignar',
      ];
    });

    const csvContent = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `jugadores_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Vista de Lista — layout una sola pantalla
  if (vistaActiva === 'lista') {
    const limpiarFiltros = () => {
      setFiltros({
        estado: 'todos',
        busqueda: '',
        saldoMinimo: '',
        saldoMaximo: '',
        fechaRegistroDesde: '',
        fechaRegistroHasta: '',
        cajeroId: '',
      });
      setPaginaActual(1);
    };

    return (
      <div className="flex flex-col h-[calc(100vh-5rem)] min-h-0">
        {/* Cabecera compacta */}
        <div className="flex items-center justify-between gap-4 flex-shrink-0 pb-3 border-b border-gray-200">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-gray-900 truncate">Gestión de Jugadores</h1>
            <p className="text-sm text-gray-500 truncate">Administra todos los jugadores del sistema</p>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            {tienePermiso('usuarios.crear') && (
              <button onClick={() => navigate('/admin/usuarios/jugadores/nuevo')} className="btn-primary text-sm px-3 py-1.5">
                Crear Jugador
              </button>
            )}
            <button onClick={exportarJugadores} className="btn-secondary text-sm px-3 py-1.5">
              Exportar CSV
            </button>
          </div>
        </div>

        {/* KPIs en una fila */}
        <div className="grid grid-cols-4 gap-3 flex-shrink-0 py-3">
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
            <div className="text-xs text-blue-600 font-medium">Total Jugadores</div>
            <div className="text-lg font-bold text-blue-900">{estadisticasJugadores.total}</div>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-2">
            <div className="text-xs text-green-600 font-medium">Activos</div>
            <div className="text-lg font-bold text-green-900">{estadisticasJugadores.activos}</div>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            <div className="text-xs text-red-600 font-medium">Bloqueados</div>
            <div className="text-lg font-bold text-red-900">{estadisticasJugadores.bloqueados}</div>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-lg px-3 py-2">
            <div className="text-xs text-purple-600 font-medium">Saldo Total</div>
            <div className="text-lg font-bold text-purple-900">${(estadisticasJugadores.saldoTotal / 100).toFixed(2)}</div>
          </div>
        </div>

        {/* Filtros en una línea (+ opcional saldo) */}
        <div className="flex-shrink-0 pb-2">
          <div className="flex flex-wrap items-end gap-2">
            <div className="w-28">
              <label className="block text-xs font-medium text-gray-600 mb-0.5">Estado</label>
              <select
                value={filtros.estado}
                onChange={(e) => { setFiltros({ ...filtros, estado: e.target.value as any }); setPaginaActual(1); }}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500"
              >
                <option value="todos">Todos</option>
                <option value="activo">Activos</option>
                <option value="bloqueado">Bloqueados</option>
              </select>
            </div>
            <div className="w-40">
              <label className="block text-xs font-medium text-gray-600 mb-0.5">Cajero</label>
              <select
                value={filtros.cajeroId}
                onChange={(e) => { setFiltros({ ...filtros, cajeroId: e.target.value }); setPaginaActual(1); }}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Todos los cajeros</option>
                {cajeros.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-w-[160px]">
              <label className="block text-xs font-medium text-gray-600 mb-0.5">Buscar</label>
              <input
                type="text"
                value={filtros.busqueda}
                onChange={(e) => { setFiltros({ ...filtros, busqueda: e.target.value }); setPaginaActual(1); }}
                placeholder="Nombre, usuario o teléfono..."
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setFiltrosExpandidos(!filtrosExpandidos)}
              className="text-xs text-gray-600 hover:text-gray-900 px-2 py-1.5"
            >
              {filtrosExpandidos ? 'Menos filtros' : 'Saldo mín/máx'}
            </button>
            {filtrosExpandidos && (
              <>
                <div className="w-24">
                  <label className="block text-xs font-medium text-gray-600 mb-0.5">Saldo Mín (USD)</label>
                  <input
                    type="number"
                    value={filtros.saldoMinimo}
                    onChange={(e) => { setFiltros({ ...filtros, saldoMinimo: e.target.value }); setPaginaActual(1); }}
                    placeholder="0"
                    step="0.01"
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md"
                  />
                </div>
                <div className="w-24">
                  <label className="block text-xs font-medium text-gray-600 mb-0.5">Saldo Máx (USD)</label>
                  <input
                    type="number"
                    value={filtros.saldoMaximo}
                    onChange={(e) => { setFiltros({ ...filtros, saldoMaximo: e.target.value }); setPaginaActual(1); }}
                    placeholder="0"
                    step="0.01"
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md"
                  />
                </div>
              </>
            )}
            <button onClick={limpiarFiltros} className="btn-secondary text-xs px-2 py-1.5">
              Limpiar Filtros
            </button>
          </div>
        </div>

        {/* Tabla con scroll interno + paginación */}
        <div className="card flex-1 min-h-0 flex flex-col overflow-hidden p-0">
          {jugadores.length === 0 ? (
            <div className="p-6 text-center flex-shrink-0">
              <p className="text-gray-500 text-sm">No hay jugadores registrados.</p>
            </div>
          ) : jugadoresFiltrados.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-gray-500 text-sm">No hay jugadores que coincidan con los filtros.</p>
              <button onClick={limpiarFiltros} className="btn-secondary mt-2 text-sm">Limpiar Filtros</button>
            </div>
          ) : (
            <>
              <div className="overflow-auto flex-1 min-h-0">
                <table className="w-full border-collapse">
                  <thead className="bg-gray-50 sticky top-0 z-10">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Usuario</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Teléfono</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Cajero</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Saldo</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase w-24">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {jugadoresPagina.map((jugador) => {
                      const cajeroAsignado = jugador.cajeroId ? cajeros.find((c) => c.id === jugador.cajeroId) : null;
                      return (
                        <tr key={jugador.id} className="hover:bg-gray-50">
                          <td className="px-3 py-2 whitespace-nowrap text-sm font-medium text-gray-900">{jugador.nombre}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{jugador.usuario}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{jugador.telefono}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">
                            {cajeroAsignado ? (
                              <span title={cajeroAsignado.usuario}>{cajeroAsignado.nombre}</span>
                            ) : (
                              <span className="text-gray-400 italic">Sin asignar</span>
                            )}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <span className="text-sm font-semibold text-gray-900">${(jugador.saldo / 100).toFixed(2)}</span>
                            <span className="text-xs text-gray-500 ml-1">{jugador.saldo.toLocaleString()} pts</span>
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 text-xs rounded-full ${
                                jugador.estado === 'activo' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {jugador.estado === 'activo' ? 'Activo' : 'Bloqueado'}
                            </span>
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <div className="flex items-center gap-1 flex-wrap">
                              <button
                                onClick={() => navigate(`/admin/usuarios/jugadores/${jugador.id}`)}
                                className="text-primary-600 hover:text-primary-800 text-xs font-medium"
                              >
                                Ver Perfil
                              </button>
                              {tienePermiso('jugadores.ajustar_saldo') && (
                                <button
                                  onClick={() => handleAjustarSaldo(jugador)}
                                  className="text-blue-600 hover:text-blue-800 text-xs font-medium"
                                >
                                  Ajustar Saldo
                                </button>
                              )}
                              {jugador.estado === 'activo' && tienePermiso('usuarios.bloquear') && (
                                <button
                                  onClick={() => handleBloquear(jugador)}
                                  className="text-red-600 hover:text-red-800 text-xs font-medium"
                                >
                                  Bloquear
                                </button>
                              )}
                              {jugador.estado === 'bloqueado' && tienePermiso('usuarios.bloquear') && (
                                <button
                                  onClick={() => handleDesbloquear(jugador)}
                                  className="text-green-600 hover:text-green-800 text-xs font-medium"
                                >
                                  Desbloquear
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {/* Paginación */}
              <div className="flex items-center justify-between px-3 py-2 border-t border-gray-200 bg-gray-50 text-sm flex-shrink-0">
                <span className="text-gray-600">
                  Mostrando {(paginaValida - 1) * filasPorPagina + 1}–{Math.min(paginaValida * filasPorPagina, jugadoresFiltrados.length)} de {jugadoresFiltrados.length}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPaginaActual((p) => Math.max(1, p - 1))}
                    disabled={paginaValida <= 1}
                    className="px-2 py-1 rounded border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
                  >
                    Anterior
                  </button>
                  <span className="px-2 text-gray-700">
                    Pág. {paginaValida} de {totalPaginas}
                  </span>
                  <button
                    onClick={() => setPaginaActual((p) => Math.min(totalPaginas, p + 1))}
                    disabled={paginaValida >= totalPaginas}
                    className="px-2 py-1 rounded border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // Vista de Detalle
  if (vistaActiva === 'detalle' && jugadorSeleccionado && estadisticasJugador) {
    const ticketsJugador = obtenerTickets({ jugadorId: jugadorSeleccionado.id });
    const movimientosJugador = obtenerMovimientos(jugadorSeleccionado.id);

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <button
              onClick={() => {
                setVistaActiva('lista');
                setJugadorSeleccionado(null);
              }}
              className="text-primary-600 hover:text-primary-800 mb-2 flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Volver a Lista
            </button>
            <h1 className="text-3xl font-bold text-gray-900">{jugadorSeleccionado.nombre}</h1>
            <p className="text-gray-600 mt-1">Detalle completo del jugador</p>
          </div>
          <div className="flex gap-2">
            {tienePermiso('jugadores.ajustar_saldo') && (
              <button onClick={() => handleAjustarSaldo(jugadorSeleccionado)} className="btn-primary">
                Ajustar Saldo
              </button>
            )}
            {jugadorSeleccionado.estado === 'activo' && tienePermiso('usuarios.bloquear') && (
              <button onClick={() => handleBloquear(jugadorSeleccionado)} className="btn-secondary text-red-600">
                Bloquear
              </button>
            )}
            {jugadorSeleccionado.estado === 'bloqueado' && tienePermiso('usuarios.bloquear') && (
              <button onClick={() => handleDesbloquear(jugadorSeleccionado)} className="btn-secondary text-green-600">
                Desbloquear
              </button>
            )}
          </div>
        </div>

        {/* Información Personal */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Información Personal</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Nombre Completo</label>
              <p className="text-gray-900 font-medium">{jugadorSeleccionado.nombre}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Usuario</label>
              <p className="text-gray-900 font-medium">{jugadorSeleccionado.usuario}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Teléfono</label>
              <p className="text-gray-900 font-medium">{jugadorSeleccionado.telefono}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Estado</label>
              <p>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                    jugadorSeleccionado.estado === 'activo'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {jugadorSeleccionado.estado === 'activo' ? 'Activo' : 'Bloqueado'}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Información Financiera */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Información Financiera</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <div className="text-sm text-blue-600 font-medium">Saldo Actual</div>
              <div className="text-2xl font-bold text-blue-900 mt-1">
                ${(jugadorSeleccionado.saldo / 100).toFixed(2)}
              </div>
              <div className="text-xs text-blue-700 mt-1">{jugadorSeleccionado.saldo.toLocaleString()} pts</div>
            </div>
            <div className="bg-green-50 rounded-lg p-4 border border-green-200">
              <div className="text-sm text-green-600 font-medium">Total Recargado</div>
              <div className="text-2xl font-bold text-green-900 mt-1">
                ${(estadisticasJugador.recargasTotales / 100).toFixed(2)}
              </div>
            </div>
            <div className="bg-red-50 rounded-lg p-4 border border-red-200">
              <div className="text-sm text-red-600 font-medium">Total Gastado</div>
              <div className="text-2xl font-bold text-red-900 mt-1">
                ${(estadisticasJugador.apuestasTotales / 100).toFixed(2)}
              </div>
            </div>
            <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
              <div className="text-sm text-purple-600 font-medium">Premios Ganados</div>
              <div className="text-2xl font-bold text-purple-900 mt-1">
                ${(estadisticasJugador.premiosTotales / 100).toFixed(2)}
              </div>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Balance Neto:</span>
              <span
                className={`text-lg font-bold ${
                  estadisticasJugador.balanceNeto >= 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                ${(estadisticasJugador.balanceNeto / 100).toFixed(2)} USD
              </span>
            </div>
          </div>
        </div>

        {/* Estadísticas */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Estadísticas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-sm text-gray-600 font-medium">Total Tickets</div>
              <div className="text-2xl font-bold text-gray-900 mt-1">{estadisticasJugador.totalTickets}</div>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <div className="text-sm text-green-600 font-medium">Tickets Ganadores</div>
              <div className="text-2xl font-bold text-green-900 mt-1">
                {estadisticasJugador.ticketsGanadores}
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-sm text-gray-600 font-medium">Ticket Promedio</div>
              <div className="text-2xl font-bold text-gray-900 mt-1">
                ${(estadisticasJugador.ticketPromedio / 100).toFixed(2)}
              </div>
            </div>
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="text-sm text-blue-600 font-medium">Ticket Más Alto</div>
              <div className="text-2xl font-bold text-blue-900 mt-1">
                ${(estadisticasJugador.ticketMasAlto / 100).toFixed(2)}
              </div>
            </div>
          </div>

          {estadisticasJugador.loteriasFavoritas.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Loterías Favoritas</h3>
              <div className="flex flex-wrap gap-2">
                {estadisticasJugador.loteriasFavoritas.map((item, index) => (
                  <span
                    key={index}
                    className="inline-block px-3 py-1 bg-primary-100 text-primary-800 rounded-full text-sm"
                  >
                    {item.loteria} ({item.tickets} tickets)
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Historial de Tickets */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Historial de Tickets</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Número</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Lotería</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Números</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Monto</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {ticketsJugador.slice(0, 10).map((ticket) => {
                  const primeraJugada = ticket.jugadas[0];
                  const loteria = mockLoterias.find((l) => l.id === primeraJugada.loteriaId);
                  const estados: Record<string, { bg: string; text: string }> = {
                    pendiente: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
                    ganador: { bg: 'bg-green-100', text: 'text-green-800' },
                    perdedor: { bg: 'bg-red-100', text: 'text-red-800' },
                    cancelado: { bg: 'bg-gray-100', text: 'text-gray-800' },
                  };
                  const estado = estados[ticket.estado] || estados.pendiente;

                  return (
                    <tr key={ticket.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-semibold text-primary-600">{ticket.numero}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        {new Date(ticket.fecha).toLocaleDateString('es-DO')}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        {loteria?.nombre || 'N/A'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                        {primeraJugada.numeros.join(' - ')}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-gray-900">
                        ${(ticket.montoTotal / 100).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-block px-2 py-1 text-xs rounded-full ${estado.bg} ${estado.text}`}>
                          {ticket.estado}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {ticketsJugador.length > 10 && (
            <div className="mt-4 text-center">
              <button
                onClick={() => navigate(`/admin/tickets?jugadorId=${jugadorSeleccionado.id}`)}
                className="text-primary-600 hover:text-primary-800 font-medium"
              >
                Ver todos los tickets ({ticketsJugador.length})
              </button>
            </div>
          )}
        </div>

        {/* Historial de Movimientos */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Últimos Movimientos</h2>
          <div className="space-y-2">
            {movimientosJugador.slice(0, 10).map((movimiento) => {
              const tipos: Record<string, { color: string; icon: string }> = {
                recarga: { color: 'text-green-600', icon: '+' },
                apuesta: { color: 'text-red-600', icon: '-' },
                premio: { color: 'text-purple-600', icon: '+' },
                ajuste: { color: 'text-blue-600', icon: movimiento.monto >= 0 ? '+' : '-' },
              };
              const tipo = tipos[movimiento.tipo] || { color: 'text-gray-600', icon: '' };

              return (
                <div key={movimiento.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold ${tipo.color}`}>
                        {tipo.icon} ${(Math.abs(movimiento.monto) / 100).toFixed(2)}
                      </span>
                      <span className="text-sm text-gray-600 capitalize">{movimiento.tipo}</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">{movimiento.descripcion}</div>
                    <div className="text-xs text-gray-400 mt-1">
                      {movimiento.fecha} {movimiento.hora}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-600">Saldo después:</div>
                    <div className="font-semibold text-gray-900">
                      ${(movimiento.balanceResultante / 100).toFixed(2)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {movimientosJugador.length > 10 && (
            <div className="mt-4 text-center">
              <p className="text-sm text-gray-600">
                Mostrando 10 de {movimientosJugador.length} movimientos
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Modal de Ajuste de Saldo */}
      {mostrarModalAjusteSaldo && jugadorSeleccionado && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Ajustar Saldo</h2>
            <p className="text-gray-600 mb-4">
              Jugador: <strong>{jugadorSeleccionado.nombre}</strong>
            </p>
            <p className="text-sm text-gray-600 mb-4">
              Saldo actual: <strong>${(jugadorSeleccionado.saldo / 100).toFixed(2)}</strong>
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Ajuste</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={tipoAjuste === 'sumar'}
                      onChange={() => setTipoAjuste('sumar')}
                      className="text-primary-600"
                    />
                    <span className="text-sm text-gray-700">Sumar</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={tipoAjuste === 'restar'}
                      onChange={() => setTipoAjuste('restar')}
                      className="text-primary-600"
                    />
                    <span className="text-sm text-gray-700">Restar</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Monto (USD)</label>
                <input
                  type="number"
                  value={montoAjuste}
                  onChange={(e) => setMontoAjuste(e.target.value)}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Razón del Ajuste (obligatorio)
                </label>
                <textarea
                  value={razonAjuste}
                  onChange={(e) => setRazonAjuste(e.target.value)}
                  placeholder="Ingrese la razón del ajuste..."
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => {
                  setMostrarModalAjusteSaldo(false);
                  setJugadorSeleccionado(null);
                  setMontoAjuste('');
                  setRazonAjuste('');
                }}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmarAjuste}
                className="btn-primary"
                disabled={!montoAjuste || !razonAjuste.trim()}
              >
                Confirmar Ajuste
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Bloqueo */}
      {mostrarModalBloquear && jugadorSeleccionado && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Bloquear Jugador</h2>
            <p className="text-gray-600 mb-4">
              ¿Está seguro de bloquear a <strong>{jugadorSeleccionado.nombre}</strong>?
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Razón del bloqueo (obligatorio)
              </label>
              <textarea
                value={razonBloqueo}
                onChange={(e) => setRazonBloqueo(e.target.value)}
                placeholder="Ingrese la razón del bloqueo..."
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setMostrarModalBloquear(false);
                  setJugadorSeleccionado(null);
                  setRazonBloqueo('');
                }}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmarBloqueo}
                className="btn-primary"
                disabled={!razonBloqueo.trim()}
              >
                Confirmar Bloqueo
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
