import { useState, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { AuditLog } from '../../types';

export default function AdminAuditoriaMejorado() {
  const { auditLogs } = useAdminData();
  const { tienePermiso } = useAdminAuth();

  const [filtros, setFiltros] = useState({
    usuarioId: '',
    usuarioTipo: '' as '' | 'admin' | 'cajero' | 'jugador',
    accion: '',
    entidadTipo: '',
    fechaDesde: '',
    fechaHasta: '',
    busqueda: '',
  });

  // Filtrar logs
  const logsFiltrados = useMemo(() => {
    let resultado = [...auditLogs];

    if (filtros.usuarioId) {
      resultado = resultado.filter((log) => log.usuarioId === filtros.usuarioId);
    }

    if (filtros.usuarioTipo) {
      resultado = resultado.filter((log) => log.usuarioTipo === filtros.usuarioTipo);
    }

    if (filtros.accion) {
      resultado = resultado.filter((log) =>
        log.accion.toLowerCase().includes(filtros.accion.toLowerCase())
      );
    }

    if (filtros.entidadTipo) {
      resultado = resultado.filter((log) => log.entidadTipo === filtros.entidadTipo);
    }

    if (filtros.fechaDesde) {
      resultado = resultado.filter((log) => log.fecha >= filtros.fechaDesde);
    }

    if (filtros.fechaHasta) {
      resultado = resultado.filter((log) => log.fecha <= filtros.fechaHasta);
    }

    if (filtros.busqueda) {
      const busqueda = filtros.busqueda.toLowerCase();
      resultado = resultado.filter(
        (log) =>
          log.accion.toLowerCase().includes(busqueda) ||
          log.entidadTipo.toLowerCase().includes(busqueda) ||
          (log.entidadId && log.entidadId.toLowerCase().includes(busqueda))
      );
    }

    // Ordenar por fecha más reciente primero
    resultado.sort((a, b) => {
      const fechaA = new Date(`${a.fecha} ${a.hora}`).getTime();
      const fechaB = new Date(`${b.fecha} ${b.hora}`).getTime();
      return fechaB - fechaA;
    });

    return resultado;
  }, [auditLogs, filtros]);

  // Estadísticas de auditoría
  const estadisticasAuditoria = useMemo(() => {
    const hoy = new Date().toISOString().split('T')[0];
    return {
      total: auditLogs.length,
      hoy: auditLogs.filter((log) => log.fecha === hoy).length,
      porTipoUsuario: {
        admin: auditLogs.filter((log) => log.usuarioTipo === 'admin').length,
        cajero: auditLogs.filter((log) => log.usuarioTipo === 'cajero').length,
        jugador: auditLogs.filter((log) => log.usuarioTipo === 'jugador').length,
      },
    };
  }, [auditLogs]);

  // Exportar logs
  const exportarLogs = () => {
    const headers = ['Fecha', 'Hora', 'Usuario', 'Tipo Usuario', 'Acción', 'Entidad', 'ID Entidad', 'IP'];
    const rows = logsFiltrados.map((log) => [
      log.fecha,
      log.hora,
      log.usuarioId,
      log.usuarioTipo,
      log.accion,
      log.entidadTipo,
      log.entidadId || 'N/A',
      log.ipAddress || 'N/A',
    ]);

    const csvContent = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `auditoria_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!tienePermiso('auditoria.ver')) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <p className="text-red-600 font-medium">No tiene permisos para ver la auditoría</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Auditoría del Sistema</h1>
          <p className="text-gray-600 mt-1">Registro completo de todas las acciones del sistema</p>
        </div>
        <button onClick={exportarLogs} className="btn-secondary flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Exportar CSV
        </button>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card bg-blue-50 border-blue-200">
          <div className="text-sm text-blue-600 font-medium">Total de Eventos</div>
          <div className="text-2xl font-bold text-blue-900 mt-1">{estadisticasAuditoria.total}</div>
        </div>
        <div className="card bg-green-50 border-green-200">
          <div className="text-sm text-green-600 font-medium">Eventos Hoy</div>
          <div className="text-2xl font-bold text-green-900 mt-1">{estadisticasAuditoria.hoy}</div>
        </div>
        <div className="card bg-purple-50 border-purple-200">
          <div className="text-sm text-purple-600 font-medium">Por Admins</div>
          <div className="text-2xl font-bold text-purple-900 mt-1">
            {estadisticasAuditoria.porTipoUsuario.admin}
          </div>
        </div>
        <div className="card bg-orange-50 border-orange-200">
          <div className="text-sm text-orange-600 font-medium">Por Cajeros</div>
          <div className="text-2xl font-bold text-orange-900 mt-1">
            {estadisticasAuditoria.porTipoUsuario.cajero}
          </div>
        </div>
      </div>

      {/* Filtros Avanzados */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Filtros de Búsqueda</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Buscar</label>
            <input
              type="text"
              value={filtros.busqueda}
              onChange={(e) => setFiltros({ ...filtros, busqueda: e.target.value })}
              placeholder="Acción, entidad, ID..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Usuario</label>
            <select
              value={filtros.usuarioTipo}
              onChange={(e) => setFiltros({ ...filtros, usuarioTipo: e.target.value as any })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Todos</option>
              <option value="admin">Admin</option>
              <option value="cajero">Cajero</option>
              <option value="jugador">Jugador</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Entidad</label>
            <select
              value={filtros.entidadTipo}
              onChange={(e) => setFiltros({ ...filtros, entidadTipo: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Todas</option>
              <option value="ticket">Ticket</option>
              <option value="jugador">Jugador</option>
              <option value="cajero">Cajero</option>
              <option value="loteria">Lotería</option>
              <option value="sorteo">Sorteo</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Acción</label>
            <input
              type="text"
              value={filtros.accion}
              onChange={(e) => setFiltros({ ...filtros, accion: e.target.value })}
              placeholder="crear, editar, eliminar..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Fecha Desde</label>
            <input
              type="date"
              value={filtros.fechaDesde}
              onChange={(e) => setFiltros({ ...filtros, fechaDesde: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Fecha Hasta</label>
            <input
              type="date"
              value={filtros.fechaHasta}
              onChange={(e) => setFiltros({ ...filtros, fechaHasta: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            onClick={() => {
              setFiltros({
                usuarioId: '',
                usuarioTipo: '',
                accion: '',
                entidadTipo: '',
                fechaDesde: '',
                fechaHasta: '',
                busqueda: '',
              });
            }}
            className="btn-secondary"
          >
            Limpiar Filtros
          </button>
        </div>
      </div>

      {/* Tabla de Logs */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha/Hora</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usuario</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Acción</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Entidad</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID Entidad</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">IP</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Detalles</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {logsFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                    No hay eventos que coincidan con los filtros
                  </td>
                </tr>
              ) : (
                logsFiltrados.map((log) => {
                  const tiposUsuario: Record<string, { bg: string; text: string }> = {
                    admin: { bg: 'bg-purple-100', text: 'text-purple-800' },
                    cajero: { bg: 'bg-blue-100', text: 'text-blue-800' },
                    jugador: { bg: 'bg-green-100', text: 'text-green-800' },
                  };
                  const tipoUsuario = tiposUsuario[log.usuarioTipo] || { bg: 'bg-gray-100', text: 'text-gray-800' };

                  return (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(log.fecha).toLocaleDateString('es-DO')}
                        <br />
                        <span className="text-gray-500">{log.hora}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{log.usuarioId}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-block px-2 py-1 text-xs rounded-full ${tipoUsuario.bg} ${tipoUsuario.text}`}>
                          {log.usuarioTipo}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">
                        {log.accion.replace(/_/g, ' ')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">
                        {log.entidadTipo}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {log.entidadId || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {log.ipAddress || 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {log.cambiosNuevos && (
                          <button
                            onClick={() => {
                              alert(JSON.stringify(log.cambiosNuevos, null, 2));
                            }}
                            className="text-primary-600 hover:text-primary-800"
                          >
                            Ver cambios
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
