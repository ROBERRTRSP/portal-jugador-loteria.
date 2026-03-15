import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { CajeroAuthProvider, useCajeroAuth } from './context/CajeroAuthContext';
import { CajeroDataProvider } from './context/CajeroDataContext';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext';
import { AdminDataProvider } from './context/AdminDataContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import NuevaApuesta from './pages/NuevaApuesta';
import Tickets from './pages/Tickets';
import DetalleTicket from './pages/DetalleTicket';
import Movimientos from './pages/Movimientos';
import Perfil from './pages/Perfil';
import Resultados from './pages/Resultados';
import Recargar from './pages/Recargar';
import CajeroLogin from './pages/cajero/CajeroLogin';
import CajeroDashboard from './pages/cajero/CajeroDashboard';
import CajeroJugadores from './pages/cajero/CajeroJugadores';
import CajeroCrearJugador from './pages/cajero/CajeroCrearJugador';
import CajeroRecargar from './pages/cajero/CajeroRecargar';
import CajeroTransacciones from './pages/cajero/CajeroTransacciones';
import CajeroReportes from './pages/cajero/CajeroReportes';
import CajeroVenta from './pages/cajero/CajeroVenta';
import AdminLogin from './pages/admin/AdminLogin';
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminJugadores from './pages/admin/usuarios/AdminJugadores';
import AdminCajeros from './pages/admin/usuarios/AdminCajeros';
import CrearJugador from './pages/admin/usuarios/CrearJugador';
import CrearCajero from './pages/admin/usuarios/CrearCajero';
import AdminTickets from './pages/admin/AdminTickets';
import AdminReportes from './pages/admin/AdminReportes';
import AlertasRiesgo from './pages/admin/alertas/AlertasRiesgo';
import ConfiguracionPagos from './pages/admin/configuracion/ConfiguracionPagos';
import RestriccionesExposicion from './pages/admin/restricciones/RestriccionesExposicion';
import AdminAuditoria from './pages/admin/AdminAuditoria';
import AdminFinanciero from './pages/admin/financiero/AdminFinanciero';
import AdminLoterias from './pages/admin/loterias/AdminLoterias';
import AdminDatosEjemplo from './pages/admin/AdminDatosEjemplo';
import InventarioDetalle from './pages/admin/InventarioDetalle';
import AdminNuevaVenta from './pages/admin/ventas/AdminNuevaVenta';
import PerfilCajero from './pages/admin/usuarios/cajeros/PerfilCajero';
import PerfilJugador from './pages/admin/usuarios/jugadores/PerfilJugador';

const PrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
};

const CajeroPrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useCajeroAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/cajero/login" />;
};

const AdminPrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, tieneRol } = useAdminAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" />;
  }
  
  // Verificar que tenga algún rol de admin
  if (!tieneRol('super_admin') && !tieneRol('admin') && !tieneRol('supervisor') && !tieneRol('auditor')) {
    return <Navigate to="/admin/login" />;
  }
  
  return <>{children}</>;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/apostar"
        element={
          <PrivateRoute>
            <NuevaApuesta />
          </PrivateRoute>
        }
      />
      <Route
        path="/tickets"
        element={
          <PrivateRoute>
            <Tickets />
          </PrivateRoute>
        }
      />
      <Route
        path="/tickets/:id"
        element={
          <PrivateRoute>
            <DetalleTicket />
          </PrivateRoute>
        }
      />
      <Route
        path="/movimientos"
        element={
          <PrivateRoute>
            <Movimientos />
          </PrivateRoute>
        }
      />
      <Route
        path="/perfil"
        element={
          <PrivateRoute>
            <Perfil />
          </PrivateRoute>
        }
      />
      <Route
        path="/resultados"
        element={
          <PrivateRoute>
            <Resultados />
          </PrivateRoute>
        }
      />
      <Route
        path="/recargar"
        element={
          <PrivateRoute>
            <Recargar />
          </PrivateRoute>
        }
      />
      
      {/* Rutas del Panel de Cajero */}
      <Route path="/cajero/login" element={<CajeroLogin />} />
      <Route
        path="/cajero/dashboard"
        element={
          <CajeroPrivateRoute>
            <CajeroDashboard />
          </CajeroPrivateRoute>
        }
      />
      <Route
path="/cajero/jugadores"
          element={
            <CajeroPrivateRoute>
              <CajeroJugadores />
            </CajeroPrivateRoute>
          }
        />
        <Route
          path="/cajero/jugadores/nuevo"
          element={
            <CajeroPrivateRoute>
              <CajeroCrearJugador />
            </CajeroPrivateRoute>
          }
        />
        <Route
          path="/cajero/recargar"
        element={
          <CajeroPrivateRoute>
            <CajeroRecargar />
          </CajeroPrivateRoute>
        }
      />
      <Route
        path="/cajero/transacciones"
        element={
          <CajeroPrivateRoute>
            <CajeroTransacciones />
          </CajeroPrivateRoute>
        }
      />
      <Route
        path="/cajero/reportes"
        element={
          <CajeroPrivateRoute>
            <CajeroReportes />
          </CajeroPrivateRoute>
        }
      />
      <Route
        path="/cajero/venta"
        element={
          <CajeroPrivateRoute>
            <CajeroVenta />
          </CajeroPrivateRoute>
        }
      />
      
      {/* Rutas del Panel de Administración — rutas hijas deben ir dentro del Route que usa AdminLayout + Outlet */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin"
        element={
          <AdminPrivateRoute>
            <AdminLayout />
          </AdminPrivateRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="usuarios/jugadores" element={<AdminJugadores />} />
        <Route path="usuarios/jugadores/:id" element={<PerfilJugador />} />
        <Route path="usuarios/jugadores/nuevo" element={<CrearJugador />} />
        <Route path="usuarios/cajeros" element={<AdminCajeros />} />
        <Route path="usuarios/cajeros/:id" element={<PerfilCajero />} />
        <Route path="usuarios/cajeros/nuevo" element={<CrearCajero />} />
        <Route path="loterias" element={<AdminLoterias />} />
        <Route path="ventas/nueva" element={<AdminNuevaVenta />} />
        <Route path="tickets" element={<AdminTickets />} />
        <Route path="tickets/inventario/:numero" element={<InventarioDetalle />} />
        <Route path="reportes" element={<AdminReportes />} />
        <Route path="alertas-riesgo" element={<AlertasRiesgo />} />
        <Route path="auditoria" element={<AdminAuditoria />} />
        <Route path="financiero" element={<AdminFinanciero />} />
        <Route path="configuracion/pagos" element={<ConfiguracionPagos />} />
        <Route path="restricciones-exposicion" element={<RestriccionesExposicion />} />
        <Route path="datos-ejemplo" element={<AdminDatosEjemplo />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
      
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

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

export default App;
