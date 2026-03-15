import React, { createContext, useContext, useState, useEffect } from 'react';
import { Cajero } from '../types';

interface CajeroAuthContextType {
  cajero: Cajero | null;
  login: (usuario: string, contraseña: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
}

const CajeroAuthContext = createContext<CajeroAuthContextType | undefined>(undefined);

export const useCajeroAuth = () => {
  const context = useContext(CajeroAuthContext);
  if (!context) {
    throw new Error('useCajeroAuth debe usarse dentro de CajeroAuthProvider');
  }
  return context;
};

export const CajeroAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cajero, setCajero] = useState<Cajero | null>(null);

  useEffect(() => {
    // Verificar si hay sesión guardada
    const savedCajero = localStorage.getItem('cajero');
    if (savedCajero) {
      setCajero(JSON.parse(savedCajero));
    }
  }, []);

  const login = async (usuario: string, contraseña: string): Promise<boolean> => {
    if (!usuario || !contraseña) {
      return false;
    }

    const usuarioTrim = usuario.trim();

    // Credenciales de prueba: cajero / cajero123 (funcionan aunque no existan cajeros en el sistema)
    if (usuarioTrim === 'cajero' && contraseña === 'cajero123') {
      const cajeroDemo: Cajero = {
        id: 'cajero-demo',
        nombre: 'Cajero de prueba',
        usuario: 'cajero',
        estado: 'activo',
        rol: 'cajero',
        fechaCreacion: new Date().toISOString().split('T')[0],
        porcentajeComision: 0,
        comisionAcumulada: 0,
        comisionPagada: 0,
      };
      setCajero(cajeroDemo);
      localStorage.setItem('cajero', JSON.stringify(cajeroDemo));
      return true;
    }

    // Buscar credenciales guardadas
    const credencialesGuardadas = localStorage.getItem('credenciales_cajeros');
    if (!credencialesGuardadas) {
      return false;
    }

    const credenciales = JSON.parse(credencialesGuardadas);
    const credencialUsuario = credenciales[usuarioTrim];
    
    if (!credencialUsuario) {
      return false;
    }

    // Verificar contraseña (hash simple con base64)
    const hashContraseña = btoa(contraseña);
    if (credencialUsuario.contraseñaHash !== hashContraseña) {
      return false;
    }

    // Buscar el cajero en el sistema
    const cajerosSistema = localStorage.getItem('cajeros_sistema');
    const adminCajeros = localStorage.getItem('admin_cajeros');
    
    let cajeroEncontrado: Cajero | null = null;
    
    // Buscar en cajeros_sistema primero
    if (cajerosSistema) {
      const cajeros = JSON.parse(cajerosSistema);
      cajeroEncontrado = cajeros.find((c: Cajero) => c.id === credencialUsuario.cajeroId);
    }
    
    // Si no se encuentra, buscar en admin_cajeros
    if (!cajeroEncontrado && adminCajeros) {
      const cajeros = JSON.parse(adminCajeros);
      cajeroEncontrado = cajeros.find((c: Cajero) => c.id === credencialUsuario.cajeroId);
    }

    if (!cajeroEncontrado) {
      return false;
    }

    // Verificar que el cajero esté activo
    if (cajeroEncontrado.estado !== 'activo') {
      return false;
    }

    setCajero(cajeroEncontrado);
    localStorage.setItem('cajero', JSON.stringify(cajeroEncontrado));
    return true;
  };

  const logout = () => {
    setCajero(null);
    localStorage.removeItem('cajero');
  };

  return (
    <CajeroAuthContext.Provider
      value={{ cajero, login, logout, isAuthenticated: !!cajero }}
    >
      {children}
    </CajeroAuthContext.Provider>
  );
};
