import React, { createContext, useContext, useState, useEffect } from 'react';
import { Jugador } from '../types';

interface AuthContextType {
  jugador: Jugador | null;
  login: (usuario: string, contraseña: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  actualizarJugador: (jugadorActualizado: Jugador) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [jugador, setJugador] = useState<Jugador | null>(null);

  useEffect(() => {
    // Verificar si hay sesión guardada
    const savedJugador = localStorage.getItem('jugador');
    if (savedJugador) {
      setJugador(JSON.parse(savedJugador));
    }
  }, []);

  const login = async (usuario: string, contraseña: string): Promise<boolean> => {
    if (!usuario.trim() || !contraseña) {
      return false;
    }

    const usuarioTrim = usuario.trim();

    // Credenciales de prueba: si no existen datos, crear jugador demo para que siempre abra
    if (usuarioTrim === 'jugador' && contraseña === '123456') {
      const credencialesGuardadas = localStorage.getItem('credenciales_jugadores');
      const credenciales = credencialesGuardadas ? JSON.parse(credencialesGuardadas) : {};
      const credencialUsuario = credenciales[usuarioTrim];

      let jugadorEncontrado: Jugador | null = null;
      const jugadoresSistemaRaw = localStorage.getItem('jugadores_sistema');
      const jugadoresSistema = jugadoresSistemaRaw ? JSON.parse(jugadoresSistemaRaw) : [];
      if (credencialUsuario) {
        jugadorEncontrado = jugadoresSistema.find((j: Jugador) => j.id === credencialUsuario.jugadorId) || null;
      }
      if (!jugadorEncontrado) {
        const adminJugadoresRaw = localStorage.getItem('admin_jugadores');
        const adminJugadores = adminJugadoresRaw ? JSON.parse(adminJugadoresRaw) : [];
        jugadorEncontrado = adminJugadores.find((j: Jugador) => j.usuario === 'jugador') || null;
        if (jugadorEncontrado && jugadoresSistema.length > 0) {
          const enSistema = jugadoresSistema.find((j: Jugador) => j.id === jugadorEncontrado!.id);
          if (!enSistema) jugadorEncontrado = null;
        }
      }

      if (!jugadorEncontrado) {
        const id = `jugador-demo-${Date.now()}`;
        const demoJugador: Jugador = {
          id,
          nombre: 'Jugador de Prueba',
          usuario: 'jugador',
          telefono: '8090000000',
          saldo: 10000,
          estado: 'activo',
          fechaCreacion: new Date().toISOString().split('T')[0],
        };
        const nuevaLista = [...jugadoresSistema, demoJugador];
        localStorage.setItem('jugadores_sistema', JSON.stringify(nuevaLista));
        credenciales[usuarioTrim] = { jugadorId: id, contraseñaHash: btoa('123456') };
        localStorage.setItem('credenciales_jugadores', JSON.stringify(credenciales));
        const adminJugadoresRaw = localStorage.getItem('admin_jugadores');
        const adminList = adminJugadoresRaw ? JSON.parse(adminJugadoresRaw) : [];
        if (!adminList.some((j: Jugador) => j.id === id)) {
          localStorage.setItem('admin_jugadores', JSON.stringify([...adminList, demoJugador]));
        }
        setJugador(demoJugador);
        localStorage.setItem('jugador', JSON.stringify(demoJugador));
        return true;
      }

      if (jugadorEncontrado.estado !== 'activo') {
        return false;
      }
      setJugador(jugadorEncontrado);
      localStorage.setItem('jugador', JSON.stringify(jugadorEncontrado));
      return true;
    }

    const credencialesGuardadas = localStorage.getItem('credenciales_jugadores');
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

    // Buscar el jugador en el sistema
    const jugadoresSistema = localStorage.getItem('jugadores_sistema');
    const adminJugadores = localStorage.getItem('admin_jugadores');

    let jugadorEncontrado: Jugador | null = null;

    if (jugadoresSistema) {
      const jugadores = JSON.parse(jugadoresSistema);
      jugadorEncontrado = jugadores.find((j: Jugador) => j.id === credencialUsuario.jugadorId);
    }

    if (!jugadorEncontrado && adminJugadores) {
      const jugadores = JSON.parse(adminJugadores);
      jugadorEncontrado = jugadores.find((j: Jugador) => j.id === credencialUsuario.jugadorId);
    }

    if (!jugadorEncontrado) {
      return false;
    }

    if (jugadorEncontrado.estado !== 'activo') {
      return false;
    }

    setJugador(jugadorEncontrado);
    localStorage.setItem('jugador', JSON.stringify(jugadorEncontrado));
    return true;
  };

  const logout = () => {
    setJugador(null);
    localStorage.removeItem('jugador');
  };

  const actualizarJugador = (jugadorActualizado: Jugador) => {
    setJugador(jugadorActualizado);
    localStorage.setItem('jugador', JSON.stringify(jugadorActualizado));
    // Sincronizar con Admin y Cajero para que vean saldo/perfil actualizado
    try {
      const adminRaw = localStorage.getItem('admin_jugadores');
      const sistemaRaw = localStorage.getItem('jugadores_sistema');
      const update = (raw: string | null) => {
        if (!raw) return;
        const list: Jugador[] = JSON.parse(raw);
        const idx = list.findIndex((j) => j.id === jugadorActualizado.id);
        if (idx >= 0) {
          list[idx] = jugadorActualizado;
          return list;
        }
        return null;
      };
      const listAdmin = update(adminRaw);
      if (listAdmin) localStorage.setItem('admin_jugadores', JSON.stringify(listAdmin));
      const listSistema = update(sistemaRaw);
      if (listSistema) localStorage.setItem('jugadores_sistema', JSON.stringify(listSistema));
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{ jugador, login, logout, isAuthenticated: !!jugador, actualizarJugador }}
    >
      {children}
    </AuthContext.Provider>
  );
};
