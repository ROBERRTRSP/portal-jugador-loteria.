# EJEMPLOS DE CÓDIGO - PANEL DE ADMINISTRACIÓN

Este documento contiene ejemplos de código para las partes clave del panel de administración.

## 1. AdminAuthContext.tsx

```typescript
import React, { createContext, useContext, useState, useEffect } from 'react';

type RolAdmin = 'super_admin' | 'admin' | 'supervisor' | 'auditor';
type TipoPermiso = 
  | 'usuarios.crear'
  | 'usuarios.editar'
  | 'usuarios.eliminar'
  | 'usuarios.bloquear'
  | 'loterias.crear'
  | 'loterias.editar'
  | 'tickets.ver'
  | 'tickets.cancelar'
  | 'reportes.ver'
  | 'configuracion.editar'
  | 'auditoria.ver';

interface Admin {
  id: string;
  nombre: string;
  usuario: string;
  email: string;
  rol: RolAdmin;
  estado: 'activo' | 'inactivo';
  permisos: TipoPermiso[];
  fechaCreacion: string;
  ultimoAcceso?: string;
}

interface AdminAuthContextType {
  admin: Admin | null;
  login: (usuario: string, contraseña: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  tienePermiso: (permiso: TipoPermiso) => boolean;
  tieneRol: (rol: RolAdmin) => boolean;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth debe usarse dentro de AdminAuthProvider');
  }
  return context;
};

// Matriz de permisos por rol
const permisosPorRol: Record<RolAdmin, TipoPermiso[]> = {
  super_admin: [
    'usuarios.crear', 'usuarios.editar', 'usuarios.eliminar', 'usuarios.bloquear',
    'loterias.crear', 'loterias.editar',
    'tickets.ver', 'tickets.cancelar',
    'reportes.ver',
    'configuracion.editar',
    'auditoria.ver',
  ],
  admin: [
    'usuarios.crear', 'usuarios.editar', 'usuarios.bloquear',
    'loterias.crear', 'loterias.editar',
    'tickets.ver', 'tickets.cancelar',
    'reportes.ver',
    'configuracion.editar',
    'auditoria.ver',
  ],
  supervisor: [
    'usuarios.editar', 'usuarios.bloquear',
    'tickets.ver', 'tickets.cancelar',
    'reportes.ver',
    'auditoria.ver',
  ],
  auditor: [
    'tickets.ver',
    'reportes.ver',
    'auditoria.ver',
  ],
};

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<Admin | null>(null);

  useEffect(() => {
    // Verificar si hay sesión guardada
    const savedAdmin = localStorage.getItem('admin');
    if (savedAdmin) {
      setAdmin(JSON.parse(savedAdmin));
    }
  }, []);

  const login = async (usuario: string, contraseña: string): Promise<boolean> => {
    // TODO: Conectar con backend real
    // Por ahora, simulación de login
    if (usuario && contraseña) {
      const adminMock: Admin = {
        id: 'admin-1',
        nombre: 'Administrador Principal',
        usuario: usuario,
        email: 'admin@loteria.com',
        rol: 'super_admin',
        estado: 'activo',
        permisos: permisosPorRol['super_admin'],
        fechaCreacion: '2024-01-01',
        ultimoAcceso: new Date().toISOString(),
      };
      setAdmin(adminMock);
      localStorage.setItem('admin', JSON.stringify(adminMock));
      return true;
    }
    return false;
  };

  const logout = () => {
    setAdmin(null);
    localStorage.removeItem('admin');
  };

  const tienePermiso = (permiso: TipoPermiso): boolean => {
    if (!admin) return false;
    return admin.permisos.includes(permiso);
  };

  const tieneRol = (rol: RolAdmin): boolean => {
    if (!admin) return false;
    return admin.rol === rol;
  };

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        login,
        logout,
        isAuthenticated: !!admin,
        tienePermiso,
        tieneRol,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};
```

## 2. AdminLayout.tsx

```typescript
import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminHeader from '../components/admin/AdminHeader';

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <AdminSidebar 
        isOpen={sidebarOpen} 
        onToggle={() => setSidebarOpen(!sidebarOpen)} 
      />

      {/* Main Content */}
      <div className={`transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-16'}`}>
        {/* Header */}
        <AdminHeader 
          admin={admin} 
          onLogout={handleLogout}
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
        />

        {/* Page Content */}
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
```

## 3. AdminDashboard.tsx

```typescript
import { useAdminData } from '../context/AdminDataContext';
import AdminStatsCard from '../components/admin/AdminStatsCard';
import SalesChart from '../components/admin/charts/SalesChart';

export default function AdminDashboard() {
  const { obtenerEstadisticas } = useAdminData();
  const estadisticas = obtenerEstadisticas();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard Administrativo</h1>
        <p className="text-gray-600 mt-1">
          {new Date().toLocaleDateString('es-DO', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </p>
      </div>

      {/* Métricas Principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatsCard
          title="Jugadores Activos"
          value={estadisticas.jugadoresActivos}
          subtitle={`${estadisticas.jugadoresBloqueados} bloqueados`}
          icon="users"
          color="blue"
        />
        <AdminStatsCard
          title="Tickets Hoy"
          value={estadisticas.ticketsHoy}
          subtitle={`${estadisticas.montoTicketsHoy.toLocaleString()} pts`}
          icon="ticket"
          color="green"
        />
        <AdminStatsCard
          title="Ventas del Día"
          value={`$${estadisticas.ventasDia.toFixed(2)}`}
          subtitle={`${estadisticas.recargasDia.toLocaleString()} pts en recargas`}
          icon="dollar"
          color="purple"
        />
        <AdminStatsCard
          title="Tickets Pendientes"
          value={estadisticas.ticketsPendientes}
          subtitle="Requieren validación"
          icon="clock"
          color="orange"
        />
      </div>

      {/* Gráfico de Ventas */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          Ventas - Últimos 7 Días
        </h2>
        <SalesChart data={estadisticas.ventasUltimos7Dias} />
      </div>

      {/* Acciones Rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button className="card hover:shadow-lg transition-shadow text-left">
          <h3 className="font-semibold text-gray-900">Validar Tickets</h3>
          <p className="text-sm text-gray-600 mt-1">
            {estadisticas.ticketsPendientes} tickets pendientes
          </p>
        </button>
        <button className="card hover:shadow-lg transition-shadow text-left">
          <h3 className="font-semibold text-gray-900">Crear Jugador</h3>
          <p className="text-sm text-gray-600 mt-1">Registrar nuevo jugador</p>
        </button>
        <button className="card hover:shadow-lg transition-shadow text-left">
          <h3 className="font-semibold text-gray-900">Generar Reporte</h3>
          <p className="text-sm text-gray-600 mt-1">Reporte del día</p>
        </button>
      </div>
    </div>
  );
}
```

## 4. AdminJugadores.tsx

```typescript
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminData } from '../context/AdminDataContext';
import { useAdminAuth } from '../context/AdminAuthContext';
import AdminTable from '../components/admin/AdminTable';
import AdminFilters from '../components/admin/AdminFilters';

export default function AdminJugadores() {
  const navigate = useNavigate();
  const { obtenerJugadores, bloquearJugador } = useAdminData();
  const { tienePermiso } = useAdminAuth();
  
  const [filtros, setFiltros] = useState({
    estado: 'todos',
    banca: 'todas',
    busqueda: '',
  });

  const jugadores = obtenerJugadores(filtros);

  const columnas = [
    { key: 'nombre', label: 'Nombre', sortable: true },
    { key: 'usuario', label: 'Usuario', sortable: true },
    { key: 'telefono', label: 'Teléfono' },
    { key: 'saldo', label: 'Saldo', sortable: true },
    { key: 'estado', label: 'Estado', sortable: true },
    { key: 'acciones', label: 'Acciones' },
  ];

  const handleBloquear = async (id: string) => {
    if (!tienePermiso('usuarios.bloquear')) {
      alert('No tienes permiso para bloquear jugadores');
      return;
    }
    
    const razon = prompt('Razón del bloqueo:');
    if (razon) {
      await bloquearJugador(id, razon);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestión de Jugadores</h1>
          <p className="text-gray-600 mt-1">Administra todos los jugadores del sistema</p>
        </div>
        {tienePermiso('usuarios.crear') && (
          <button
            onClick={() => navigate('/admin/usuarios/jugadores/nuevo')}
            className="btn-primary"
          >
            Crear Jugador
          </button>
        )}
      </div>

      <AdminFilters
        filtros={filtros}
        onChange={setFiltros}
        opciones={{
          estado: [
            { value: 'todos', label: 'Todos' },
            { value: 'activo', label: 'Activos' },
            { value: 'bloqueado', label: 'Bloqueados' },
          ],
          banca: [
            { value: 'todas', label: 'Todas' },
            // ... opciones de bancas
          ],
        }}
      />

      <AdminTable
        columnas={columnas}
        datos={jugadores}
        onRowClick={(jugador) => navigate(`/admin/usuarios/jugadores/${jugador.id}`)}
        acciones={[
          {
            label: 'Ver',
            onClick: (jugador) => navigate(`/admin/usuarios/jugadores/${jugador.id}`),
          },
          {
            label: 'Editar',
            onClick: (jugador) => navigate(`/admin/usuarios/jugadores/${jugador.id}/editar`),
            requierePermiso: 'usuarios.editar',
          },
          {
            label: 'Bloquear',
            onClick: handleBloquear,
            requierePermiso: 'usuarios.bloquear',
            condicion: (jugador) => jugador.estado === 'activo',
          },
        ]}
      />
    </div>
  );
}
```

## 5. AdminTable.tsx (Componente Reutilizable)

```typescript
import { useState } from 'react';
import { useAdminAuth } from '../context/AdminAuthContext';

interface Columna {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: any, row: any) => React.ReactNode;
}

interface Accion {
  label: string;
  onClick: (row: any) => void;
  requierePermiso?: string;
  condicion?: (row: any) => boolean;
}

interface AdminTableProps {
  columnas: Columna[];
  datos: any[];
  onRowClick?: (row: any) => void;
  acciones?: Accion[];
  paginacion?: boolean;
  itemsPorPagina?: number;
}

export default function AdminTable({
  columnas,
  datos,
  onRowClick,
  acciones = [],
  paginacion = true,
  itemsPorPagina = 10,
}: AdminTableProps) {
  const { tienePermiso } = useAdminAuth();
  const [paginaActual, setPaginaActual] = useState(1);
  const [ordenamiento, setOrdenamiento] = useState<{
    columna: string;
    direccion: 'asc' | 'desc';
  } | null>(null);

  // Ordenamiento
  const datosOrdenados = ordenamiento
    ? [...datos].sort((a, b) => {
        const aVal = a[ordenamiento.columna];
        const bVal = b[ordenamiento.columna];
        const comparacion = aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
        return ordenamiento.direccion === 'asc' ? comparacion : -comparacion;
      })
    : datos;

  // Paginación
  const inicio = (paginaActual - 1) * itemsPorPagina;
  const fin = inicio + itemsPorPagina;
  const datosPagina = paginacion ? datosOrdenados.slice(inicio, fin) : datosOrdenados;
  const totalPaginas = Math.ceil(datosOrdenados.length / itemsPorPagina);

  const handleSort = (columna: string) => {
    const columnaObj = columnas.find((c) => c.key === columna);
    if (!columnaObj?.sortable) return;

    setOrdenamiento((prev) => {
      if (prev?.columna === columna) {
        return {
          columna,
          direccion: prev.direccion === 'asc' ? 'desc' : 'asc',
        };
      }
      return { columna, direccion: 'asc' };
    });
  };

  const renderCell = (columna: Columna, row: any) => {
    if (columna.render) {
      return columna.render(row[columna.key], row);
    }
    return row[columna.key];
  };

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              {columnas.map((columna) => (
                <th
                  key={columna.key}
                  onClick={() => columna.sortable && handleSort(columna.key)}
                  className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
                    columna.sortable ? 'cursor-pointer hover:bg-gray-100' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {columna.label}
                    {columna.sortable && ordenamiento?.columna === columna.key && (
                      <span>{ordenamiento.direccion === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {datosPagina.map((row, index) => (
              <tr
                key={row.id || index}
                onClick={() => onRowClick?.(row)}
                className={onRowClick ? 'cursor-pointer hover:bg-gray-50' : ''}
              >
                {columnas.map((columna) => (
                  <td key={columna.key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {renderCell(columna, row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {paginacion && totalPaginas > 1 && (
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Mostrando {inicio + 1} a {Math.min(fin, datosOrdenados.length)} de {datosOrdenados.length} resultados
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPaginaActual((p) => Math.max(1, p - 1))}
              disabled={paginaActual === 1}
              className="btn-secondary disabled:opacity-50"
            >
              Anterior
            </button>
            <span className="px-4 py-2 text-sm text-gray-700">
              Página {paginaActual} de {totalPaginas}
            </span>
            <button
              onClick={() => setPaginaActual((p) => Math.min(totalPaginas, p + 1))}
              disabled={paginaActual === totalPaginas}
              className="btn-secondary disabled:opacity-50"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
```

## 6. Rutas en App.tsx (Extensión)

```typescript
// Agregar al inicio del archivo
import { AdminAuthProvider } from './context/AdminAuthContext';
import { AdminDataProvider } from './context/AdminDataContext';
import AdminLogin from './pages/admin/AdminLogin';
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminJugadores from './pages/admin/usuarios/AdminJugadores';
// ... más imports

// Agregar AdminPrivateRoute
const AdminPrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, tieneRol } = useAdminAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" />;
  }
  
  if (!tieneRol('super_admin') && !tieneRol('admin') && !tieneRol('supervisor') && !tieneRol('auditor')) {
    return <Navigate to="/admin/login" />;
  }
  
  return <>{children}</>;
};

// En el componente App, agregar los providers
function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <CajeroAuthProvider>
          <CajeroDataProvider>
            <AdminAuthProvider>
              <AdminDataProvider>
                <BrowserRouter>
                  <AppRoutes />
                </BrowserRouter>
              </AdminDataProvider>
            </AdminAuthProvider>
          </CajeroDataProvider>
        </CajeroAuthProvider>
      </DataProvider>
    </AuthProvider>
  );
}

// En AppRoutes, agregar las rutas admin
<Route path="/admin/login" element={<AdminLogin />} />
<Route
  path="/admin"
  element={
    <AdminPrivateRoute>
      <AdminLayout>
        <Routes>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="usuarios/jugadores" element={<AdminJugadores />} />
          {/* ... más rutas */}
        </Routes>
      </AdminLayout>
    </AdminPrivateRoute>
  }
/>
```

## 7. Tipos Extendidos (types/index.ts)

```typescript
// Agregar al archivo existente

export type RolAdmin = 'super_admin' | 'admin' | 'supervisor' | 'auditor';

export type TipoPermiso = 
  | 'usuarios.crear'
  | 'usuarios.editar'
  | 'usuarios.eliminar'
  | 'usuarios.bloquear'
  | 'loterias.crear'
  | 'loterias.editar'
  | 'loterias.eliminar'
  | 'sorteos.crear'
  | 'sorteos.editar'
  | 'tickets.ver'
  | 'tickets.cancelar'
  | 'tickets.validar'
  | 'reportes.ver'
  | 'reportes.exportar'
  | 'financiero.ajustar'
  | 'financiero.conciliar'
  | 'configuracion.editar'
  | 'auditoria.ver'
  | 'bancas.crear'
  | 'bancas.editar';

export interface Admin {
  id: string;
  nombre: string;
  usuario: string;
  email: string;
  rol: RolAdmin;
  estado: 'activo' | 'inactivo';
  permisos: TipoPermiso[];
  fechaCreacion: string;
  ultimoAcceso?: string;
}

export interface AuditLog {
  id: string;
  usuarioId: string;
  usuarioTipo: 'admin' | 'cajero' | 'jugador';
  accion: string;
  entidadTipo: string;
  entidadId?: string;
  cambiosAnteriores?: any;
  cambiosNuevos?: any;
  ipAddress?: string;
  userAgent?: string;
  fecha: string;
}

export interface LimiteConfiguracion {
  id: string;
  tipo: 'global' | 'loteria' | 'jugador' | 'tipo_apuesta';
  entidadId?: string;
  montoMinimo?: number;
  montoMaximo?: number;
  limiteDiario?: number;
  activo: boolean;
  fechaCreacion: string;
  creadoPor: string;
}
```

Estos ejemplos proporcionan una base sólida para comenzar la implementación del panel de administración.
