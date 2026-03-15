import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminData } from '../../context/AdminDataContext';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AdminStatsCard from '../../components/admin/AdminStatsCard';
import {
  apuestaIndividualMasAlta,
  ticketMasAlto,
  mayorPagoPotencial,
  numerosMayorExposicion,
  UMBRALES_DEFAULT,
} from '../../utils/alertasRiesgoUtils';
import { getTop20GlobalPorTipo } from '../../utils/exposicionGlobalUtils';
import { fechaHoraCierreSorteo, sorteoAplicaHoy } from '../../utils/sorteoHorario';
import type { TipoApuesta } from '../../types';
import type { ExposicionGlobalJugada } from '../../types';
import type { Sorteo } from '../../types';

const SEMAFORO_GLOBAL: Record<string, string> = {
  atencion: 'bg-yellow-100 text-yellow-800',
  alto: 'bg-orange-100 text-orange-800',
  critico: 'bg-red-100 text-red-800',
};

function TopGlobalExposicionWidget({
  topGlobal,
  tabs,
  onVerTodo,
}: {
  topGlobal: Record<TipoApuesta, ExposicionGlobalJugada[]>;
  tabs: { id: TipoApuesta; label: string }[];
  onVerTodo: () => void;
}) {
  const [tab, setTab] = useState<TipoApuesta>('quiniela');
  const list = topGlobal[tab].slice(0, 5);
  return (
    <div className="card border-l-4 border-l-indigo-500">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xl font-semibold text-gray-900">Top Global de Exposición</h2>
        <button onClick={onVerTodo} className="text-sm text-primary-600 hover:text-primary-800 font-medium">
          Ver todo →
        </button>
      </div>
      <div className="flex border-b border-gray-200 mb-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-sm font-medium border-b-2 -mb-px ${
              tab === t.id ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="text-sm">
        {list.length === 0 ? (
          <p className="text-gray-500 py-2">Sin datos hoy.</p>
        ) : (
          <ul className="space-y-1.5">
            {list.map((row, i) => (
              <li key={i} className="flex items-center justify-between gap-2">
                <span className="font-medium">{row.jugada}</span>
                <span className="text-gray-600">${(row.totalApostadoGlobal / 100).toFixed(2)}</span>
                <span className={`px-1.5 py-0.5 rounded text-xs ${SEMAFORO_GLOBAL[row.nivelRiesgo]}`}>
                  {row.nivelRiesgo === 'critico' ? 'Crítico' : row.nivelRiesgo === 'alto' ? 'Alto' : 'Atención'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

const CLAVES_DATOS = [
  'admin_jugadores',
  'admin_cajeros',
  'admin_tickets',
  'admin_movimientos',
  'admin_audit_logs',
  'admin_liquidaciones',
  'admin_conciliaciones',
  'admin_restricciones_exposicion',
  'tickets_sistema',
  'credenciales_jugadores',
  'credenciales_cajeros',
  'jugadores_sistema',
  'jugador',
  'cajero',
];

function borrarTodosLosDatos() {
  CLAVES_DATOS.forEach((key) => localStorage.removeItem(key));
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && (key.startsWith('tickets_') || key.startsWith('movimientos_'))) {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach((key) => localStorage.removeItem(key));
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const {
    obtenerEstadisticas,
    obtenerTickets,
    obtenerJugadores,
    obtenerCajeros,
    sorteos: mockSorteos,
    loterias: mockLoterias,
  } = useAdminData();
  const { tienePermiso } = useAdminAuth();

  const handleBorrarTodosLosDatos = () => {
    if (!window.confirm('¿Borrar TODOS los datos (admin, cajero, jugador, tickets, reportes)? Tendrás que volver a iniciar sesión.')) {
      return;
    }
    borrarTodosLosDatos();
    localStorage.removeItem('admin'); // cierra sesión admin
    window.alert('Datos borrados. Recargando…');
    window.location.href = '/admin/login';
  };
  const estadisticas = obtenerEstadisticas();
  const tickets = obtenerTickets();
  const jugadores = obtenerJugadores();
  const cajeros = obtenerCajeros();

  const fechaHoy = new Date().toLocaleDateString('es-DO', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Calcular métricas adicionales
  const metricasAdicionales = useMemo(() => {
    const hoy = new Date().toISOString().split('T')[0];
    const ticketsHoy = tickets.filter((t) => t.fecha === hoy);
    
    // Jugadores activos hoy (que compraron tickets)
    const jugadoresActivosHoy = new Set(ticketsHoy.map((t) => t.jugadorId)).size;
    
    // Premios por pagar (tickets ganadores sin pagar)
    const ticketsGanadores = tickets.filter((t) => t.estado === 'ganador');
    const premiosPorPagar = ticketsGanadores.reduce((sum, t) => {
      return sum + (t.posiblePremio || 0);
    }, 0);
    
    // Caja actual (simulado: saldo inicial + recargas - premios pagados)
    const saldoInicial = 100000; // Simulado
    const recargasHoy = estadisticas.recargasDia;
    const premiosPagadosHoy = tickets
      .filter((t) => t.estado === 'ganador' && t.fecha === hoy)
      .reduce((sum, t) => sum + (t.posiblePremio || 0), 0);
    const cajaActual = saldoInicial + recargasHoy - premiosPagadosHoy;
    
    return {
      jugadoresActivosHoy,
      premiosPorPagar,
      cajaActual,
    };
  }, [tickets, estadisticas]);

  // Sorteos que cierran pronto (próximos 30 minutos)
  const sorteosCierranPronto = useMemo(() => {
    const ahora = new Date();
    const en30Minutos = new Date(ahora.getTime() + 30 * 60 * 1000);
    
    return mockSorteos.filter((sorteo) => {
      if (!sorteo.activo || !sorteoAplicaHoy(sorteo, ahora)) return false;
      const cierre = fechaHoraCierreSorteo(sorteo, ahora);
      return cierre > ahora && cierre <= en30Minutos;
    });
  }, [mockSorteos]);

  // La lotería/sorteo que cierra primero (la que le queda menos tiempo)
  const proximaEnCerrar = useMemo(() => {
    const ahora = new Date();
    let mejor: { sorteo: Sorteo; cierre: Date; minutosRestantes: number } | null = null;
    mockSorteos.forEach((sorteo) => {
      if (!sorteo.activo || !sorteoAplicaHoy(sorteo, ahora)) return;
      const cierre = fechaHoraCierreSorteo(sorteo, ahora);
      if (cierre <= ahora) return;
      const minutosRestantes = Math.floor((cierre.getTime() - ahora.getTime()) / 60000);
      if (!mejor || minutosRestantes < mejor.minutosRestantes) {
        mejor = { sorteo, cierre, minutosRestantes };
      }
    });
    return mejor;
  }, [mockSorteos]);

  // Top 5 Loterías por ventas hoy
  const topLoterias = useMemo(() => {
    const hoy = new Date().toISOString().split('T')[0];
    const ticketsHoy = tickets.filter((t) => t.fecha === hoy);
    
    const ventasPorLoteria = new Map<string, { nombre: string; color: string; ventas: number; tickets: number }>();
    
    ticketsHoy.forEach((ticket) => {
      ticket.jugadas.forEach((jugada) => {
        const loteria = mockLoterias.find((l) => l.id === jugada.loteriaId);
        if (!loteria) return;
        
        const existente = ventasPorLoteria.get(jugada.loteriaId);
        if (existente) {
          existente.ventas += jugada.monto;
          existente.tickets += 1;
        } else {
          ventasPorLoteria.set(jugada.loteriaId, {
            nombre: loteria.nombre,
            color: loteria.color,
            ventas: jugada.monto,
            tickets: 1,
          });
        }
      });
    });
    
    return Array.from(ventasPorLoteria.values())
      .sort((a, b) => b.ventas - a.ventas)
      .slice(0, 5);
  }, [tickets]);

  // Top 5 Jugadores por ventas hoy
  const topJugadores = useMemo(() => {
    const hoy = new Date().toISOString().split('T')[0];
    const ticketsHoy = tickets.filter((t) => t.fecha === hoy);
    
    const ventasPorJugador = new Map<string, { nombre: string; ventas: number; tickets: number }>();
    
    ticketsHoy.forEach((ticket) => {
      const jugador = jugadores.find((j) => j.id === ticket.jugadorId);
      if (!jugador) return;
      
      const existente = ventasPorJugador.get(ticket.jugadorId);
      if (existente) {
        existente.ventas += ticket.montoTotal;
        existente.tickets += 1;
      } else {
        ventasPorJugador.set(ticket.jugadorId, {
          nombre: jugador.nombre,
          ventas: ticket.montoTotal,
          tickets: 1,
        });
      }
    });
    
    return Array.from(ventasPorJugador.values())
      .sort((a, b) => b.ventas - a.ventas)
      .slice(0, 5);
  }, [tickets, jugadores]);

  // Distribución de tipos de apuesta hoy
  const distribucionTipos = useMemo(() => {
    const hoy = new Date().toISOString().split('T')[0];
    const ticketsHoy = tickets.filter((t) => t.fecha === hoy);
    
    const distribucion = {
      quiniela: { cantidad: 0, ventas: 0 },
      pale: { cantidad: 0, ventas: 0 },
      tripleta: { cantidad: 0, ventas: 0 },
      superpale: { cantidad: 0, ventas: 0 },
    };
    
    ticketsHoy.forEach((ticket) => {
      ticket.jugadas.forEach((jugada) => {
        if (distribucion[jugada.tipoApuesta as keyof typeof distribucion]) {
          distribucion[jugada.tipoApuesta as keyof typeof distribucion].cantidad += 1;
          distribucion[jugada.tipoApuesta as keyof typeof distribucion].ventas += jugada.monto;
        }
      });
    });
    
    return distribucion;
  }, [tickets]);

  // Ventas por hora (últimas 24 horas)
  const ventasPorHora = useMemo(() => {
    const ahora = new Date();
    const ultimas24Horas: Array<{ hora: string; ventas: number; tickets: number }> = [];
    
    for (let i = 23; i >= 0; i--) {
      const hora = new Date(ahora);
      hora.setHours(ahora.getHours() - i, 0, 0, 0);
      const horaStr = hora.toTimeString().slice(0, 5);
      const fechaStr = hora.toISOString().split('T')[0];
      
      const ticketsHora = tickets.filter((t) => {
        const ticketFecha = t.fecha;
        const ticketHora = parseInt(t.hora.split(':')[0]);
        const horaActual = hora.getHours();
        
        return ticketFecha === fechaStr && ticketHora === horaActual;
      });
      
      ultimas24Horas.push({
        hora: horaStr,
        ventas: ticketsHora.reduce((sum, t) => sum + t.montoTotal, 0),
        tickets: ticketsHora.length,
      });
    }
    
    return ultimas24Horas;
  }, [tickets]);

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard Administrativo</h1>
          <p className="text-gray-600 mt-1">{fechaHoy}</p>
        </div>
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
      </div>

      {/* Próxima en cerrar: la lotería/sorteo a la que le queda menos tiempo */}
      {proximaEnCerrar && (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-amber-400 flex items-center justify-center">
              <svg className="w-6 h-6 text-amber-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-bold text-amber-800 uppercase tracking-wide">Próxima en cerrar</p>
              <p className="text-lg font-bold text-gray-900">
                {mockLoterias.find((l) => l.id === proximaEnCerrar.sorteo.loteriaId)?.nombre ?? 'Lotería'} · {proximaEnCerrar.sorteo.nombre}
              </p>
              <p className="text-sm text-amber-800 font-medium">
                Cierra en <span className="font-bold tabular-nums">{proximaEnCerrar.minutosRestantes} min</span>
                {proximaEnCerrar.minutosRestantes <= 30 && (
                  <span className="ml-1 text-amber-700">· ¡Apresúrate!</span>
                )}
              </p>
              <button
                type="button"
                onClick={() => navigate(`/admin/reportes?tipo=numeros&loteriaId=${proximaEnCerrar.sorteo.loteriaId}`)}
                className="text-xs text-amber-700 underline font-medium mt-1 hover:text-amber-900"
              >
                Ver números más jugados en esta lotería →
              </button>
            </div>
          </div>
          <div className="text-right text-sm text-gray-600">
            Cierre a las{' '}
            <span className="font-mono font-bold text-gray-900">
              {proximaEnCerrar.cierre.toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
      )}

      {/* Alertas */}
      {(sorteosCierranPronto.length > 0 || estadisticas.ticketsPendientes > 10) && (
        <div className="space-y-2">
          {sorteosCierranPronto.length > 0 && (
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded">
              <div className="flex items-center">
                <svg className="w-5 h-5 text-yellow-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-yellow-800">
                    {sorteosCierranPronto.length} sorteo{sorteosCierranPronto.length > 1 ? 's' : ''} cierran en menos de 30 minutos
                  </p>
                  <ul className="text-xs text-yellow-700 mt-1 list-disc list-inside">
                    {sorteosCierranPronto.map((sorteo) => {
                      const loteria = mockLoterias.find((l) => l.id === sorteo.loteriaId);
                      return (
                        <li key={sorteo.id}>
                          {loteria?.nombre} - {sorteo.nombre}
                        </li>
                      );
                    })}
                  </ul>
                  <button
                      type="button"
                      onClick={() => navigate(sorteosCierranPronto.length === 1 ? `/admin/reportes?tipo=numeros&loteriaId=${sorteosCierranPronto[0].loteriaId}` : '/admin/reportes?tipo=numeros')}
                      className="text-xs text-yellow-700 underline font-medium mt-1 hover:text-yellow-900"
                    >
                      Ver números más jugados{sorteosCierranPronto.length === 1 ? ` en ${mockLoterias.find((l) => l.id === sorteosCierranPronto[0].loteriaId)?.nombre ?? 'esta lotería'}` : ''} →
                    </button>
                </div>
              </div>
            </div>
          )}
          {estadisticas.ticketsPendientes > 10 && (
            <div className="bg-orange-50 border-l-4 border-orange-400 p-4 rounded">
              <div className="flex items-center">
                <svg className="w-5 h-5 text-orange-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-orange-800">
                    {estadisticas.ticketsPendientes} tickets pendientes de validación
                  </p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
                    <button
                      type="button"
                      onClick={() => navigate('/admin/tickets?estado=pendiente')}
                      className="text-xs text-orange-700 underline font-medium hover:text-orange-900"
                    >
                      Ver y validar ahora
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/admin/reportes?tipo=numeros')}
                      className="text-xs text-orange-700 underline font-medium hover:text-orange-900"
                    >
                      Ver números más jugados
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Métricas Principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatsCard
          title="Ventas del Día"
          value={`$${estadisticas.ventasDia.toFixed(2)}`}
          subtitle={`${estadisticas.ticketsHoy} tickets`}
          color="green"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <AdminStatsCard
          title="Tickets Pendientes"
          value={estadisticas.ticketsPendientes}
          subtitle="Requieren validación"
          color="orange"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          onClick={() => navigate('/admin/tickets?estado=pendiente')}
        />
        <AdminStatsCard
          title="Premios por Pagar"
          value={`$${(metricasAdicionales.premiosPorPagar / 100).toFixed(2)}`}
          subtitle={`${metricasAdicionales.premiosPorPagar.toLocaleString()} pts`}
          color="purple"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <AdminStatsCard
          title="Jugadores Activos Hoy"
          value={metricasAdicionales.jugadoresActivosHoy}
          subtitle={`${estadisticas.totalJugadores} total`}
          color="blue"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          }
          onClick={() => navigate('/admin/usuarios/jugadores')}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatsCard
          title="Caja Actual"
          value={`$${(metricasAdicionales.cajaActual / 100).toFixed(2)}`}
          subtitle={`${metricasAdicionales.cajaActual.toLocaleString()} pts`}
          color="green"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
          }
        />
        <AdminStatsCard
          title="Cajeros Activos"
          value={estadisticas.cajerosActivos}
          subtitle={`${cajeros.length} total`}
          color="blue"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          }
          onClick={() => navigate('/admin/usuarios/cajeros')}
        />
        <AdminStatsCard
          title="Tickets Totales Hoy"
          value={estadisticas.ticketsHoy}
          subtitle={`${(estadisticas.montoTicketsHoy / 100).toFixed(2)} USD`}
          color="green"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          }
          onClick={() => navigate('/admin/tickets')}
        />
        <AdminStatsCard
          title="Recargas del Día"
          value={`$${(estadisticas.recargasDia / 100).toFixed(2)}`}
          subtitle={`${estadisticas.recargasDia.toLocaleString()} pts`}
          color="purple"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          }
        />
      </div>

      {/* Widget Alertas de Riesgo */}
      {tienePermiso('reportes.ver') && (() => {
        const contextoAlertas = { jugadores, cajeros, loterias: mockLoterias };
        const maxApuesta = apuestaIndividualMasAlta(tickets, 'dia', contextoAlertas);
        const maxTicket = ticketMasAlto(tickets, 'dia', contextoAlertas);
        const maxPago = mayorPagoPotencial(tickets, 'dia', contextoAlertas);
        const exposicion = numerosMayorExposicion(tickets, contextoAlertas, UMBRALES_DEFAULT, 1);
        return (
          <div className="card border-l-4 border-l-amber-500">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-semibold text-gray-900">Alertas de Riesgo</h2>
              <button
                onClick={() => navigate('/admin/alertas-riesgo')}
                className="text-sm text-primary-600 hover:text-primary-800 font-medium"
              >
                Ver todas →
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-gray-500 font-medium">Apuesta más alta (día)</div>
                <div className="font-bold text-gray-900 mt-0.5">
                  {maxApuesta ? `$${(maxApuesta.monto / 100).toFixed(2)}` : '—'}
                </div>
              </div>
              <div>
                <div className="text-gray-500 font-medium">Ticket más alto (día)</div>
                <div className="font-bold text-gray-900 mt-0.5">
                  {maxTicket ? `$${(maxTicket.montoTotal / 100).toFixed(2)}` : '—'}
                </div>
              </div>
              <div>
                <div className="text-gray-500 font-medium">Mayor pago potencial</div>
                <div className="font-bold text-gray-900 mt-0.5">
                  {maxPago ? `$${(maxPago.pagoPotencial / 100).toFixed(2)}` : '—'}
                </div>
              </div>
              <div>
                <div className="text-gray-500 font-medium">Número más expuesto</div>
                <div className="font-bold text-gray-900 mt-0.5">
                  {exposicion[0]
                    ? `${exposicion[0].numero} ($${((exposicion[0].exposicionMonto + exposicion[0].exposicionPagoPotencial) / 100).toFixed(2)})`
                    : '—'}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Widget Top Global de Exposición */}
      {tienePermiso('reportes.ver') && (() => {
        const opciones = { periodo: 'dia' as const, loterias: mockLoterias, topN: 20 };
        const topGlobal = getTop20GlobalPorTipo(tickets, opciones);
        const TABS: { id: TipoApuesta; label: string }[] = [
          { id: 'quiniela', label: 'Quiniela' },
          { id: 'pale', label: 'Palé' },
          { id: 'tripleta', label: 'Tripleta' },
          { id: 'superpale', label: 'Super Palé' },
        ];
        return (
          <TopGlobalExposicionWidget
            topGlobal={topGlobal}
            tabs={TABS}
            onVerTodo={() => navigate('/admin/alertas-riesgo')}
          />
        );
      })()}

      {/* Gráficos y Visualizaciones */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ventas por Hora - Últimas 24 horas */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Ventas por Hora - Últimas 24h</h2>
          <div className="space-y-2">
            {ventasPorHora.map((hora, index) => {
              const maxVentas = Math.max(...ventasPorHora.map((h) => h.ventas), 1);
              const porcentaje = (hora.ventas / maxVentas) * 100;
              
              return (
                <div key={index} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-700 font-medium">{hora.hora}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-gray-600">{hora.tickets} tickets</span>
                      <span className="text-gray-900 font-semibold">
                        ${(hora.ventas / 100).toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-primary-600 h-2 rounded-full transition-all"
                      style={{ width: `${porcentaje}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Ventas - Últimos 7 Días */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Ventas - Últimos 7 Días</h2>
          <div className="space-y-3">
            {estadisticas.ventasUltimos7Dias.map((dia, index) => {
              const fechaFormateada = new Date(dia.fecha).toLocaleDateString('es-DO', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              });
              const maxMonto = Math.max(...estadisticas.ventasUltimos7Dias.map((d) => d.monto), 1);
              const porcentaje = (dia.monto / maxMonto) * 100;

              return (
                <div key={index} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-700 font-medium">{fechaFormateada}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-gray-600">{dia.cantidad} tickets</span>
                      <span className="text-gray-900 font-semibold">
                        ${(dia.monto / 100).toFixed(2)} USD
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-primary-600 h-2 rounded-full transition-all"
                      style={{ width: `${porcentaje}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top 5 Loterías y Top 5 Jugadores */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 5 Loterías */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Top 5 Loterías por Ventas (Hoy)</h2>
          {topLoterias.length > 0 ? (
            <div className="space-y-3">
              {topLoterias.map((loteria, index) => {
                const totalVentas = topLoterias.reduce((sum, l) => sum + l.ventas, 0);
                const porcentaje = totalVentas > 0 ? (loteria.ventas / totalVentas) * 100 : 0;
                
                return (
                  <div key={index} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-4 h-4 rounded"
                          style={{ backgroundColor: loteria.color }}
                        />
                        <span className="text-gray-700 font-medium">{loteria.nombre}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-gray-600">{loteria.tickets} tickets</span>
                        <span className="text-gray-900 font-semibold">
                          ${(loteria.ventas / 100).toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="h-2 rounded-full"
                        style={{
                          width: `${porcentaje}%`,
                          backgroundColor: loteria.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No hay ventas hoy</p>
          )}
        </div>

        {/* Top 5 Jugadores */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Top 5 Jugadores por Ventas (Hoy)</h2>
          {topJugadores.length > 0 ? (
            <div className="space-y-3">
              {topJugadores.map((jugador, index) => {
                const totalVentas = topJugadores.reduce((sum, j) => sum + j.ventas, 0);
                const porcentaje = totalVentas > 0 ? (jugador.ventas / totalVentas) * 100 : 0;
                
                return (
                  <div key={index} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-700 font-medium">
                        {index + 1}. {jugador.nombre}
                      </span>
                      <div className="flex items-center gap-4">
                        <span className="text-gray-600">{jugador.tickets} tickets</span>
                        <span className="text-gray-900 font-semibold">
                          ${(jugador.ventas / 100).toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all"
                        style={{ width: `${porcentaje}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No hay ventas hoy</p>
          )}
        </div>
      </div>

      {/* Distribución de Tipos de Apuesta */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Distribución de Tipos de Apuesta (Hoy)</h2>
        <p className="text-sm text-gray-500 mb-3">Haz clic en un tipo para ver los tickets de hoy de esa jugada.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { tipo: 'quiniela', label: 'Quiniela', color: 'blue' },
            { tipo: 'pale', label: 'Palé', color: 'green' },
            { tipo: 'tripleta', label: 'Tripleta', color: 'purple' },
            { tipo: 'superpale', label: 'Super Palé', color: 'orange' },
          ].map((item) => {
            const datos = distribucionTipos[item.tipo as keyof typeof distribucionTipos];
            const totalVentas = Object.values(distribucionTipos).reduce((sum, d) => sum + d.ventas, 0);
            const porcentaje = totalVentas > 0 ? (datos.ventas / totalVentas) * 100 : 0;
            
            return (
              <button
                key={item.tipo}
                type="button"
                onClick={() => navigate(`/admin/tickets?tipoApuesta=${item.tipo}&fecha=hoy`)}
                className="bg-gray-50 rounded-lg p-4 border border-gray-200 text-left hover:border-primary-400 hover:bg-primary-50/50 hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              >
                <div className="text-sm text-gray-600 font-medium mb-1">{item.label}</div>
                <div className="text-2xl font-bold text-gray-900 mb-1">
                  {datos.cantidad}
                </div>
                <div className="text-xs text-gray-500 mb-2">
                  ${(datos.ventas / 100).toFixed(2)} ({porcentaje.toFixed(1)}%)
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
                <div className="text-xs text-primary-600 font-medium mt-2">Ver tickets →</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Acciones Rápidas */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Acciones Rápidas</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {tienePermiso('ventas.crear') && (
            <button
              onClick={() => navigate('/admin/ventas/nueva')}
              className="card hover:shadow-lg transition-shadow text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center group-hover:bg-green-200 transition-colors">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Nueva Venta</h3>
                  <p className="text-sm text-gray-600 mt-1">Crear ticket nuevo</p>
                </div>
              </div>
            </button>
          )}

          {tienePermiso('tickets.validar') && (
            <button
              onClick={() => navigate('/admin/tickets?estado=pendiente')}
              className="card hover:shadow-lg transition-shadow text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center group-hover:bg-orange-200 transition-colors">
                  <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Validar Tickets</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {estadisticas.ticketsPendientes} pendientes
                  </p>
                </div>
              </div>
            </button>
          )}

          {tienePermiso('usuarios.crear') && (
            <button
              onClick={() => navigate('/admin/usuarios/jugadores/nuevo')}
              className="card hover:shadow-lg transition-shadow text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Crear Jugador</h3>
                  <p className="text-sm text-gray-600 mt-1">Registrar nuevo jugador</p>
                </div>
              </div>
            </button>
          )}

          {tienePermiso('reportes.ver') && (
            <button
              onClick={() => navigate('/admin/reportes')}
              className="card hover:shadow-lg transition-shadow text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                  <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Generar Reporte</h3>
                  <p className="text-sm text-gray-600 mt-1">Reporte del día</p>
                </div>
              </div>
            </button>
          )}

          <button
            onClick={handleBorrarTodosLosDatos}
            className="card hover:shadow-lg transition-shadow text-left group border border-red-200 bg-red-50/50"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center group-hover:bg-red-200 transition-colors">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Borrar todos los datos</h3>
                <p className="text-sm text-red-600 mt-1">Elimina tickets, jugadores, cajeros y sesiones. Recarga.</p>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
