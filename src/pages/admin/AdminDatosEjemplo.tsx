import { useState, useEffect, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { validarNumerosTickets } from '../../utils/validarJugadasEjemplo';

// Función para verificar y regenerar datos si están vacíos
const verificarYRegenerarDatos = () => {
  const cajeros = localStorage.getItem('admin_cajeros');
  const jugadores = localStorage.getItem('admin_jugadores');
  
  const cajerosVacios = !cajeros || (JSON.parse(cajeros) || []).length === 0;
  const jugadoresVacios = !jugadores || (JSON.parse(jugadores) || []).length === 0;
  
  if (cajerosVacios || jugadoresVacios) {
    // Limpiar datos vacíos
    if (cajerosVacios) localStorage.removeItem('admin_cajeros');
    if (jugadoresVacios) localStorage.removeItem('admin_jugadores');
    localStorage.removeItem('admin_tickets');
    localStorage.removeItem('admin_movimientos');
    localStorage.removeItem('admin_audit_logs');
    
    // Recargar página para que se regeneren
    return true;
  }
  return false;
};

export default function AdminDatosEjemplo() {
  const { jugadores, cajeros, tickets, movimientos } = useAdminData();
  const { tieneRol } = useAdminAuth();
  const [mostrarDatos, setMostrarDatos] = useState(false);
  const validacion = useMemo(() => validarNumerosTickets(tickets), [tickets]);
  
  useEffect(() => {
    // Verificar al cargar si los datos están vacíos
    if (verificarYRegenerarDatos()) {
      alert('Se detectaron datos vacíos. Recargando para generar datos de ejemplo...');
      window.location.reload();
    }
  }, []);

  if (!tieneRol('super_admin')) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <p className="text-red-600 font-medium">Solo el Super Administrador puede gestionar datos de ejemplo</p>
        </div>
      </div>
    );
  }

  const limpiarDatos = () => {
    if (confirm('¿Está seguro de limpiar todos los datos de ejemplo? Esto eliminará todos los datos guardados.')) {
      // Auditar la acción antes de limpiar (se guarda en admin_audit_logs y se mantiene)
      const ahora = new Date();
      const fecha = ahora.toISOString().split('T')[0];
      const hora = ahora.toTimeString().split(' ')[0].substring(0, 5);
      const entradaAuditoria = {
        id: `audit-limpieza-${Date.now()}`,
        usuarioId: 'admin',
        usuarioTipo: 'admin' as const,
        accion: 'datos_ejemplo_limpiados',
        entidadTipo: 'datos_ejemplo',
        cambiosNuevos: { accion: 'Todos los datos de ejemplo fueron limpiados por el administrador' },
        fecha,
        hora,
      };
      try {
        const logsRaw = localStorage.getItem('admin_audit_logs');
        const logs = logsRaw ? JSON.parse(logsRaw) : [];
        logs.unshift(entradaAuditoria);
        localStorage.setItem('admin_audit_logs', JSON.stringify(logs));
      } catch (_) {
        localStorage.setItem('admin_audit_logs', JSON.stringify([entradaAuditoria]));
      }

      localStorage.removeItem('admin_jugadores');
      localStorage.removeItem('admin_cajeros');
      localStorage.removeItem('admin_tickets');
      localStorage.removeItem('admin_movimientos');
      localStorage.removeItem('tickets_sistema');
      localStorage.removeItem('credenciales_jugadores');
      localStorage.removeItem('credenciales_cajeros');
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('tickets_') || key.startsWith('movimientos_'))) {
          localStorage.removeItem(key);
        }
      }
      
      alert('Datos limpiados. Recarga la página para ver los datos de ejemplo nuevamente.');
      window.location.reload();
    }
  };

  const regenerarDatos = () => {
    if (confirm('¿Regenerar datos de ejemplo? Esto reemplazará los datos actuales con nuevos datos aleatorios.')) {
      limpiarDatos();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Datos de Ejemplo</h1>
          <p className="text-gray-600 mt-1">Información para probar la aplicación. Se auditan todos los números generados y se valida que sean correctos.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setMostrarDatos(!mostrarDatos)}
            className="btn-primary"
          >
            {mostrarDatos ? 'Ocultar' : 'Mostrar'} Datos
          </button>
          <button onClick={regenerarDatos} className="btn-secondary">
            Regenerar Datos
          </button>
          <button onClick={limpiarDatos} className="btn-secondary text-red-600">
            Limpiar Todos los Datos
          </button>
        </div>
      </div>

      {mostrarDatos && (
        <div className="space-y-6">
          {/* Validación de números generados */}
          <div className={`card border-2 ${validacion.valido ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">✓ Auditoría de números generados</h2>
            <p className="text-sm text-gray-700 mb-2">{validacion.resumen}</p>
            {validacion.valido ? (
              <p className="text-emerald-700 font-medium">Todos los números generados son correctos (quiniela 1 número 00-99, palé/super palé 2 números, tripleta 3 números).</p>
            ) : (
              <div className="mt-2">
                <p className="text-amber-800 font-medium mb-1">Se encontraron jugadas con formato inválido:</p>
                <ul className="text-sm text-amber-900 list-disc list-inside space-y-0.5 max-h-40 overflow-y-auto">
                  {validacion.errores.slice(0, 20).map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                  {validacion.errores.length > 20 && (
                    <li>... y {validacion.errores.length - 20} más</li>
                  )}
                </ul>
              </div>
            )}
            <p className="text-xs text-gray-500 mt-2">Cada generación o regeneración queda registrada en Auditoría (acción «datos_ejemplo_generados»).</p>
          </div>

          {/* Credenciales de Acceso */}
          <div className="card bg-blue-50 border-blue-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">🔐 Credenciales de Acceso</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Panel Admin</h3>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Usuario:</span> admin | superadmin | supervisor | auditor
                  </div>
                  <div>
                    <span className="font-medium">Contraseña:</span> admin123 (cualquiera funciona)
                  </div>
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Jugadores (500)</h3>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Contraseña:</span> 123456 (para todos)
                  </div>
                  <div className="text-xs text-gray-600 mt-2">
                    Usuarios generados automáticamente: juanperez1, mariagonzalez2, etc.
                  </div>
                  <div className="text-xs text-gray-600 mt-1">
                    Hay {jugadores.filter((j) => j.estado === 'activo').length} activos y {jugadores.filter((j) => j.estado === 'bloqueado').length} bloqueados
                  </div>
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Cajeros (20)</h3>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Contraseña:</span> cajero123 (para todos)
                  </div>
                  <div className="text-xs text-gray-600 mt-2">
                    Usuarios: cajero1, cajero2, cajero3... cajero20
                  </div>
                  <div className="text-xs text-gray-600 mt-1">
                    Roles: {cajeros.filter((c) => c.rol === 'cajero').length} cajeros, {cajeros.filter((c) => c.rol === 'supervisor').length} supervisores, {cajeros.filter((c) => c.rol === 'admin').length} admins
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Resumen de Datos */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="card bg-green-50 border-green-200">
              <div className="text-sm text-green-600 font-medium">Jugadores</div>
              <div className="text-2xl font-bold text-green-900 mt-1">{jugadores.length}</div>
              <div className="text-xs text-green-700 mt-1">
                {jugadores.filter((j) => j.estado === 'activo').length} activos
              </div>
            </div>
            <div className="card bg-blue-50 border-blue-200">
              <div className="text-sm text-blue-600 font-medium">Cajeros</div>
              <div className="text-2xl font-bold text-blue-900 mt-1">{cajeros.length}</div>
              <div className="text-xs text-blue-700 mt-1">
                {cajeros.filter((c) => c.estado === 'activo').length} activos
              </div>
            </div>
            <div className="card bg-purple-50 border-purple-200">
              <div className="text-sm text-purple-600 font-medium">Tickets</div>
              <div className="text-2xl font-bold text-purple-900 mt-1">{tickets.length}</div>
              <div className="text-xs text-purple-700 mt-1">
                {tickets.filter((t) => t.estado === 'pendiente').length} pendientes
              </div>
            </div>
            <div className="card bg-orange-50 border-orange-200">
              <div className="text-sm text-orange-600 font-medium">Movimientos</div>
              <div className="text-2xl font-bold text-orange-900 mt-1">{movimientos.length}</div>
            </div>
          </div>

          {/* Lista de Jugadores (primeros 20) */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">👥 Jugadores de Ejemplo ({jugadores.length} total)</h2>
            <p className="text-sm text-gray-600 mb-4">
              Mostrando los primeros 20 jugadores. Usa los filtros en la página de Jugadores para buscar.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usuario</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Teléfono</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Saldo</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cajero</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {jugadores.slice(0, 20).map((jugador) => (
                    <tr key={jugador.id}>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{jugador.usuario}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{jugador.nombre}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{jugador.telefono}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                        ${(jugador.saldo / 100).toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-1 text-xs rounded-full ${
                            jugador.estado === 'activo'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {jugador.estado}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {jugador.cajeroId || 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {jugadores.length > 20 && (
              <div className="mt-4 text-center text-sm text-gray-600">
                ... y {jugadores.length - 20} jugadores más. Ve a "Jugadores" para ver todos.
              </div>
            )}
          </div>

          {/* Lista de Cajeros */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">💼 Cajeros de Ejemplo ({cajeros.length} total)</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usuario</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rol</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Comisión</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {cajeros.map((cajero) => (
                    <tr key={cajero.id}>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{cajero.usuario}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{cajero.nombre}</td>
                      <td className="px-4 py-3">
                        <span className="inline-block px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800 capitalize">
                          {cajero.rol}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {cajero.porcentajeComision}% (${((cajero.comisionAcumulada ?? 0) / 100).toFixed(2)})
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-1 text-xs rounded-full ${
                            cajero.estado === 'activo'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {cajero.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tickets de Ejemplo */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">🎫 Tickets de Ejemplo</h2>
            <div className="space-y-2">
              <div className="text-sm text-gray-600 mb-3">
                Hay {tickets.length} tickets con diferentes estados para probar:
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <div className="bg-yellow-50 rounded-lg p-3 border border-yellow-200">
                  <div className="text-sm text-yellow-600 font-medium">Pendientes</div>
                  <div className="text-xl font-bold text-yellow-900">
                    {tickets.filter((t) => t.estado === 'pendiente').length}
                  </div>
                </div>
                <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                  <div className="text-sm text-green-600 font-medium">Ganadores</div>
                  <div className="text-xl font-bold text-green-900">
                    {tickets.filter((t) => t.estado === 'ganador').length}
                  </div>
                </div>
                <div className="bg-red-50 rounded-lg p-3 border border-red-200">
                  <div className="text-sm text-red-600 font-medium">Perdedores</div>
                  <div className="text-xl font-bold text-red-900">
                    {tickets.filter((t) => t.estado === 'perdedor').length}
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                  <div className="text-sm text-gray-600 font-medium">Cancelados</div>
                  <div className="text-xl font-bold text-gray-900">
                    {tickets.filter((t) => t.estado === 'cancelado').length}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Guía de Uso */}
          <div className="card bg-gradient-to-r from-primary-50 to-blue-50 border-primary-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">📖 Guía Rápida</h2>
            <div className="space-y-3 text-sm text-gray-700">
              <div>
                <strong>1. Iniciar Sesión:</strong> Usa admin/admin123 para acceder al panel
              </div>
              <div>
                <strong>2. Crear Nueva Venta:</strong> Ve a "Nueva Venta" y crea tickets para los jugadores
              </div>
              <div>
                <strong>3. Gestionar Jugadores:</strong> Ve a "Jugadores" para ver detalles, ajustar saldos, bloquear/desbloquear
              </div>
              <div>
                <strong>4. Validar Premios:</strong> Ve a "Tickets" → "Validación de Premios" para marcar tickets como ganadores
              </div>
              <div>
                <strong>5. Ver Reportes:</strong> Ve a "Reportes" para ver estadísticas y análisis
              </div>
              <div>
                <strong>6. Conciliación:</strong> Ve a "Financiero" → "Conciliación Diaria" para verificar saldos
              </div>
              <div>
                <strong>7. Auditoría:</strong> Ve a "Auditoría" para ver todos los cambios realizados
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
