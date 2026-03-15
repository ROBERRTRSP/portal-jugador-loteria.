import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAdminData } from '../../context/AdminDataContext';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useInventarioNumeros } from '../../hooks/useInventarioNumeros';
import AdminStatsCard from '../../components/admin/AdminStatsCard';
import {
  topApuestasIndividuales,
  topTicketsAltos,
  topPagosPotenciales,
  numerosMayorExposicion,
  UMBRALES_DEFAULT,
} from '../../utils/alertasRiesgoUtils';
import {
  calcularExposicionGlobalPorTipo,
  UMBRALES_EXPOSICION_GLOBAL_DEFAULT,
} from '../../utils/exposicionGlobalUtils';
import type { NivelRiesgo, TipoApuesta } from '../../types';

type TipoReporte = 'ventas' | 'jugadores' | 'tickets' | 'financiero' | 'cajeros' | 'numeros' | 'apuestas_altas' | 'exposicion_global';
type Periodo = 'hoy' | 'ayer' | 'semana' | 'mes' | 'personalizado';

export default function AdminReportes() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    obtenerEstadisticas,
    obtenerTickets,
    obtenerJugadores,
    obtenerCajeros,
    movimientos,
    jugadores,
    loterias: mockLoterias,
  } = useAdminData();
  const { tienePermiso } = useAdminAuth();
  const [tipoReporte, setTipoReporte] = useState<TipoReporte>('ventas');
  const [periodo, setPeriodo] = useState<Periodo>('hoy');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [filtroLoteria, setFiltroLoteria] = useState('');
  const [filtroTipoApuesta, setFiltroTipoApuesta] = useState('' as '' | 'quiniela' | 'pale' | 'tripleta' | 'superpale');
  const [mostrarModalNumeros, setMostrarModalNumeros] = useState(false);
  const [tipoApuestaSeleccionado, setTipoApuestaSeleccionado] = useState<'quiniela' | 'pale' | 'tripleta' | 'superpale' | null>(null);

  const estadisticas = obtenerEstadisticas();
  const tickets = obtenerTickets();
  const todosLosJugadores = obtenerJugadores();
  const cajeros = obtenerCajeros();
  const { inventario, estadisticas: statsInventario } = useInventarioNumeros(tickets, jugadores);

  // Abrir reporte y filtro desde URL (ej. /admin/reportes?tipo=numeros&loteriaId=xxx desde alertas del dashboard)
  useEffect(() => {
    const tipo = searchParams.get('tipo');
    const loteriaId = searchParams.get('loteriaId') || '';
    if (tipo && ['ventas', 'jugadores', 'tickets', 'financiero', 'cajeros', 'numeros', 'apuestas_altas', 'exposicion_global'].includes(tipo)) {
      setTipoReporte(tipo as TipoReporte);
    }
    if (loteriaId) setFiltroLoteria(loteriaId);
  }, [searchParams]);

  const periodoAlertas = periodo === 'hoy' || periodo === 'ayer' ? 'dia' : periodo === 'semana' ? 'semana' : 'mes';
  const contextoAlertas = useMemo(
    () => ({ jugadores, cajeros, loterias: mockLoterias }),
    [jugadores, cajeros, mockLoterias]
  );
  const topApuestas = useMemo(
    () => topApuestasIndividuales(tickets, periodoAlertas, contextoAlertas, 15),
    [tickets, periodoAlertas, contextoAlertas]
  );
  const topTickets = useMemo(
    () => topTicketsAltos(tickets, periodoAlertas, contextoAlertas, 15),
    [tickets, periodoAlertas, contextoAlertas]
  );
  const topPagos = useMemo(
    () => topPagosPotenciales(tickets, periodoAlertas, contextoAlertas, 15),
    [tickets, periodoAlertas, contextoAlertas]
  );
  const topNumerosRiesgo = useMemo(
    () => numerosMayorExposicion(tickets, contextoAlertas, UMBRALES_DEFAULT, 15),
    [tickets, contextoAlertas]
  );

  const tipoExposicionGlobal: TipoApuesta = filtroTipoApuesta || 'quiniela';
  const exposicionGlobalReport = useMemo(
    () =>
      calcularExposicionGlobalPorTipo(tickets, tipoExposicionGlobal, {
        periodo: periodoAlertas,
        loteriaId: filtroLoteria || undefined,
        loterias: mockLoterias,
        umbrales: UMBRALES_EXPOSICION_GLOBAL_DEFAULT,
        topN: 100,
      }),
    [tickets, tipoExposicionGlobal, periodoAlertas, filtroLoteria, mockLoterias]
  );

  const SEMAFORO: Record<NivelRiesgo, { bg: string; text: string }> = {
    atencion: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
    alto: { bg: 'bg-orange-100', text: 'text-orange-800' },
    critico: { bg: 'bg-red-100', text: 'text-red-800' },
  };

  // Calcular fechas según período
  const fechasPeriodo = useMemo(() => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    
    switch (periodo) {
      case 'hoy':
        return {
          desde: hoy.toISOString().split('T')[0],
          hasta: hoy.toISOString().split('T')[0],
        };
      case 'ayer':
        const ayer = new Date(hoy);
        ayer.setDate(ayer.getDate() - 1);
        return {
          desde: ayer.toISOString().split('T')[0],
          hasta: ayer.toISOString().split('T')[0],
        };
      case 'semana':
        const semanaAtras = new Date(hoy);
        semanaAtras.setDate(semanaAtras.getDate() - 7);
        return {
          desde: semanaAtras.toISOString().split('T')[0],
          hasta: hoy.toISOString().split('T')[0],
        };
      case 'mes':
        const mesAtras = new Date(hoy);
        mesAtras.setMonth(mesAtras.getMonth() - 1);
        return {
          desde: mesAtras.toISOString().split('T')[0],
          hasta: hoy.toISOString().split('T')[0],
        };
      case 'personalizado':
        return {
          desde: fechaDesde || hoy.toISOString().split('T')[0],
          hasta: fechaHasta || hoy.toISOString().split('T')[0],
        };
      default:
        return {
          desde: hoy.toISOString().split('T')[0],
          hasta: hoy.toISOString().split('T')[0],
        };
    }
  }, [periodo, fechaDesde, fechaHasta]);

  // Filtrar tickets según filtros
  const ticketsFiltrados = useMemo(() => {
    let resultado = tickets.filter(
      (t) => t.fecha >= fechasPeriodo.desde && t.fecha <= fechasPeriodo.hasta
    );

    if (filtroLoteria) {
      resultado = resultado.filter((t) =>
        t.jugadas.some((j) => j.loteriaId === filtroLoteria)
      );
    }

    if (filtroTipoApuesta) {
      resultado = resultado.filter((t) =>
        t.jugadas.some((j) => j.tipoApuesta === filtroTipoApuesta)
      );
    }

    return resultado;
  }, [tickets, fechasPeriodo, filtroLoteria, filtroTipoApuesta]);

  // Calcular estadísticas del período
  const estadisticasPeriodo = useMemo(() => {
    const totalVentas = ticketsFiltrados.reduce((sum, t) => sum + t.montoTotal, 0);
    const totalTickets = ticketsFiltrados.length;
    const ticketPromedio = totalTickets > 0 ? totalVentas / totalTickets : 0;
    
    const ticketsPorEstado = {
      pendiente: ticketsFiltrados.filter((t) => t.estado === 'pendiente').length,
      ganador: ticketsFiltrados.filter((t) => t.estado === 'ganador').length,
      perdedor: ticketsFiltrados.filter((t) => t.estado === 'perdedor').length,
      cancelado: ticketsFiltrados.filter((t) => t.estado === 'cancelado').length,
    };

    const ventasPorTipoApuesta = {
      quiniela: ticketsFiltrados
        .flatMap((t) => t.jugadas)
        .filter((j) => j.tipoApuesta === 'quiniela')
        .reduce((sum, j) => sum + j.monto, 0),
      pale: ticketsFiltrados
        .flatMap((t) => t.jugadas)
        .filter((j) => j.tipoApuesta === 'pale')
        .reduce((sum, j) => sum + j.monto, 0),
      tripleta: ticketsFiltrados
        .flatMap((t) => t.jugadas)
        .filter((j) => j.tipoApuesta === 'tripleta')
        .reduce((sum, j) => sum + j.monto, 0),
      superpale: ticketsFiltrados
        .flatMap((t) => t.jugadas)
        .filter((j) => j.tipoApuesta === 'superpale')
        .reduce((sum, j) => sum + j.monto, 0),
    };

    const ventasPorLoteria = mockLoterias.map((loteria) => {
      const ticketsLoteria = ticketsFiltrados.filter((t) =>
        t.jugadas.some((j) => j.loteriaId === loteria.id)
      );
      return {
        loteria: loteria.nombre,
        color: loteria.color,
        tickets: ticketsLoteria.length,
        ventas: ticketsLoteria.reduce((sum, t) => sum + t.montoTotal, 0),
      };
    });

    const recargasPeriodo = movimientos
      .filter(
        (m) =>
          m.tipo === 'recarga' &&
          m.fecha >= fechasPeriodo.desde &&
          m.fecha <= fechasPeriodo.hasta
      )
      .reduce((sum, m) => sum + m.monto, 0);

    const premiosPeriodo = movimientos
      .filter(
        (m) =>
          m.tipo === 'premio' &&
          m.fecha >= fechasPeriodo.desde &&
          m.fecha <= fechasPeriodo.hasta
      )
      .reduce((sum, m) => sum + m.monto, 0);

    const jugadoresActivosPeriodo = new Set(
      ticketsFiltrados.map((t) => t.jugadorId)
    ).size;

    return {
      totalVentas,
      totalTickets,
      ticketPromedio,
      ticketsPorEstado,
      ventasPorTipoApuesta,
      ventasPorLoteria,
      recargasPeriodo,
      premiosPeriodo,
      jugadoresActivosPeriodo,
    };
  }, [ticketsFiltrados, movimientos, fechasPeriodo]);

  // Comparación con período anterior
  const comparacionPeriodoAnterior = useMemo(() => {
    const diasDiferencia =
      new Date(fechasPeriodo.hasta).getTime() -
      new Date(fechasPeriodo.desde).getTime();
    const dias = Math.ceil(diasDiferencia / (1000 * 60 * 60 * 24)) + 1;

    const fechaDesdeAnterior = new Date(fechasPeriodo.desde);
    fechaDesdeAnterior.setDate(fechaDesdeAnterior.getDate() - dias);
    const fechaHastaAnterior = new Date(fechasPeriodo.desde);
    fechaHastaAnterior.setDate(fechaHastaAnterior.getDate() - 1);

    const ticketsAnterior = tickets.filter(
      (t) =>
        t.fecha >= fechaDesdeAnterior.toISOString().split('T')[0] &&
        t.fecha <= fechaHastaAnterior.toISOString().split('T')[0]
    );

    const ventasAnterior = ticketsAnterior.reduce((sum, t) => sum + t.montoTotal, 0);
    const ventasActual = estadisticasPeriodo.totalVentas;

    const diferencia = ventasActual - ventasAnterior;
    const porcentajeCambio =
      ventasAnterior > 0 ? (diferencia / ventasAnterior) * 100 : 0;

    return {
      ventasAnterior,
      ventasActual,
      diferencia,
      porcentajeCambio,
      ticketsAnterior: ticketsAnterior.length,
      ticketsActual: estadisticasPeriodo.totalTickets,
    };
  }, [tickets, fechasPeriodo, estadisticasPeriodo]);

  // Ventas por día del período
  const ventasPorDia = useMemo(() => {
    const desde = new Date(fechasPeriodo.desde);
    const hasta = new Date(fechasPeriodo.hasta);
    const dias = [];

    for (let d = new Date(desde); d <= hasta; d.setDate(d.getDate() + 1)) {
      const fechaStr = d.toISOString().split('T')[0];
      const ticketsDia = ticketsFiltrados.filter((t) => t.fecha === fechaStr);
      dias.push({
        fecha: fechaStr,
        tickets: ticketsDia.length,
        ventas: ticketsDia.reduce((sum, t) => sum + t.montoTotal, 0),
      });
    }

    return dias;
  }, [ticketsFiltrados, fechasPeriodo]);

  // Top jugadores por ventas
  const topJugadores = useMemo(() => {
    const jugadoresMap = new Map<string, { jugador: any; ventas: number; tickets: number }>();

    ticketsFiltrados.forEach((ticket) => {
      const jugador = todosLosJugadores.find((j) => j.id === ticket.jugadorId);
      if (!jugador) return;

      const existente = jugadoresMap.get(ticket.jugadorId);
      if (existente) {
        existente.ventas += ticket.montoTotal;
        existente.tickets += 1;
      } else {
        jugadoresMap.set(ticket.jugadorId, {
          jugador,
          ventas: ticket.montoTotal,
          tickets: 1,
        });
      }
    });

    return Array.from(jugadoresMap.values())
      .sort((a, b) => b.ventas - a.ventas)
      .slice(0, 10);
  }, [ticketsFiltrados, todosLosJugadores]);

  // Exportar reporte
  const exportarReporte = (formato: 'csv' | 'json') => {
    const datos = {
      periodo: {
        desde: fechasPeriodo.desde,
        hasta: fechasPeriodo.hasta,
      },
      estadisticas: estadisticasPeriodo,
      comparacion: comparacionPeriodoAnterior,
      ventasPorDia,
      topJugadores,
    };

    if (formato === 'csv') {
      // Exportar a CSV
      const csvRows = [
        ['Período', fechasPeriodo.desde, 'a', fechasPeriodo.hasta],
        [],
        ['Métrica', 'Valor'],
        ['Total Ventas', estadisticasPeriodo.totalVentas],
        ['Total Tickets', estadisticasPeriodo.totalTickets],
        ['Ticket Promedio', estadisticasPeriodo.ticketPromedio.toFixed(2)],
        ['Jugadores Activos', estadisticasPeriodo.jugadoresActivosPeriodo],
        [],
        ['Ventas por Tipo de Apuesta'],
        ['Quiniela', estadisticasPeriodo.ventasPorTipoApuesta.quiniela],
        ['Palé', estadisticasPeriodo.ventasPorTipoApuesta.pale],
        ['Tripleta', estadisticasPeriodo.ventasPorTipoApuesta.tripleta],
        ['Super Palé', estadisticasPeriodo.ventasPorTipoApuesta.superpale],
      ];

      const csvContent = csvRows.map((row) => row.join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute(
        'download',
        `reporte_${tipoReporte}_${fechasPeriodo.desde}_${fechasPeriodo.hasta}.csv`
      );
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      // Exportar a JSON
      const jsonContent = JSON.stringify(datos, null, 2);
      const blob = new Blob([jsonContent], { type: 'application/json' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute(
        'download',
        `reporte_${tipoReporte}_${fechasPeriodo.desde}_${fechasPeriodo.hasta}.json`
      );
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (!tienePermiso('reportes.ver')) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <p className="text-red-600 font-medium">No tiene permisos para ver reportes</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reportes y Análisis</h1>
          <p className="text-gray-600 mt-1">Análisis completo del sistema con controles avanzados</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => exportarReporte('csv')}
            className="btn-primary text-sm px-4 py-2"
          >
            📥 Exportar CSV
          </button>
          <button
            onClick={() => exportarReporte('json')}
            className="btn-secondary text-sm px-4 py-2"
          >
            📄 Exportar JSON
          </button>
        </div>
      </div>

      {/* Selector de Tipo de Reporte */}
      <div className="card">
        <div className="border-b border-gray-200 mb-4">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'ventas', label: 'Ventas', icon: '💰' },
              { id: 'jugadores', label: 'Jugadores', icon: '👥' },
              { id: 'tickets', label: 'Tickets', icon: '🎫' },
              { id: 'financiero', label: 'Financiero', icon: '💵' },
              { id: 'cajeros', label: 'Cajeros', icon: '👤' },
              { id: 'numeros', label: 'Números', icon: '🔢' },
              { id: 'apuestas_altas', label: 'Apuestas Altas y Exposición', icon: '⚠️' },
              { id: 'exposicion_global', label: 'Exposición Global por Tipo de Jugada', icon: '📊' },
            ].map((tipo) => (
              <button
                key={tipo.id}
                onClick={() => setTipoReporte(tipo.id as TipoReporte)}
                className={`py-3 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                  tipoReporte === tipo.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span>{tipo.icon}</span>
                <span>{tipo.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Filtros */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Período</label>
            <select
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value as Periodo)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="hoy">Hoy</option>
              <option value="ayer">Ayer</option>
              <option value="semana">Últimos 7 días</option>
              <option value="mes">Últimos 30 días</option>
              <option value="personalizado">Personalizado</option>
            </select>
          </div>
          {periodo === 'personalizado' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Desde</label>
                <input
                  type="date"
                  value={fechaDesde}
                  onChange={(e) => setFechaDesde(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Hasta</label>
                <input
                  type="date"
                  value={fechaHasta}
                  onChange={(e) => setFechaHasta(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Lotería</label>
            <select
              value={filtroLoteria}
              onChange={(e) => setFiltroLoteria(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Todas</option>
              {mockLoterias.map((loteria) => (
                <option key={loteria.id} value={loteria.id}>
                  {loteria.nombre}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Apuesta</label>
            <select
              value={filtroTipoApuesta}
              onChange={(e) => setFiltroTipoApuesta(e.target.value as any)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Todos</option>
              <option value="quiniela">Quiniela</option>
              <option value="pale">Palé</option>
              <option value="tripleta">Tripleta</option>
              <option value="superpale">Super Palé</option>
            </select>
          </div>
        </div>
      </div>

      {/* Reporte de Ventas */}
      {tipoReporte === 'ventas' && (
        <>
          {/* Métricas Principales */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <AdminStatsCard
              title="Total Ventas"
              value={`${(estadisticasPeriodo.totalVentas / 100).toFixed(2)} USD`}
              subtitle={`${estadisticasPeriodo.totalVentas.toLocaleString()} pts`}
              color="green"
            />
            <AdminStatsCard
              title="Total Tickets"
              value={estadisticasPeriodo.totalTickets.toLocaleString()}
              subtitle={`Promedio: ${(estadisticasPeriodo.ticketPromedio / 100).toFixed(2)} USD`}
              color="blue"
            />
            <AdminStatsCard
              title="Jugadores Activos"
              value={estadisticasPeriodo.jugadoresActivosPeriodo}
              subtitle="En este período"
              color="purple"
            />
            <AdminStatsCard
              title="Comparación"
              value={
                comparacionPeriodoAnterior.porcentajeCambio >= 0
                  ? `+${comparacionPeriodoAnterior.porcentajeCambio.toFixed(1)}%`
                  : `${comparacionPeriodoAnterior.porcentajeCambio.toFixed(1)}%`
              }
              subtitle={
                comparacionPeriodoAnterior.porcentajeCambio >= 0
                  ? '↑ vs período anterior'
                  : '↓ vs período anterior'
              }
              color={comparacionPeriodoAnterior.porcentajeCambio >= 0 ? 'green' : 'red'}
            />
          </div>

          {/* Gráfico de Ventas por Día */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Ventas por Día ({fechasPeriodo.desde} a {fechasPeriodo.hasta})
            </h3>
            <div className="space-y-3">
              {ventasPorDia.map((dia, index) => {
                const fechaFormateada = new Date(dia.fecha).toLocaleDateString('es-DO', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                });
                const maxVentas = Math.max(...ventasPorDia.map((d) => d.ventas), 1);
                const porcentaje = (dia.ventas / maxVentas) * 100;

                return (
                  <div key={index} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-700 font-medium">{fechaFormateada}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-gray-600">{dia.tickets} tickets</span>
                        <span className="text-gray-900 font-semibold">
                          ${(dia.ventas / 100).toFixed(2)} USD
                        </span>
                        <span className="text-gray-500">
                          {dia.ventas.toLocaleString()} pts
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className="bg-primary-600 h-3 rounded-full transition-all"
                        style={{ width: `${porcentaje}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ventas por Tipo de Apuesta */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Ventas por Tipo de Apuesta</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { tipo: 'quiniela', label: 'Quiniela', color: 'blue' },
                { tipo: 'pale', label: 'Palé', color: 'green' },
                { tipo: 'tripleta', label: 'Tripleta', color: 'purple' },
                { tipo: 'superpale', label: 'Super Palé', color: 'orange' },
              ].map((item) => {
                const ventas = estadisticasPeriodo.ventasPorTipoApuesta[item.tipo as keyof typeof estadisticasPeriodo.ventasPorTipoApuesta];
                const totalVentas = Object.values(estadisticasPeriodo.ventasPorTipoApuesta).reduce((a, b) => a + b, 0);
                const porcentaje = totalVentas > 0 ? (ventas / totalVentas) * 100 : 0;

                return (
                  <button
                    key={item.tipo}
                    onClick={() => {
                      setTipoApuestaSeleccionado(item.tipo as 'quiniela' | 'pale' | 'tripleta' | 'superpale');
                      setMostrarModalNumeros(true);
                    }}
                    className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all text-left cursor-pointer"
                  >
                    <div className="text-sm text-gray-600 font-medium mb-1">{item.label}</div>
                    <div className="text-2xl font-bold text-gray-900 mb-1">
                      ${(ventas / 100).toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-500 mb-2">
                      {ventas.toLocaleString()} pts ({porcentaje.toFixed(1)}%)
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          item.color === 'blue' ? 'bg-blue-600' :
                          item.color === 'green' ? 'bg-green-600' :
                          item.color === 'purple' ? 'bg-purple-600' :
                          'bg-orange-600'
                        }`}
                        style={{ width: `${porcentaje}%` }}
                      />
                    </div>
                    <div className="mt-2 text-xs text-primary-600 font-medium">
                      Ver números jugados →
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ventas por Lotería */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Ventas por Lotería</h3>
            <div className="space-y-3">
              {estadisticasPeriodo.ventasPorLoteria
                .filter((v) => v.ventas > 0)
                .sort((a, b) => b.ventas - a.ventas)
                .map((venta, index) => {
                  const maxVentas = Math.max(...estadisticasPeriodo.ventasPorLoteria.map((v) => v.ventas), 1);
                  const porcentaje = (venta.ventas / maxVentas) * 100;

                  return (
                    <div key={index} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-4 h-4 rounded"
                            style={{ backgroundColor: venta.color }}
                          />
                          <span className="text-gray-700 font-medium">{venta.loteria}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-gray-600">{venta.tickets} tickets</span>
                          <span className="text-gray-900 font-semibold">
                            ${(venta.ventas / 100).toFixed(2)} USD
                          </span>
                        </div>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="h-2 rounded-full"
                          style={{
                            width: `${porcentaje}%`,
                            backgroundColor: venta.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </>
      )}

      {/* Reporte de Jugadores */}
      {tipoReporte === 'jugadores' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <AdminStatsCard
              title="Total Jugadores"
              value={todosLosJugadores.length}
              subtitle={`${estadisticas.jugadoresActivos} activos`}
              color="blue"
            />
            <AdminStatsCard
              title="Jugadores Activos en Período"
              value={estadisticasPeriodo.jugadoresActivosPeriodo}
              subtitle="Jugaron en este período"
              color="green"
            />
            <AdminStatsCard
              title="Jugadores Nuevos"
              value={
                (() => {
                  const hace7 = new Date();
                  hace7.setDate(hace7.getDate() - 7);
                  const limite = hace7.toISOString().split('T')[0];
                  return todosLosJugadores.filter(
                    (j) => (j.fechaCreacion ?? '') >= limite
                  ).length;
                })()
              }
              subtitle="Últimos 7 días"
              color="purple"
            />
          </div>

          {/* Top Jugadores */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top 10 Jugadores por Ventas</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">#</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Jugador</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tickets</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Ventas</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Promedio</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {topJugadores.map((item, index) => (
                    <tr key={item.jugador.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{item.jugador.nombre}</div>
                        <div className="text-xs text-gray-500">{item.jugador.usuario}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        {item.tickets}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-green-600">
                        ${(item.ventas / 100).toFixed(2)} USD
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        ${((item.ventas / item.tickets) / 100).toFixed(2)} USD
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Reporte de Tickets */}
      {tipoReporte === 'tickets' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <AdminStatsCard
              title="Total Tickets"
              value={estadisticasPeriodo.totalTickets}
              subtitle={`En este período`}
              color="blue"
            />
            <AdminStatsCard
              title="Pendientes"
              value={estadisticasPeriodo.ticketsPorEstado.pendiente}
              subtitle="Requieren validación"
              color="orange"
            />
            <AdminStatsCard
              title="Ganadores"
              value={estadisticasPeriodo.ticketsPorEstado.ganador}
              subtitle="Tickets ganadores"
              color="green"
            />
            <AdminStatsCard
              title="Perdedores"
              value={estadisticasPeriodo.ticketsPorEstado.perdedor}
              subtitle="Tickets perdedores"
              color="red"
            />
          </div>

          {/* Distribución por Estado */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Distribución de Tickets por Estado</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { estado: 'pendiente', label: 'Pendientes', color: 'yellow', valor: estadisticasPeriodo.ticketsPorEstado.pendiente },
                { estado: 'ganador', label: 'Ganadores', color: 'green', valor: estadisticasPeriodo.ticketsPorEstado.ganador },
                { estado: 'perdedor', label: 'Perdedores', color: 'red', valor: estadisticasPeriodo.ticketsPorEstado.perdedor },
                { estado: 'cancelado', label: 'Cancelados', color: 'gray', valor: estadisticasPeriodo.ticketsPorEstado.cancelado },
              ].map((item) => {
                const total = estadisticasPeriodo.totalTickets;
                const porcentaje = total > 0 ? (item.valor / total) * 100 : 0;

                return (
                  <div key={item.estado} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="text-sm text-gray-600 font-medium mb-1">{item.label}</div>
                    <div className="text-3xl font-bold text-gray-900 mb-1">{item.valor}</div>
                    <div className="text-xs text-gray-500 mb-2">{porcentaje.toFixed(1)}% del total</div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          item.color === 'yellow' ? 'bg-yellow-600' :
                          item.color === 'green' ? 'bg-green-600' :
                          item.color === 'red' ? 'bg-red-600' :
                          'bg-gray-600'
                        }`}
                        style={{ width: `${porcentaje}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Reporte Financiero */}
      {tipoReporte === 'financiero' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <AdminStatsCard
              title="Ventas Totales"
              value={`${(estadisticasPeriodo.totalVentas / 100).toFixed(2)} USD`}
              subtitle={`${estadisticasPeriodo.totalVentas.toLocaleString()} pts`}
              color="green"
            />
            <AdminStatsCard
              title="Recargas"
              value={`${(estadisticasPeriodo.recargasPeriodo / 100).toFixed(2)} USD`}
              subtitle={`${estadisticasPeriodo.recargasPeriodo.toLocaleString()} pts`}
              color="blue"
            />
            <AdminStatsCard
              title="Premios Pagados"
              value={`${(estadisticasPeriodo.premiosPeriodo / 100).toFixed(2)} USD`}
              subtitle={`${estadisticasPeriodo.premiosPeriodo.toLocaleString()} pts`}
              color="purple"
            />
            <AdminStatsCard
              title="Balance Neto"
              value={`${((estadisticasPeriodo.totalVentas + estadisticasPeriodo.recargasPeriodo - estadisticasPeriodo.premiosPeriodo) / 100).toFixed(2)} USD`}
              subtitle="Ventas + Recargas - Premios"
              color={estadisticasPeriodo.totalVentas + estadisticasPeriodo.recargasPeriodo - estadisticasPeriodo.premiosPeriodo >= 0 ? 'green' : 'red'}
            />
          </div>

          {/* Flujo de Caja */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Flujo de Caja</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
                <div>
                  <div className="text-sm text-green-600 font-medium">Ingresos</div>
                  <div className="text-2xl font-bold text-green-900">
                    ${((estadisticasPeriodo.totalVentas + estadisticasPeriodo.recargasPeriodo) / 100).toFixed(2)} USD
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-green-700">Ventas: ${(estadisticasPeriodo.totalVentas / 100).toFixed(2)}</div>
                  <div className="text-xs text-green-700">Recargas: ${(estadisticasPeriodo.recargasPeriodo / 100).toFixed(2)}</div>
                </div>
              </div>
              <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-200">
                <div>
                  <div className="text-sm text-red-600 font-medium">Egresos</div>
                  <div className="text-2xl font-bold text-red-900">
                    ${(estadisticasPeriodo.premiosPeriodo / 100).toFixed(2)} USD
                  </div>
                </div>
                <div className="text-xs text-red-700">Premios pagados</div>
              </div>
              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div>
                  <div className="text-sm text-blue-600 font-medium">Balance Final</div>
                  <div className={`text-2xl font-bold ${estadisticasPeriodo.totalVentas + estadisticasPeriodo.recargasPeriodo - estadisticasPeriodo.premiosPeriodo >= 0 ? 'text-green-900' : 'text-red-900'}`}>
                    ${((estadisticasPeriodo.totalVentas + estadisticasPeriodo.recargasPeriodo - estadisticasPeriodo.premiosPeriodo) / 100).toFixed(2)} USD
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Reporte de Cajeros */}
      {tipoReporte === 'cajeros' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <AdminStatsCard
              title="Total Cajeros"
              value={cajeros.length}
              subtitle={`${estadisticas.cajerosActivos} activos`}
              color="blue"
            />
            <AdminStatsCard
              title="Cajeros Activos"
              value={estadisticas.cajerosActivos}
              subtitle="En el sistema"
              color="green"
            />
            <AdminStatsCard
              title="Promedio por Cajero"
              value={`${(estadisticasPeriodo.totalVentas / Math.max(estadisticas.cajerosActivos, 1) / 100).toFixed(2)} USD`}
              subtitle="Ventas promedio"
              color="purple"
            />
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Lista de Cajeros</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cajero</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rol</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Comisión</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {cajeros.map((cajero) => (
                    <tr key={cajero.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{cajero.nombre}</div>
                        <div className="text-xs text-gray-500">{cajero.usuario}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-block px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800 capitalize">
                          {cajero.rol}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        {cajero.porcentajeComision}%
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-1 text-xs rounded-full ${
                            cajero.estado === 'activo'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {cajero.estado === 'activo' ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Reporte de Números */}
      {tipoReporte === 'numeros' && (() => {
        const inventarioFiltrado = filtroLoteria
          ? inventario.filter((i) => i.loterias.includes(filtroLoteria))
          : inventario;
        const statsFiltrado = filtroLoteria
          ? {
              totalNumerosUnicos: inventarioFiltrado.length,
              totalPuntosVendidos: inventarioFiltrado.reduce((s, i) => s + i.puntosTotalesVendidos, 0),
              totalVecesJugado: inventarioFiltrado.reduce((s, i) => s + i.cantidadVecesJugado, 0),
            }
          : null;
        const nombreLoteriaFiltro = filtroLoteria ? mockLoterias.find((l) => l.id === filtroLoteria)?.nombre : null;
        return (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <AdminStatsCard
              title="Números Únicos"
              value={statsFiltrado ? statsFiltrado.totalNumerosUnicos : statsInventario.totalNumerosUnicos}
              subtitle={nombreLoteriaFiltro ? `En ${nombreLoteriaFiltro}` : 'Números jugados'}
              color="blue"
            />
            <AdminStatsCard
              title="Total Puntos"
              value={`${((statsFiltrado ? statsFiltrado.totalPuntosVendidos : statsInventario.totalPuntosVendidos) / 100).toFixed(2)} USD`}
              subtitle={`${(statsFiltrado ? statsFiltrado.totalPuntosVendidos : statsInventario.totalPuntosVendidos).toLocaleString()} pts`}
              color="green"
            />
            <AdminStatsCard
              title="Total Veces"
              value={(statsFiltrado ? statsFiltrado.totalVecesJugado : statsInventario.totalVecesJugado).toLocaleString()}
              subtitle="Veces jugado"
              color="purple"
            />
          </div>

          {/* Top Números */}
          <div className="card">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Top 20 Números Más Jugados</h3>
              {nombreLoteriaFiltro && (
                <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">Filtrado por {nombreLoteriaFiltro}</span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">#</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Número</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Veces Jugado</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Puntos Vendidos</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Clientes Únicos</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quiniela</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Palé</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tripleta</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Super Palé</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {[...inventarioFiltrado]
                    .sort((a, b) => b.cantidadVecesJugado - a.cantidadVecesJugado)
                    .slice(0, 20)
                    .map((item, index) => (
                      <tr key={item.numero} className="hover:bg-gray-50">
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                          {index + 1}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-bold text-lg text-primary-600">{item.numero}</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-gray-900">
                          {item.cantidadVecesJugado}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-green-600">
                          {item.puntosTotalesVendidos.toLocaleString()} pts
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-blue-600">
                          {item.clientesUnicos}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-center">
                          <div>{item.conteoPorTipo.quiniela}</div>
                          <div className="text-xs text-gray-500">{item.puntosPorTipo.quiniela.toLocaleString()} pts</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-center">
                          <div>{item.conteoPorTipo.pale}</div>
                          <div className="text-xs text-gray-500">{item.puntosPorTipo.pale.toLocaleString()} pts</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-center">
                          <div>{item.conteoPorTipo.tripleta}</div>
                          <div className="text-xs text-gray-500">{item.puntosPorTipo.tripleta.toLocaleString()} pts</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-center">
                          <div>{item.conteoPorTipo.superpale}</div>
                          <div className="text-xs text-gray-500">{item.puntosPorTipo.superpale.toLocaleString()} pts</div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
        );
      })()}

      {/* Reporte Apuestas Altas y Exposición */}
      {tipoReporte === 'apuestas_altas' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-gray-600">
              Período: {periodo === 'hoy' ? 'Hoy' : periodo === 'semana' ? 'Últimos 7 días' : periodo === 'mes' ? 'Últimos 30 días' : fechasPeriodo.desde + ' a ' + fechasPeriodo.hasta}
            </p>
            <button
              onClick={() => navigate('/admin/alertas-riesgo')}
              className="text-sm text-primary-600 hover:text-primary-800 font-medium"
            >
              Ver Alertas de Riesgo completas →
            </button>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Top apuestas más altas</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">#</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Jugador</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Cajero</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Ticket</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Lotería</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Tipo</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Números</th>
                    <th className="px-3 py-2 text-right font-medium text-gray-600">Monto (USD)</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Fecha / Hora</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {topApuestas.map((row, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-3 py-2">{i + 1}</td>
                      <td className="px-3 py-2">{row.jugadorNombre}</td>
                      <td className="px-3 py-2">{row.cajeroNombre}</td>
                      <td className="px-3 py-2">{row.ticketNumero}</td>
                      <td className="px-3 py-2">{row.loteriaNombre}</td>
                      <td className="px-3 py-2 capitalize">{row.tipoApuesta}</td>
                      <td className="px-3 py-2">{row.numeros.join(' - ')}</td>
                      <td className="px-3 py-2 text-right font-medium">${(row.monto / 100).toFixed(2)}</td>
                      <td className="px-3 py-2">{row.fecha} {row.hora}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {topApuestas.length === 0 && <p className="text-gray-500 py-4 text-center">Sin datos en el período.</p>}
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Top tickets más altos</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">#</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Jugador</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Cajero</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Ticket</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Lotería</th>
                    <th className="px-3 py-2 text-right font-medium text-gray-600">Monto (USD)</th>
                    <th className="px-3 py-2 text-right font-medium text-gray-600">Pago pot. (USD)</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Fecha / Hora</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {topTickets.map((row, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-3 py-2">{i + 1}</td>
                      <td className="px-3 py-2">{row.jugadorNombre}</td>
                      <td className="px-3 py-2">{row.cajeroNombre}</td>
                      <td className="px-3 py-2">{row.ticketNumero}</td>
                      <td className="px-3 py-2">{row.loteriaNombre}</td>
                      <td className="px-3 py-2 text-right font-medium">${(row.montoTotal / 100).toFixed(2)}</td>
                      <td className="px-3 py-2 text-right">${(row.pagoPotencial / 100).toFixed(2)}</td>
                      <td className="px-3 py-2">{row.fecha} {row.hora}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {topTickets.length === 0 && <p className="text-gray-500 py-4 text-center">Sin datos en el período.</p>}
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Top pagos potenciales</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">#</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Jugador</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Cajero</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Ticket</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Lotería</th>
                    <th className="px-3 py-2 text-right font-medium text-gray-600">Monto ticket (USD)</th>
                    <th className="px-3 py-2 text-right font-medium text-gray-600">Pago pot. (USD)</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Fecha / Hora</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {topPagos.map((row, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-3 py-2">{i + 1}</td>
                      <td className="px-3 py-2">{row.jugadorNombre}</td>
                      <td className="px-3 py-2">{row.cajeroNombre}</td>
                      <td className="px-3 py-2">{row.ticketNumero}</td>
                      <td className="px-3 py-2">{row.loteriaNombre}</td>
                      <td className="px-3 py-2 text-right">${(row.montoTicket / 100).toFixed(2)}</td>
                      <td className="px-3 py-2 text-right font-medium">${(row.pagoPotencial / 100).toFixed(2)}</td>
                      <td className="px-3 py-2">{row.fecha} {row.hora}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {topPagos.length === 0 && <p className="text-gray-500 py-4 text-center">Sin datos en el período.</p>}
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Top números con mayor riesgo</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">#</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Nivel</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Número(s)</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Lotería</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Tipo</th>
                    <th className="px-3 py-2 text-right font-medium text-gray-600">Monto apostado (USD)</th>
                    <th className="px-3 py-2 text-right font-medium text-gray-600">Pago pot. (USD)</th>
                    <th className="px-3 py-2 text-right font-medium text-gray-600">Cant. apuestas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {topNumerosRiesgo.map((row, i) => {
                    const sem = SEMAFORO[row.nivelRiesgo];
                    return (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-3 py-2">{i + 1}</td>
                        <td className="px-3 py-2">
                          <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${sem.bg} ${sem.text}`}>
                            {row.nivelRiesgo === 'critico' ? 'Crítico' : row.nivelRiesgo === 'alto' ? 'Alto' : 'Atención'}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-medium">{row.numero}</td>
                        <td className="px-3 py-2">{row.loteriaNombre}</td>
                        <td className="px-3 py-2 capitalize">{row.tipoApuesta}</td>
                        <td className="px-3 py-2 text-right">${(row.exposicionMonto / 100).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right">${(row.exposicionPagoPotencial / 100).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right">{row.cantidadApuestas}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {topNumerosRiesgo.length === 0 && <p className="text-gray-500 py-4 text-center">Sin datos.</p>}
          </div>
        </div>
      )}

      {/* Reporte Exposición Global por Tipo de Jugada */}
      {tipoReporte === 'exposicion_global' && (
        <div className="space-y-4">
          <p className="text-gray-600 text-sm">
            Agrupación global por combinación jugada (no por ticket). Orden: mayor pago potencial, total apostado, exposición neta.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Período</label>
              <select
                value={periodo}
                onChange={(e) => setPeriodo(e.target.value as Periodo)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="hoy">Día (hoy)</option>
                <option value="semana">Semana</option>
                <option value="mes">Mes</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Lotería</label>
              <select
                value={filtroLoteria}
                onChange={(e) => setFiltroLoteria(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="">Todas</option>
                {mockLoterias.map((l) => (
                  <option key={l.id} value={l.id}>{l.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de jugada</label>
              <select
                value={filtroTipoApuesta || 'quiniela'}
                onChange={(e) => setFiltroTipoApuesta((e.target.value || 'quiniela') as TipoApuesta)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="quiniela">Quiniela</option>
                <option value="pale">Palé</option>
                <option value="tripleta">Tripleta</option>
                <option value="superpale">Super Palé</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={() => navigate('/admin/alertas-riesgo')}
                className="text-sm text-primary-600 hover:text-primary-800 font-medium"
              >
                Ver Alertas de Riesgo →
              </button>
            </div>
          </div>
          <div className="card overflow-hidden">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Exposición Global — {filtroTipoApuesta === 'pale' ? 'Palé' : filtroTipoApuesta === 'tripleta' ? 'Tripleta' : filtroTipoApuesta === 'superpale' ? 'Super Palé' : 'Quiniela'}
            </h3>
            {exposicionGlobalReport.length === 0 ? (
              <p className="text-gray-500 py-4 text-center">No hay datos para los filtros seleccionados.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium text-gray-600">Posición</th>
                      <th className="px-3 py-2 text-left font-medium text-gray-600">Jugada</th>
                      <th className="px-3 py-2 text-left font-medium text-gray-600">Lotería</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">Total apostado global</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">Tickets</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">Jugadores</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">Pago potencial</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">Exposición neta</th>
                      <th className="px-3 py-2 text-left font-medium text-gray-600">Nivel de riesgo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {exposicionGlobalReport.map((row, i) => {
                      const sem = SEMAFORO[row.nivelRiesgo];
                      return (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="px-3 py-2 font-medium">{i + 1}</td>
                          <td className="px-3 py-2 font-medium">{row.jugada}</td>
                          <td className="px-3 py-2">{row.loteriaNombre}</td>
                          <td className="px-3 py-2 text-right">${(row.totalApostadoGlobal / 100).toFixed(2)}</td>
                          <td className="px-3 py-2 text-right">{row.cantidadTickets}</td>
                          <td className="px-3 py-2 text-right">{row.cantidadJugadores}</td>
                          <td className="px-3 py-2 text-right font-medium">${(row.pagoPotencial / 100).toFixed(2)}</td>
                          <td className="px-3 py-2 text-right">${(row.exposicionNeta / 100).toFixed(2)}</td>
                          <td className="px-3 py-2">
                            <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${sem.bg} ${sem.text}`}>
                              {row.nivelRiesgo === 'critico' ? 'Crítico' : row.nivelRiesgo === 'alto' ? 'Alto' : 'Atención'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal de Números Jugados por Tipo de Apuesta */}
      {mostrarModalNumeros && tipoApuestaSeleccionado && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  Números Jugados - {
                    tipoApuestaSeleccionado === 'quiniela' ? 'Quiniela' :
                    tipoApuestaSeleccionado === 'pale' ? 'Palé' :
                    tipoApuestaSeleccionado === 'tripleta' ? 'Tripleta' :
                    'Super Palé'
                  }
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  Período: {fechasPeriodo.desde} a {fechasPeriodo.hasta}
                </p>
              </div>
              <button
                onClick={() => {
                  setMostrarModalNumeros(false);
                  setTipoApuestaSeleccionado(null);
                }}
                className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
              >
                ×
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <NumerosJugadosPorTipo
                tickets={ticketsFiltrados}
                tipoApuesta={tipoApuestaSeleccionado}
                fechasPeriodo={fechasPeriodo}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Componente para mostrar números jugados por tipo
function NumerosJugadosPorTipo({
  tickets,
  tipoApuesta,
  fechasPeriodo,
}: {
  tickets: any[];
  tipoApuesta: 'quiniela' | 'pale' | 'tripleta' | 'superpale';
  fechasPeriodo: { desde: string; hasta: string };
}) {
  // Filtrar jugadas del tipo seleccionado y del período
  const jugadasFiltradas = useMemo(() => {
    return tickets
      .filter((ticket) => ticket.fecha >= fechasPeriodo.desde && ticket.fecha <= fechasPeriodo.hasta)
      .flatMap((ticket) =>
        ticket.jugadas
          .filter((j: any) => j.tipoApuesta === tipoApuesta)
          .map((j: any) => ({
            ...j,
            ticketId: ticket.id,
            ticketNumero: ticket.numero,
            fecha: ticket.fecha,
            hora: ticket.hora,
            jugadorId: ticket.jugadorId,
          }))
      );
  }, [tickets, tipoApuesta, fechasPeriodo]);

  // Agrupar por número/combinación según el tipo
  const numerosAgrupados = useMemo(() => {
    const agrupados = new Map<string, {
      numero: string;
      numeroDisplay: string;
      vecesJugado: number;
      montoTotal: number;
      tickets: string[];
      jugadores: Set<string>;
      ultimaVez: string;
    }>();

    jugadasFiltradas.forEach((jugada) => {
      // Para quiniela: solo el número
      // Para pale/tripleta/superpale: la combinación completa
      let clave = '';
      let numeroDisplay = '';
      
      if (tipoApuesta === 'quiniela') {
        clave = jugada.numeros[0] || '';
        numeroDisplay = clave;
      } else {
        // Ordenar números para que combinaciones iguales se agrupen
        const numerosOrdenados = [...jugada.numeros].sort();
        clave = numerosOrdenados.join('-');
        numeroDisplay = numerosOrdenados.join(' - ');
      }

      if (!clave) return;

      const existente = agrupados.get(clave);

      if (existente) {
        existente.vecesJugado += 1;
        existente.montoTotal += jugada.monto;
        if (!existente.tickets.includes(jugada.ticketNumero)) {
          existente.tickets.push(jugada.ticketNumero);
        }
        existente.jugadores.add(jugada.jugadorId);
        if (jugada.fecha > existente.ultimaVez) {
          existente.ultimaVez = jugada.fecha;
        }
      } else {
        agrupados.set(clave, {
          numero: clave,
          numeroDisplay,
          vecesJugado: 1,
          montoTotal: jugada.monto,
          tickets: [jugada.ticketNumero],
          jugadores: new Set([jugada.jugadorId]),
          ultimaVez: jugada.fecha,
        });
      }
    });

    return Array.from(agrupados.values())
      .map((item) => ({
        ...item,
        jugadoresUnicos: item.jugadores.size,
      }))
      .sort((a, b) => b.montoTotal - a.montoTotal);
  }, [jugadasFiltradas, tipoApuesta]);

  const totalVentas = numerosAgrupados.reduce((sum, item) => sum + item.montoTotal, 0);
  const totalVecesJugado = numerosAgrupados.reduce((sum, item) => sum + item.vecesJugado, 0);

  return (
    <div className="space-y-4">
      {/* Estadísticas resumidas */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <div className="text-sm text-blue-600 font-medium">Total Vendido</div>
          <div className="text-2xl font-bold text-blue-900">
            ${(totalVentas / 100).toFixed(2)}
          </div>
          <div className="text-xs text-blue-600 mt-1">
            {totalVentas.toLocaleString()} pts
          </div>
        </div>
        <div className="bg-green-50 rounded-lg p-4 border border-green-200">
          <div className="text-sm text-green-600 font-medium">Total Veces Jugado</div>
          <div className="text-2xl font-bold text-green-900">
            {totalVecesJugado}
          </div>
          <div className="text-xs text-green-600 mt-1">
            {numerosAgrupados.length} números únicos
          </div>
        </div>
        <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
          <div className="text-sm text-purple-600 font-medium">Promedio por Jugada</div>
          <div className="text-2xl font-bold text-purple-900">
            ${(totalVentas / totalVecesJugado / 100).toFixed(2)}
          </div>
          <div className="text-xs text-purple-600 mt-1">
            {totalVecesJugado > 0 ? Math.round(totalVentas / totalVecesJugado).toLocaleString() : 0} pts
          </div>
        </div>
      </div>

      {/* Tabla de números */}
      {numerosAgrupados.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No hay números jugados de este tipo en el período seleccionado
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Número/Combinación
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                  Veces Jugado
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                  Monto Total
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                  Jugadores Únicos
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                  Tickets
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Última Vez
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {numerosAgrupados.map((item, index) => (
                <tr key={item.numero} className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-gray-900 font-mono">
                        {item.numeroDisplay}
                      </span>
                      {index < 10 && (
                        <span className="px-2 py-0.5 text-xs rounded-full bg-yellow-100 text-yellow-800 font-medium">
                          Top {index + 1}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <div className="text-sm font-medium text-gray-900">
                      {item.vecesJugado}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <div className="text-sm font-semibold text-gray-900">
                      ${(item.montoTotal / 100).toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {item.montoTotal.toLocaleString()} pts
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <div className="text-sm text-gray-900">
                      {item.jugadoresUnicos}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <div className="text-sm text-gray-900">
                      {item.tickets.length}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {new Date(item.ultimaVez).toLocaleDateString('es-DO')}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
