import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAdminData } from '../../../context/AdminDataContext';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { Ticket, Sorteo } from '../../../types';
import { useInventarioNumeros } from '../../../hooks/useInventarioNumeros';

type VistaActiva = 'inventario' | 'tickets' | 'validacion';

/** Hora 24h "HH:mm" → "12:55 pm" / "8:55 pm" */
function hora24to12(h24: string): string {
  const [h = 0, m = 0] = h24.split(':').map(Number);
  const h12 = h % 12 || 12;
  const ampm = h < 12 ? 'am' : 'pm';
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

function sorteoLabel(sorteo: Sorteo | undefined): string {
  if (!sorteo) return '—';
  const main = hora24to12(sorteo.hora);
  if (sorteo.horaDomingo) return `${main} (dom. ${hora24to12(sorteo.horaDomingo)})`;
  return main;
}

export default function AdminTicketsMejorado() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    obtenerTickets,
    cancelarTicket,
    validarTicketGanador,
    marcarTicketPerdedor,
    actualizarTicket,
    jugadores,
    ajustarSaldoJugador,
    loterias: mockLoterias,
    sorteos: mockSorteos,
  } = useAdminData();
  const { tienePermiso } = useAdminAuth();
  const [vistaActiva, setVistaActiva] = useState<VistaActiva>('tickets');
  const [ticketSeleccionado, setTicketSeleccionado] = useState<Ticket | null>(null);
  const [mostrarModalDetalle, setMostrarModalDetalle] = useState(false);
  const [mostrarModalCancelar, setMostrarModalCancelar] = useState(false);
  const [mostrarModalValidar, setMostrarModalValidar] = useState(false);
  const [razonCancelacion, setRazonCancelacion] = useState('');
  const [premioValidacion, setPremioValidacion] = useState('');

  const estadoFiltro = searchParams.get('estado') || 'todos';
  const tipoApuestaUrl = searchParams.get('tipoApuesta');
  const fechaHoyUrl = searchParams.get('fecha') === 'hoy';
  const hoy = new Date().toISOString().split('T')[0];
  const hace7 = new Date();
  hace7.setDate(hace7.getDate() - 7);
  const hace7Str = hace7.toISOString().split('T')[0];

  const [filtrosTickets, setFiltrosTickets] = useState({
    estado: estadoFiltro,
    busqueda: '',
    jugadorId: '',
    loteriaId: '',
    tipoApuesta: (tipoApuestaUrl === 'quiniela' || tipoApuestaUrl === 'pale' || tipoApuestaUrl === 'tripleta' || tipoApuestaUrl === 'superpale' ? tipoApuestaUrl : '') as '' | 'quiniela' | 'pale' | 'tripleta' | 'superpale',
    fechaDesde: fechaHoyUrl ? hoy : hace7Str,
    fechaHasta: fechaHoyUrl ? hoy : hoy,
    montoMinimo: '',
    montoMaximo: '',
    sorteoId: '',
  });

  const PAGE_SIZE = 25;
  const [paginaActual, setPaginaActual] = useState(1);

  const tickets = obtenerTickets();
  useInventarioNumeros(tickets, jugadores);

  // Filtrar tickets
  const ticketsFiltrados = useMemo(() => {
    let resultado = [...tickets];

    // Filtro por estado
    if (filtrosTickets.estado !== 'todos') {
      resultado = resultado.filter((t) => t.estado === filtrosTickets.estado);
    }

    // Filtro por búsqueda (número de ticket o jugador)
    if (filtrosTickets.busqueda) {
      const busqueda = filtrosTickets.busqueda.toLowerCase();
      resultado = resultado.filter((t) => {
        const jugador = jugadores.find((j) => j.id === t.jugadorId);
        return (
          t.numero.toLowerCase().includes(busqueda) ||
          jugador?.nombre.toLowerCase().includes(busqueda) ||
          jugador?.usuario.toLowerCase().includes(busqueda) ||
          jugador?.telefono.includes(busqueda)
        );
      });
    }

    // Filtro por jugador
    if (filtrosTickets.jugadorId) {
      resultado = resultado.filter((t) => t.jugadorId === filtrosTickets.jugadorId);
    }

    // Filtro por lotería
    if (filtrosTickets.loteriaId) {
      resultado = resultado.filter((t) =>
        t.jugadas.some((j) => j.loteriaId === filtrosTickets.loteriaId)
      );
    }

    // Filtro por tipo de apuesta
    if (filtrosTickets.tipoApuesta) {
      resultado = resultado.filter((t) =>
        t.jugadas.some((j) => j.tipoApuesta === filtrosTickets.tipoApuesta)
      );
    }

    // Filtro por sorteo
    if (filtrosTickets.sorteoId) {
      resultado = resultado.filter((t) =>
        t.jugadas.some((j) => j.sorteoId === filtrosTickets.sorteoId)
      );
    }

    // Filtro por fecha
    if (filtrosTickets.fechaDesde) {
      resultado = resultado.filter((t) => t.fecha >= filtrosTickets.fechaDesde);
    }
    if (filtrosTickets.fechaHasta) {
      resultado = resultado.filter((t) => t.fecha <= filtrosTickets.fechaHasta);
    }

    // Filtro por monto
    if (filtrosTickets.montoMinimo) {
      const minimo = parseFloat(filtrosTickets.montoMinimo) * 100;
      resultado = resultado.filter((t) => t.montoTotal >= minimo);
    }
    if (filtrosTickets.montoMaximo) {
      const maximo = parseFloat(filtrosTickets.montoMaximo) * 100;
      resultado = resultado.filter((t) => t.montoTotal <= maximo);
    }

    // Ordenar por fecha más reciente primero
    resultado.sort((a, b) => {
      const fechaA = new Date(`${a.fecha} ${a.hora}`).getTime();
      const fechaB = new Date(`${b.fecha} ${b.hora}`).getTime();
      return fechaB - fechaA;
    });

    return resultado;
  }, [tickets, filtrosTickets, jugadores]);

  // Tickets pendientes de validación
  const ticketsPendientes = useMemo(() => {
    return tickets.filter((t) => {
      // Tickets de sorteos ya realizados que aún están pendientes
      const sorteo = mockSorteos.find((s) => t.jugadas.some((j) => j.sorteoId === s.id));
      if (!sorteo) return false;
      
      const hoy = new Date().toISOString().split('T')[0];
      const [hora, minuto] = sorteo.hora.split(':').map(Number);
      const fechaSorteo = new Date(`${sorteo.fecha}T${hora.toString().padStart(2, '0')}:${minuto.toString().padStart(2, '0')}:00`);
      const ahora = new Date();
      
      return t.estado === 'pendiente' && fechaSorteo < ahora;
    });
  }, [tickets]);

  // Estadísticas de tickets
  const estadisticasTickets = useMemo(() => {
    return {
      total: ticketsFiltrados.length,
      pendientes: ticketsFiltrados.filter((t) => t.estado === 'pendiente').length,
      ganadores: ticketsFiltrados.filter((t) => t.estado === 'ganador').length,
      perdedores: ticketsFiltrados.filter((t) => t.estado === 'perdedor').length,
      cancelados: ticketsFiltrados.filter((t) => t.estado === 'cancelado').length,
      montoTotal: ticketsFiltrados.reduce((sum, t) => sum + t.montoTotal, 0),
    };
  }, [ticketsFiltrados]);

  // Paginación: resetear a página 1 cuando cambian los filtros
  const totalPaginas = Math.max(1, Math.ceil(ticketsFiltrados.length / PAGE_SIZE));
  const ticketsPagina = useMemo(() => {
    const from = (paginaActual - 1) * PAGE_SIZE;
    return ticketsFiltrados.slice(from, from + PAGE_SIZE);
  }, [ticketsFiltrados, paginaActual]);

  const nombreJugador = (jugadorId: string) => {
    const j = jugadores.find((x) => x.id === jugadorId);
    return j?.nombre ?? 'Sin asignar';
  };

  useEffect(() => {
    setPaginaActual(1);
  }, [filtrosTickets.estado, filtrosTickets.busqueda, filtrosTickets.jugadorId, filtrosTickets.loteriaId, filtrosTickets.tipoApuesta, filtrosTickets.fechaDesde, filtrosTickets.fechaHasta, filtrosTickets.montoMinimo, filtrosTickets.montoMaximo]);

  // Handlers
  const handleVerDetalle = (ticket: Ticket) => {
    setTicketSeleccionado(ticket);
    setMostrarModalDetalle(true);
  };

  const handleCancelar = (ticket: Ticket) => {
    setTicketSeleccionado(ticket);
    setMostrarModalCancelar(true);
  };

  const handleConfirmarCancelacion = async () => {
    if (!ticketSeleccionado || !razonCancelacion.trim()) {
      alert('Debe ingresar una razón para cancelar');
      return;
    }

    try {
      await cancelarTicket(ticketSeleccionado.id, razonCancelacion);
      
      // Reembolsar saldo al jugador
      const jugador = jugadores.find((j) => j.id === ticketSeleccionado.jugadorId);
      if (jugador) {
        await ajustarSaldoJugador(
          jugador.id,
          ticketSeleccionado.montoTotal,
          `Reembolso por cancelación de ticket ${ticketSeleccionado.numero}`
        );
      }

      setMostrarModalCancelar(false);
      setTicketSeleccionado(null);
      setRazonCancelacion('');
      alert('Ticket cancelado y saldo reembolsado exitosamente');
    } catch (error) {
      console.error('Error al cancelar ticket:', error);
      alert('Error al cancelar el ticket');
    }
  };

  const handleValidar = (ticket: Ticket) => {
    setTicketSeleccionado(ticket);
    setPremioValidacion('');
    setMostrarModalValidar(true);
  };

  const handleConfirmarValidacion = async () => {
    if (!ticketSeleccionado) return;

    const premio = parseFloat(premioValidacion) || 0;
    const premioEnPuntos = premio * 100;

    try {
      // Marcar como ganador
      await validarTicketGanador(ticketSeleccionado.id);
      
      // Actualizar ticket con premio (para que se muestre en detalle)
      if (premioEnPuntos > 0) {
        await actualizarTicket(ticketSeleccionado.id, { posiblePremio: premioEnPuntos });
        const jugador = jugadores.find((j) => j.id === ticketSeleccionado.jugadorId);
        if (jugador) {
          await ajustarSaldoJugador(
            jugador.id,
            premioEnPuntos,
            `Premio por ticket ganador ${ticketSeleccionado.numero}`
          );
        }
      }

      setMostrarModalValidar(false);
      setTicketSeleccionado(null);
      setPremioValidacion('');
      alert('Ticket validado como ganador exitosamente');
    } catch (error) {
      console.error('Error al validar ticket:', error);
      alert('Error al validar el ticket');
    }
  };

  // Exportar tickets
  const exportarTickets = () => {
    const headers = [
      'Número',
      'Fecha',
      'Hora',
      'Jugador',
      'Lotería',
      'Sorteo',
      'Tipo Apuesta',
      'Números',
      'Monto',
      'Estado',
    ];

    const rows = ticketsFiltrados.map((ticket) => {
      const jugador = jugadores.find((j) => j.id === ticket.jugadorId);
      const primeraJugada = ticket.jugadas[0];
      const loteria = mockLoterias.find((l) => l.id === primeraJugada.loteriaId);
      const sorteo = mockSorteos.find((s) => s.id === primeraJugada.sorteoId);

      return [
        ticket.numero,
        ticket.fecha,
        ticket.hora,
        nombreJugador(ticket.jugadorId),
        loteria?.nombre || 'N/A',
        sorteo?.nombre || 'N/A',
        primeraJugada.tipoApuesta,
        primeraJugada.numeros.join(' - '),
        `${(ticket.montoTotal / 100).toFixed(2)} USD`,
        ticket.estado,
      ];
    });

    const csvContent = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `tickets_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestión de Tickets</h1>
          <p className="text-gray-600 mt-1">Ver, gestionar y validar tickets del sistema</p>
        </div>
        <div className="flex gap-2">
          {tienePermiso('ventas.crear') && (
            <button
              onClick={() => navigate('/admin/ventas/nueva')}
              className="btn-primary flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Nueva Venta
            </button>
          )}
          <button onClick={exportarTickets} className="btn-secondary flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Alertas */}
      {ticketsPendientes.length > 0 && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-yellow-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p className="text-sm font-medium text-yellow-800">
                  {ticketsPendientes.length} ticket(s) pendiente(s) de validación
                </p>
                <button
                  onClick={() => {
                    setVistaActiva('validacion');
                    setFiltrosTickets({ ...filtrosTickets, estado: 'pendiente' });
                  }}
                  className="text-xs text-yellow-700 underline mt-1"
                >
                  Validar ahora
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pestañas */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setVistaActiva('tickets')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              vistaActiva === 'tickets'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Tickets ({tickets.length})
          </button>
          <button
            onClick={() => setVistaActiva('validacion')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              vistaActiva === 'validacion'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Validación de Premios ({ticketsPendientes.length})
          </button>
          <button
            onClick={() => setVistaActiva('inventario')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              vistaActiva === 'inventario'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Inventario de Números
          </button>
        </nav>
      </div>

      {/* Estadísticas */}
      {vistaActiva === 'tickets' && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="card bg-blue-50 border-blue-200">
            <div className="text-sm text-blue-600 font-medium">Total</div>
            <div className="text-2xl font-bold text-blue-900 mt-1">{estadisticasTickets.total}</div>
          </div>
          <div className="card bg-yellow-50 border-yellow-200">
            <div className="text-sm text-yellow-600 font-medium">Pendientes</div>
            <div className="text-2xl font-bold text-yellow-900 mt-1">{estadisticasTickets.pendientes}</div>
          </div>
          <div className="card bg-green-50 border-green-200">
            <div className="text-sm text-green-600 font-medium">Ganadores</div>
            <div className="text-2xl font-bold text-green-900 mt-1">{estadisticasTickets.ganadores}</div>
          </div>
          <div className="card bg-red-50 border-red-200">
            <div className="text-sm text-red-600 font-medium">Perdedores</div>
            <div className="text-2xl font-bold text-red-900 mt-1">{estadisticasTickets.perdedores}</div>
          </div>
          <div className="card bg-purple-50 border-purple-200">
            <div className="text-sm text-purple-600 font-medium">Monto Total</div>
            <div className="text-2xl font-bold text-purple-900 mt-1">
              ${(estadisticasTickets.montoTotal / 100).toFixed(2)}
            </div>
          </div>
        </div>
      )}

      {/* Filtros Avanzados */}
      {vistaActiva === 'tickets' && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Filtros de Búsqueda</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Buscar</label>
              <input
                type="text"
                value={filtrosTickets.busqueda}
                onChange={(e) => setFiltrosTickets({ ...filtrosTickets, busqueda: e.target.value })}
                placeholder="Número, jugador, teléfono..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
              <select
                value={filtrosTickets.estado}
                onChange={(e) => setFiltrosTickets({ ...filtrosTickets, estado: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="todos">Todos</option>
                <option value="pendiente">Pendiente</option>
                <option value="ganador">Ganador</option>
                <option value="perdedor">Perdedor</option>
                <option value="cancelado">Cancelado</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Jugador</label>
              <select
                value={filtrosTickets.jugadorId}
                onChange={(e) => setFiltrosTickets({ ...filtrosTickets, jugadorId: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Todos</option>
                {jugadores.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Lotería</label>
              <select
                value={filtrosTickets.loteriaId}
                onChange={(e) => setFiltrosTickets({ ...filtrosTickets, loteriaId: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Todas</option>
                {mockLoterias.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Apuesta</label>
              <select
                value={filtrosTickets.tipoApuesta}
                onChange={(e) => setFiltrosTickets({ ...filtrosTickets, tipoApuesta: e.target.value as any })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Todos</option>
                <option value="quiniela">Quiniela</option>
                <option value="pale">Palé</option>
                <option value="tripleta">Tripleta</option>
                <option value="superpale">Super Palé</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Fecha Desde</label>
              <input
                type="date"
                value={filtrosTickets.fechaDesde}
                onChange={(e) => setFiltrosTickets({ ...filtrosTickets, fechaDesde: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Fecha Hasta</label>
              <input
                type="date"
                value={filtrosTickets.fechaHasta}
                onChange={(e) => setFiltrosTickets({ ...filtrosTickets, fechaHasta: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Monto Mínimo (USD)</label>
              <input
                type="number"
                value={filtrosTickets.montoMinimo}
                onChange={(e) => setFiltrosTickets({ ...filtrosTickets, montoMinimo: e.target.value })}
                placeholder="0.00"
                step="0.01"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Monto Máximo (USD)</label>
              <input
                type="number"
                value={filtrosTickets.montoMaximo}
                onChange={(e) => setFiltrosTickets({ ...filtrosTickets, montoMaximo: e.target.value })}
                placeholder="0.00"
                step="0.01"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              onClick={() => {
                setFiltrosTickets({
                  estado: 'todos',
                  busqueda: '',
                  jugadorId: '',
                  loteriaId: '',
                  tipoApuesta: '',
                  fechaDesde: '',
                  fechaHasta: '',
                  montoMinimo: '',
                  montoMaximo: '',
                  sorteoId: '',
                });
              }}
              className="btn-secondary"
            >
              Limpiar Filtros
            </button>
          </div>
        </div>
      )}

      {/* Lista de Tickets — tabla compacta en todas las pantallas, aprovechando espacio */}
      {vistaActiva === 'tickets' && (
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden flex flex-col min-h-0">
          {ticketsFiltrados.length === 0 ? (
            <div className="px-4 py-6 text-center text-gray-500 text-sm">
              No hay tickets que coincidan con los filtros
            </div>
          ) : (
            <>
              <div className="min-w-0 overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-800 text-slate-100">
                    <tr>
                      <th className="px-2 py-1.5 text-left font-semibold uppercase tracking-wider whitespace-nowrap">Número</th>
                      <th className="px-2 py-1.5 text-left font-semibold uppercase tracking-wider whitespace-nowrap">Fecha/Hora</th>
                      <th className="px-2 py-1.5 text-left font-semibold uppercase tracking-wider whitespace-nowrap">Jugador</th>
                      <th className="px-2 py-1.5 text-left font-semibold uppercase tracking-wider whitespace-nowrap">Lotería</th>
                      <th className="px-2 py-1.5 text-left font-semibold uppercase tracking-wider whitespace-nowrap">Sorteo</th>
                      <th className="px-2 py-1.5 text-left font-semibold uppercase tracking-wider whitespace-nowrap">Tipo</th>
                      <th className="px-2 py-1.5 text-left font-semibold uppercase tracking-wider whitespace-nowrap">Números</th>
                      <th className="px-2 py-1.5 text-right font-semibold uppercase tracking-wider whitespace-nowrap">Monto</th>
                      <th className="px-2 py-1.5 text-left font-semibold uppercase tracking-wider whitespace-nowrap">Estado</th>
                      <th className="px-2 py-1.5 text-right font-semibold uppercase tracking-wider whitespace-nowrap">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {ticketsPagina.map((ticket) => {
                      const primeraJugada = ticket.jugadas[0];
                      const loteria = mockLoterias.find((l) => l.id === primeraJugada.loteriaId);
                      const sorteo = mockSorteos.find((s) => s.id === primeraJugada.sorteoId);
                      const estados: Record<string, { bg: string; text: string; label: string }> = {
                        pendiente: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Pendiente' },
                        ganador: { bg: 'bg-green-100', text: 'text-green-800', label: 'Ganador' },
                        perdedor: { bg: 'bg-red-100', text: 'text-red-800', label: 'Perdedor' },
                        cancelado: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Cancelado' },
                        expirado: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Expirado' },
                      };
                      const estado = estados[ticket.estado] || estados.pendiente;
                      const fechaHora = `${new Date(ticket.fecha).toLocaleDateString('es-DO', { day: '2-digit', month: 'numeric', year: 'numeric' })} ${ticket.hora}`;
                      return (
                        <tr key={ticket.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-2 py-1.5 font-semibold text-primary-600 whitespace-nowrap">{ticket.numero}</td>
                          <td className="px-2 py-1.5 text-gray-900 whitespace-nowrap">{fechaHora}</td>
                          <td className="px-2 py-1.5 text-gray-900 truncate max-w-[100px]" title={nombreJugador(ticket.jugadorId)}>{nombreJugador(ticket.jugadorId)}</td>
                          <td className="px-2 py-1.5 text-gray-900 whitespace-nowrap">{loteria?.nombre || '—'}</td>
                          <td className="px-2 py-1.5 text-gray-900 whitespace-nowrap" title={sorteo?.nombre}>{sorteoLabel(sorteo)}</td>
                          <td className="px-2 py-1.5 text-gray-900 capitalize whitespace-nowrap">{primeraJugada.tipoApuesta}</td>
                          <td className="px-2 py-1.5 font-medium text-gray-900 whitespace-nowrap">{primeraJugada.numeros.join(' - ')}</td>
                          <td className="px-2 py-1.5 text-right font-semibold tabular-nums text-gray-900">${(ticket.montoTotal / 100).toFixed(2)}</td>
                          <td className="px-2 py-1.5">
                            <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium ${estado.bg} ${estado.text}`}>{estado.label}</span>
                          </td>
                          <td className="px-2 py-1.5 text-right whitespace-nowrap">
                            <button type="button" onClick={() => handleVerDetalle(ticket)} className="text-primary-600 hover:text-primary-800 font-medium mr-1">Ver</button>
                            {ticket.estado === 'pendiente' && tienePermiso('tickets.validar') && (
                              <button type="button" onClick={() => handleValidar(ticket)} className="text-green-600 hover:text-green-800 font-medium mr-1">Validar</button>
                            )}
                            {ticket.estado !== 'cancelado' && tienePermiso('tickets.cancelar') && (
                              <button type="button" onClick={() => handleCancelar(ticket)} className="text-red-600 hover:text-red-800 font-medium">Cancelar</button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Paginación compacta */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-t border-gray-200 bg-slate-50 text-xs">
                <p className="text-slate-600">
                  Mostrando <span className="font-semibold text-slate-900">{(paginaActual - 1) * PAGE_SIZE + 1}–{Math.min(paginaActual * PAGE_SIZE, ticketsFiltrados.length)}</span> de <span className="font-semibold text-slate-900">{ticketsFiltrados.length}</span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPaginaActual((p) => Math.max(1, p - 1))}
                    disabled={paginaActual <= 1}
                    className="px-2 py-1.5 rounded border border-slate-300 bg-white text-slate-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
                  >
                    Anterior
                  </button>
                  <span className="text-slate-600 min-w-[90px] text-center">
                    Página {paginaActual} de {totalPaginas}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPaginaActual((p) => Math.min(totalPaginas, p + 1))}
                    disabled={paginaActual >= totalPaginas}
                    className="px-2 py-1.5 rounded border border-slate-300 bg-white text-slate-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Vista de Validación de Premios */}
      {vistaActiva === 'validacion' && (
        <div className="space-y-4">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Tickets Pendientes de Validación ({ticketsPendientes.length})
            </h3>
            {ticketsPendientes.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No hay tickets pendientes de validación</p>
            ) : (
              <div className="space-y-4">
                {ticketsPendientes.map((ticket) => {
                  const jugador = jugadores.find((j) => j.id === ticket.jugadorId);
                  const primeraJugada = ticket.jugadas[0];
                  const loteria = mockLoterias.find((l) => l.id === primeraJugada.loteriaId);
                  const sorteo = mockSorteos.find((s) => s.id === primeraJugada.sorteoId);

                  return (
                    <div key={ticket.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-4">
                            <span className="font-semibold text-primary-600">{ticket.numero}</span>
                            <span className="text-sm text-gray-600">{jugador?.nombre}</span>
                            <span className="text-sm text-gray-600">{loteria?.nombre}</span>
                            <span className="text-sm text-gray-600">{sorteo?.nombre}</span>
                            <span className="text-sm font-medium text-gray-900">
                              {primeraJugada.numeros.join(' - ')}
                            </span>
                            <span className="text-sm font-semibold text-gray-900">
                              ${(ticket.montoTotal / 100).toFixed(2)}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleValidar(ticket)}
                            className="btn-primary text-sm px-4 py-2"
                          >
                            Validar Ganador
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm('¿Marcar como perdedor?')) {
                                await marcarTicketPerdedor(ticket.id);
                                alert('Marcado como perdedor');
                              }
                            }}
                            className="btn-secondary text-sm px-4 py-2"
                          >
                            Marcar Perdedor
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Vista de Inventario (mantener la existente) */}
      {vistaActiva === 'inventario' && (
        <div className="space-y-4">
          {/* Aquí puedes mantener el código del inventario existente */}
          <div className="card">
            <p className="text-gray-500 text-center py-8">
              Vista de inventario (usar componente existente)
            </p>
          </div>
        </div>
      )}

      {/* Modal de Detalle de Ticket */}
      {mostrarModalDetalle && ticketSeleccionado && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-900">Detalle del Ticket</h2>
              <button
                onClick={() => {
                  setMostrarModalDetalle(false);
                  setTicketSeleccionado(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Número de Ticket</label>
                  <p className="text-lg font-semibold text-primary-600">{ticketSeleccionado.numero}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Estado</label>
                  <p className="text-lg">
                    <span className={`inline-block px-3 py-1 rounded-full text-sm ${
                      ticketSeleccionado.estado === 'ganador' ? 'bg-green-100 text-green-800' :
                      ticketSeleccionado.estado === 'perdedor' ? 'bg-red-100 text-red-800' :
                      ticketSeleccionado.estado === 'pendiente' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {ticketSeleccionado.estado}
                    </span>
                  </p>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Jugador</label>
                {(() => {
                  const jugador = jugadores.find((j) => j.id === ticketSeleccionado.jugadorId);
                  return (
                    <div className="mt-1">
                      <p className="text-gray-900 font-medium">{jugador?.nombre || 'N/A'}</p>
                      <p className="text-sm text-gray-600">{jugador?.usuario} • {jugador?.telefono}</p>
                    </div>
                  );
                })()}
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Jugadas</label>
                <div className="mt-2 space-y-2">
                  {ticketSeleccionado.jugadas.map((jugada, index) => {
                    const loteria = mockLoterias.find((l) => l.id === jugada.loteriaId);
                    const sorteo = mockSorteos.find((s) => s.id === jugada.sorteoId);
                    return (
                      <div key={index} className="border border-gray-200 rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-gray-900">{loteria?.nombre} - {sorteo?.nombre}</p>
                            <p className="text-sm text-gray-600 capitalize">{jugada.tipoApuesta}</p>
                            <p className="text-sm font-semibold text-gray-900">
                              Números: {jugada.numeros.join(' - ')}
                            </p>
                          </div>
                          <p className="text-lg font-bold text-primary-600">
                            ${(jugada.monto / 100).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Fecha y Hora</label>
                  <p className="text-gray-900">
                    {new Date(ticketSeleccionado.fecha).toLocaleDateString('es-DO')} {ticketSeleccionado.hora}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Monto Total</label>
                  <p className="text-2xl font-bold text-primary-600">
                    ${(ticketSeleccionado.montoTotal / 100).toFixed(2)} USD
                  </p>
                </div>
              </div>

              {ticketSeleccionado.posiblePremio && (
                <div>
                  <label className="text-sm font-medium text-gray-700">Premio</label>
                  <p className="text-xl font-bold text-green-600">
                    ${(ticketSeleccionado.posiblePremio / 100).toFixed(2)} USD
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => {
                  setMostrarModalDetalle(false);
                  setTicketSeleccionado(null);
                }}
                className="btn-secondary"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Cancelación */}
      {mostrarModalCancelar && ticketSeleccionado && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Cancelar Ticket</h2>
            <p className="text-gray-600 mb-4">
              ¿Está seguro de cancelar el ticket <strong>{ticketSeleccionado.numero}</strong>?
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Razón de cancelación (obligatorio)
              </label>
              <textarea
                value={razonCancelacion}
                onChange={(e) => setRazonCancelacion(e.target.value)}
                placeholder="Ingrese la razón..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setMostrarModalCancelar(false);
                  setTicketSeleccionado(null);
                  setRazonCancelacion('');
                }}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button onClick={handleConfirmarCancelacion} className="btn-primary" disabled={!razonCancelacion.trim()}>
                Confirmar Cancelación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Validación */}
      {mostrarModalValidar && ticketSeleccionado && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Validar Ticket como Ganador</h2>
            <div className="mb-4 space-y-2">
              <p className="text-gray-600">
                Ticket: <strong>{ticketSeleccionado.numero}</strong>
              </p>
              <p className="text-gray-600">
                Números: <strong>{ticketSeleccionado.jugadas[0].numeros.join(' - ')}</strong>
              </p>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Monto del Premio (USD) - Opcional
              </label>
              <input
                type="number"
                value={premioValidacion}
                onChange={(e) => setPremioValidacion(e.target.value)}
                placeholder="0.00"
                step="0.01"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                Si deja vacío, solo se marcará como ganador sin acreditar premio
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setMostrarModalValidar(false);
                  setTicketSeleccionado(null);
                  setPremioValidacion('');
                }}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button onClick={handleConfirmarValidacion} className="btn-primary">
                Confirmar Validación
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
