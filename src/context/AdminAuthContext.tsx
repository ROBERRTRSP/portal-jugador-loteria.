import React, { createContext, useContext, useState, useEffect } from 'react';
import { Admin, RolAdmin, TipoPermiso } from '../types';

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
    'usuarios.crear',
    'usuarios.editar',
    'usuarios.eliminar',
    'usuarios.bloquear',
    'jugadores.ajustar_saldo',
    'ventas.crear',
    'loterias.ver',
    'loterias.crear',
    'loterias.editar',
    'loterias.eliminar',
    'sorteos.crear',
    'sorteos.editar',
    'tickets.ver',
    'tickets.cancelar',
    'tickets.validar',
    'reportes.ver',
    'reportes.exportar',
    'financiero.ajustar',
    'financiero.conciliar',
    'configuracion.editar',
    'auditoria.ver',
    'bancas.crear',
    'bancas.editar',
  ],
  admin: [
    'usuarios.crear',
    'usuarios.editar',
    'usuarios.bloquear',
    'jugadores.ajustar_saldo',
    'ventas.crear',
    'loterias.ver',
    'loterias.crear',
    'loterias.editar',
    'sorteos.crear',
    'sorteos.editar',
    'tickets.ver',
    'tickets.cancelar',
    'tickets.validar',
    'reportes.ver',
    'reportes.exportar',
    'financiero.ajustar',
    'financiero.conciliar',
    'configuracion.editar',
    'auditoria.ver',
  ],
  supervisor: [
    'usuarios.editar',
    'usuarios.bloquear',
    'ventas.crear',
    'loterias.ver',
    'sorteos.editar',
    'tickets.ver',
    'tickets.cancelar',
    'tickets.validar',
    'reportes.ver',
    'financiero.conciliar',
    'auditoria.ver',
  ],
  auditor: ['tickets.ver', 'reportes.ver', 'auditoria.ver'],
};

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<Admin | null>(null);

  useEffect(() => {
    // Verificar si hay sesión guardada
    const savedAdmin = localStorage.getItem('admin');
    if (savedAdmin) {
      try {
        setAdmin(JSON.parse(savedAdmin));
      } catch (error) {
        localStorage.removeItem('admin');
      }
    }
  }, []);

  const login = async (usuario: string, contraseña: string): Promise<boolean> => {
    // TODO: Conectar con backend real
    // Por ahora, simulación de login
    // Credenciales de ejemplo: usuario: "admin" / contraseña: "admin123"
    if (usuario && contraseña) {
      // Simular diferentes roles según el usuario
      let rol: RolAdmin = 'admin';
      if (usuario === 'superadmin') {
        rol = 'super_admin';
      } else if (usuario === 'supervisor') {
        rol = 'supervisor';
      } else if (usuario === 'auditor') {
        rol = 'auditor';
      }

      const adminMock: Admin = {
        id: `admin-${Date.now()}`,
        nombre: usuario === 'superadmin' ? 'Super Administrador' : `Administrador ${usuario}`,
        usuario: usuario,
        email: `${usuario}@loteria.com`,
        rol: rol,
        estado: 'activo',
        permisos: permisosPorRol[rol],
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
