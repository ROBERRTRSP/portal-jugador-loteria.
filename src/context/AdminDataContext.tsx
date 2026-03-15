import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  Jugador,
  Cajero,
  Lotería,
  Sorteo,
  Ticket,
  Jugada,
  Movimiento,
  Banca,
  EstadisticasAdmin,
  AuditLog,
  LiquidacionSemanal,
  EstadoLiquidacionSemanal,
} from '../types';
import {
  periodoSemanaAnterior,
  agregarMetricasLiquidacion,
  jugadoresDeCajero,
} from '../utils/liquidacionSemanalUtils';
import { leerLoteriasSorteos, guardarLoteriasSorteos } from '../data/mockData';
import {
  getRestriccionesConCalculo,
  estaJugadaBloqueada,
  claveJugada,
} from '../utils/restriccionesExposicionStorage';

interface FiltrosJugadores {
  estado?: 'activo' | 'bloqueado' | 'todos';
  banca?: string;
  busqueda?: string;
}

interface FiltrosTickets {
  jugadorId?: string;
  cajeroId?: string;
  loteriaId?: string;
  sorteoId?: string;
  estado?: string;
  fechaDesde?: string;
  fechaHasta?: string;
}

interface AdminDataContextType {
  // Jugadores
  jugadores: Jugador[];
  obtenerJugadores: (filtros?: FiltrosJugadores) => Jugador[];
  crearJugador: (datos: Omit<Jugador, 'id'>) => Promise<Jugador>;
  actualizarJugador: (id: string, datos: Partial<Jugador>) => Promise<void>;
  bloquearJugador: (id: string, razon: string) => Promise<void>;
  desbloquearJugador: (id: string) => Promise<void>;
  ajustarSaldoJugador: (id: string, monto: number, razon: string) => Promise<void>;

  // Cajeros
  cajeros: Cajero[];
  obtenerCajeros: () => Cajero[];
  crearCajero: (datos: Omit<Cajero, 'id' | 'fechaCreacion'>) => Promise<Cajero>;
  actualizarCajero: (id: string, datos: Partial<Cajero>) => Promise<void>;
  pagarComisionCajero: (cajeroId: string, monto: number, metodoPago: 'efectivo' | 'transferencia' | 'cheque' | 'otro', nota?: string) => Promise<void>;

  // Loterías
  loterias: Lotería[];
  crearLoteria: (datos: Omit<Lotería, 'id'>) => Promise<Lotería>;
  actualizarLoteria: (id: string, datos: Partial<Lotería>) => Promise<void>;

  // Sorteos
  sorteos: Sorteo[];
  crearSorteo: (datos: Omit<Sorteo, 'id'>) => Promise<Sorteo>;
  actualizarSorteo: (id: string, datos: Partial<Sorteo>) => Promise<void>;
  obtenerSorteos: () => Sorteo[];

  // Tickets
  tickets: Ticket[];
  obtenerTickets: (filtros?: FiltrosTickets) => Ticket[];
  crearTicket: (jugadorId: string, jugadas: Jugada[], montoTotal: number) => Promise<Ticket>;
  actualizarTicket: (id: string, datos: Partial<Ticket>) => Promise<void>;
  cancelarTicket: (id: string, razon: string) => Promise<void>;
  validarTicketGanador: (id: string) => Promise<void>;
  marcarTicketPerdedor: (id: string) => Promise<void>;

  // Movimientos
  movimientos: Movimiento[];
  obtenerMovimientos: (jugadorId?: string) => Movimiento[];

  // Estadísticas
  obtenerEstadisticas: () => EstadisticasAdmin;

  // Auditoría
  auditLogs: AuditLog[];
  agregarAuditLog: (log: Omit<AuditLog, 'id' | 'fecha' | 'hora'>) => void;

  // Liquidaciones semanales
  liquidaciones: LiquidacionSemanal[];
  sincronizarLiquidacionesSemanales: () => void;
  obtenerLiquidacionesCajero: (cajeroId: string) => LiquidacionSemanal[];
  aprobarLiquidacion: (id: string) => Promise<void>;
  cerrarLiquidacion: (id: string, saldoCajaDeclarado?: number) => Promise<void>;
  registrarPagoLiquidacion: (id: string, montoPts: number, nota?: string, metodo?: string) => Promise<void>;
  aplicarAjusteLiquidacion: (id: string, montoPts: number, motivo: string) => Promise<void>;
  reabrirLiquidacion: (id: string, motivo: string) => Promise<void>;
  marcarVencidaLiquidacion: (id: string) => Promise<void>;
  exportarLiquidacionCSV: (id: string) => string;
}

const AdminDataContext = createContext<AdminDataContextType | undefined>(undefined);

export const useAdminData = () => {
  const context = useContext(AdminDataContext);
  if (!context) {
    throw new Error('useAdminData debe usarse dentro de AdminDataProvider');
  }
  return context;
};

export const AdminDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [jugadores, setJugadores] = useState<Jugador[]>([]);
  const [cajeros, setCajeros] = useState<Cajero[]>([]);
  const inicial = typeof window !== 'undefined' ? leerLoteriasSorteos() : { loterias: [], sorteos: [] };
  const [loterias, setLoterias] = useState<Lotería[]>(inicial.loterias);
  const [sorteos, setSorteos] = useState<Sorteo[]>(inicial.sorteos);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [liquidaciones, setLiquidaciones] = useState<LiquidacionSemanal[]>(() => {
    try {
      const raw = localStorage.getItem('admin_liquidaciones');
      if (raw) return JSON.parse(raw);
    } catch {
      /* ignore */
    }
    return [];
  });

  // Cargar datos iniciales
  useEffect(() => {
    // Verificar y limpiar arrays vacíos antes de cargar
    const cajerosGuardados = localStorage.getItem('admin_cajeros');
    const jugadoresGuardados = localStorage.getItem('admin_jugadores');
    
    if (cajerosGuardados) {
      try {
        const cajeros = JSON.parse(cajerosGuardados);
        if (Array.isArray(cajeros) && cajeros.length === 0) {
          localStorage.removeItem('admin_cajeros');
        }
      } catch (e) {
        localStorage.removeItem('admin_cajeros');
      }
    }
    
    if (jugadoresGuardados) {
      try {
        const jugadores = JSON.parse(jugadoresGuardados);
        if (Array.isArray(jugadores) && jugadores.length === 0) {
          localStorage.removeItem('admin_jugadores');
        }
      } catch (e) {
        localStorage.removeItem('admin_jugadores');
      }
    }
    
    // Cargar jugadores
    const savedJugadores = localStorage.getItem('admin_jugadores');
    let jugadoresCargados: Jugador[] = [];
    
    if (savedJugadores) {
      try {
        const jugadoresGuardados = JSON.parse(savedJugadores);
        // Si hay jugadores guardados y no están vacíos, usarlos
        if (Array.isArray(jugadoresGuardados) && jugadoresGuardados.length > 0) {
          jugadoresCargados = jugadoresGuardados;
        }
      } catch (e) {
        console.error('Error parseando jugadores:', e);
        localStorage.removeItem('admin_jugadores');
      }
    }
    
    // Si no hay en admin pero sí en sistema (ej. creados por Cajero), usar sistema y sincronizar
    if (jugadoresCargados.length === 0) {
      try {
        const sis = localStorage.getItem('jugadores_sistema');
        if (sis) {
          const arr = JSON.parse(sis);
          if (Array.isArray(arr) && arr.length > 0) {
            jugadoresCargados = arr;
            localStorage.setItem('admin_jugadores', sis);
          }
        }
      } catch {
        /* ignore */
      }
    }
    if (jugadoresCargados.length === 0) {
      setJugadores([]);
    } else {
      setJugadores(jugadoresCargados);
    }

    // Cargar cajeros
    const savedCajeros = localStorage.getItem('admin_cajeros');
    let cajerosCargados: Cajero[] = [];
    
    if (savedCajeros) {
      try {
        const cajerosGuardados = JSON.parse(savedCajeros);
        // Si hay cajeros guardados y no están vacíos, usarlos
        if (Array.isArray(cajerosGuardados) && cajerosGuardados.length > 0) {
          cajerosCargados = cajerosGuardados;
        }
      } catch (e) {
        console.error('Error parseando cajeros:', e);
      }
    }
    
    // Si no hay en admin pero sí en sistema, usar sistema y sincronizar
    if (cajerosCargados.length === 0) {
      try {
        const sis = localStorage.getItem('cajeros_sistema');
        if (sis) {
          const arr = JSON.parse(sis);
          if (Array.isArray(arr) && arr.length > 0) {
            cajerosCargados = arr;
            localStorage.setItem('admin_cajeros', sis);
          }
        }
      } catch {
        /* ignore */
      }
    }
    if (cajerosCargados.length === 0) {
      setCajeros([]);
    } else {
      setCajeros(cajerosCargados);
    }

    // Cargar tickets (combinar de todos los jugadores); evitar duplicados por id o por numero de ticket
    const allTickets: Ticket[] = [];
    const yaIncluido = (ticket: Ticket) =>
      allTickets.some((t) => t.id === ticket.id || (t.numero && t.numero === ticket.numero));

    // Buscar todos los tickets guardados por jugador
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('tickets_')) {
        try {
          const ticketsJugador = JSON.parse(localStorage.getItem(key) || '[]');
          ticketsJugador.forEach((ticket: Ticket) => {
            if (!yaIncluido(ticket)) allTickets.push(ticket);
          });
        } catch (e) {
          console.error(`Error cargando tickets de ${key}:`, e);
        }
      }
    }

    // También cargar tickets guardados específicamente para admin
    const savedTickets = localStorage.getItem('admin_tickets');
    if (savedTickets) {
      try {
        const ticketsAdmin = JSON.parse(savedTickets);
        ticketsAdmin.forEach((ticket: Ticket) => {
          if (!yaIncluido(ticket)) allTickets.push(ticket);
        });
      } catch (e) {
        console.error('Error cargando tickets admin:', e);
      }
    }

    // También buscar tickets_sistema (usado por cajeros)
    const ticketsSistema = localStorage.getItem('tickets_sistema');
    if (ticketsSistema) {
      try {
        const ticketsSis = JSON.parse(ticketsSistema);
        ticketsSis.forEach((ticket: Ticket) => {
          if (!yaIncluido(ticket)) allTickets.push(ticket);
        });
      } catch (e) {
        console.error('Error cargando tickets_sistema:', e);
      }
    }
    
    // Sin datos de ejemplo: si no hay tickets, lista vacía
    setTickets(allTickets);
    if (allTickets.length > 0) {
      localStorage.setItem('admin_tickets', JSON.stringify(allTickets));
    }

    // Cargar movimientos (combinar de todos los jugadores)
    const allMovimientos: Movimiento[] = [];
    
    // Buscar todos los movimientos guardados por jugador
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('movimientos_')) {
        try {
          const movimientosJugador = JSON.parse(localStorage.getItem(key) || '[]');
          allMovimientos.push(...movimientosJugador);
        } catch (e) {
          console.error(`Error cargando movimientos de ${key}:`, e);
        }
      }
    }
    
    // También cargar movimientos guardados específicamente para admin
    const savedMovimientos = localStorage.getItem('admin_movimientos');
    if (savedMovimientos) {
      try {
        const movimientosAdmin = JSON.parse(savedMovimientos);
        // Combinar evitando duplicados
        movimientosAdmin.forEach((movimiento: Movimiento) => {
          if (!allMovimientos.find((m) => m.id === movimiento.id)) {
            allMovimientos.push(movimiento);
          }
        });
      } catch (e) {
        console.error('Error cargando movimientos admin:', e);
      }
    }
    
    // Sin datos de ejemplo: si no hay movimientos, lista vacía
    setMovimientos(allMovimientos);
    if (allMovimientos.length > 0) {
      localStorage.setItem('admin_movimientos', JSON.stringify(allMovimientos));
    }

    // Cargar audit logs (sin datos de ejemplo)
    const savedAuditLogs = localStorage.getItem('admin_audit_logs');
    if (savedAuditLogs) {
      try {
        const logs: AuditLog[] = JSON.parse(savedAuditLogs);
        setAuditLogs(Array.isArray(logs) ? logs : []);
      } catch (e) {
        setAuditLogs([]);
      }
    } else {
      setAuditLogs([]);
      localStorage.setItem('admin_audit_logs', JSON.stringify([]));
    }
  }, []);

  useEffect(() => {
    if (liquidaciones.length >= 0)
      localStorage.setItem('admin_liquidaciones', JSON.stringify(liquidaciones));
  }, [liquidaciones]);

  // Guardar cambios en localStorage y sincronizar con panel Cajero/Jugador
  useEffect(() => {
    localStorage.setItem('admin_jugadores', JSON.stringify(jugadores));
    localStorage.setItem('jugadores_sistema', JSON.stringify(jugadores));
  }, [jugadores]);

  useEffect(() => {
    localStorage.setItem('admin_cajeros', JSON.stringify(cajeros));
    localStorage.setItem('cajeros_sistema', JSON.stringify(cajeros));
  }, [cajeros]);

  useEffect(() => {
    localStorage.setItem('admin_tickets', JSON.stringify(tickets));
  }, [tickets]);

  useEffect(() => {
    localStorage.setItem('admin_movimientos', JSON.stringify(movimientos));
  }, [movimientos]);

  useEffect(() => {
    localStorage.setItem('admin_audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    if (loterias.length) guardarLoteriasSorteos(loterias, sorteos);
  }, [loterias, sorteos]);

  // Jugadores
  const obtenerJugadores = (filtros?: FiltrosJugadores): Jugador[] => {
    let resultado = [...jugadores];

    if (filtros?.estado && filtros.estado !== 'todos') {
      resultado = resultado.filter((j) => j.estado === filtros.estado);
    }

    if (filtros?.banca) {
      resultado = resultado.filter((j) => j.bancaId === filtros.banca);
    }

    if (filtros?.busqueda) {
      const busqueda = filtros.busqueda.toLowerCase();
      resultado = resultado.filter(
        (j) =>
          j.nombre.toLowerCase().includes(busqueda) ||
          j.usuario.toLowerCase().includes(busqueda) ||
          j.telefono.includes(busqueda)
      );
    }

    return resultado;
  };

  const crearJugador = async (datos: Omit<Jugador, 'id'>): Promise<Jugador> => {
    const nuevoJugador: Jugador = {
      ...datos,
      id: `j${Date.now()}`,
      fechaCreacion: datos.fechaCreacion ?? new Date().toISOString().split('T')[0],
    };
    setJugadores((prev) => [...prev, nuevoJugador]);
    
    // Sincronizar con el sistema de cajeros (jugadores_sistema)
    const jugadoresSistema = localStorage.getItem('jugadores_sistema');
    if (jugadoresSistema) {
      try {
        const jugadores = JSON.parse(jugadoresSistema);
        jugadores.push(nuevoJugador);
        localStorage.setItem('jugadores_sistema', JSON.stringify(jugadores));
      } catch (e) {
        console.error('Error sincronizando jugador con sistema de cajeros:', e);
      }
    } else {
      // Si no existe, crear la lista
      localStorage.setItem('jugadores_sistema', JSON.stringify([nuevoJugador]));
    }
    
    agregarAuditLog({
      usuarioId: 'admin',
      usuarioTipo: 'admin',
      accion: 'crear_jugador',
      entidadTipo: 'jugador',
      entidadId: nuevoJugador.id,
      cambiosNuevos: nuevoJugador,
    });
    return nuevoJugador;
  };

  const actualizarJugador = async (id: string, datos: Partial<Jugador>): Promise<void> => {
    setJugadores((prev) =>
      prev.map((j) => {
        if (j.id === id) {
          const anterior = { ...j };
          const actualizado = { ...j, ...datos };
          agregarAuditLog({
            usuarioId: 'admin',
            usuarioTipo: 'admin',
            accion: 'actualizar_jugador',
            entidadTipo: 'jugador',
            entidadId: id,
            cambiosAnteriores: anterior,
            cambiosNuevos: actualizado,
          });
          return actualizado;
        }
        return j;
      })
    );
  };

  const bloquearJugador = async (id: string, razon: string): Promise<void> => {
    await actualizarJugador(id, { estado: 'bloqueado' });
    agregarAuditLog({
      usuarioId: 'admin',
      usuarioTipo: 'admin',
      accion: 'bloquear_jugador',
      entidadTipo: 'jugador',
      entidadId: id,
      cambiosNuevos: { razon },
    });
  };

  const desbloquearJugador = async (id: string): Promise<void> => {
    await actualizarJugador(id, { estado: 'activo' });
  };

  const ajustarSaldoJugador = async (id: string, monto: number, razon: string): Promise<void> => {
    const jugador = jugadores.find((j) => j.id === id);
    if (!jugador) return;

    const balanceAnterior = jugador.saldo;
    const balanceResultante = balanceAnterior + monto;

    await actualizarJugador(id, { saldo: balanceResultante });

    const nuevoMovimiento: Movimiento = {
      id: `mov-${Date.now()}`,
      jugadorId: id,
      tipo: 'ajuste',
      monto: monto,
      balanceAnterior,
      balanceResultante,
      fecha: new Date().toISOString().split('T')[0],
      hora: new Date().toTimeString().split(' ')[0].substring(0, 5),
      descripcion: `Ajuste manual: ${razon}`,
    };

    setMovimientos((prev) => [...prev, nuevoMovimiento]);
    try {
      const keyMov = `movimientos_${id}`;
      const raw = localStorage.getItem(keyMov);
      const list = raw ? JSON.parse(raw) : [];
      list.unshift(nuevoMovimiento);
      localStorage.setItem(keyMov, JSON.stringify(list));
      const rawSis = localStorage.getItem('movimientos_sistema');
      const listSis = rawSis ? JSON.parse(rawSis) : [];
      listSis.unshift(nuevoMovimiento);
      localStorage.setItem('movimientos_sistema', JSON.stringify(listSis));
    } catch {
      // ignore
    }
    agregarAuditLog({
      usuarioId: 'admin',
      usuarioTipo: 'admin',
      accion: 'ajustar_saldo',
      entidadTipo: 'jugador',
      entidadId: id,
      cambiosNuevos: { monto, razon, balanceAnterior, balanceResultante },
    });
  };

  // Cajeros
  const obtenerCajeros = (): Cajero[] => {
    return [...cajeros];
  };

  const crearCajero = async (datos: Omit<Cajero, 'id' | 'fechaCreacion'>): Promise<Cajero> => {
    const nuevoCajero: Cajero = {
      diaCierreSemanal: 0,
      horaCorteLiquidacion: '18:00',
      tipoLiquidacion: 'semanal',
      estadoLiquidacionConfig: 'activa',
      ...datos,
      id: `c${Date.now()}`,
      fechaCreacion: new Date().toISOString().split('T')[0],
    };
    setCajeros((prev) => [...prev, nuevoCajero]);
    
    // Sincronizar con el sistema de cajeros (cajeros_sistema)
    const cajerosSistema = localStorage.getItem('cajeros_sistema');
    if (cajerosSistema) {
      try {
        const cajeros = JSON.parse(cajerosSistema);
        cajeros.push(nuevoCajero);
        localStorage.setItem('cajeros_sistema', JSON.stringify(cajeros));
      } catch (e) {
        console.error('Error sincronizando cajero con sistema:', e);
      }
    } else {
      // Si no existe, crear la lista
      localStorage.setItem('cajeros_sistema', JSON.stringify([nuevoCajero]));
    }
    
    agregarAuditLog({
      usuarioId: 'admin',
      usuarioTipo: 'admin',
      accion: 'crear_cajero',
      entidadTipo: 'cajero',
      entidadId: nuevoCajero.id,
      cambiosNuevos: nuevoCajero,
    });
    
    return nuevoCajero;
  };

  const actualizarCajero = async (id: string, datos: Partial<Cajero>): Promise<void> => {
    setCajeros((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...datos } : c))
    );
    
    // Actualizar también en localStorage
    const cajerosActualizados = cajeros.map((c) => (c.id === id ? { ...c, ...datos } : c));
    localStorage.setItem('admin_cajeros', JSON.stringify(cajerosActualizados));
    
    // Sincronizar con cajeros_sistema
    const cajerosSistema = localStorage.getItem('cajeros_sistema');
    if (cajerosSistema) {
      try {
        const cajeros = JSON.parse(cajerosSistema);
        const cajerosActualizadosSistema = cajeros.map((c: Cajero) => (c.id === id ? { ...c, ...datos } : c));
        localStorage.setItem('cajeros_sistema', JSON.stringify(cajerosActualizadosSistema));
      } catch (e) {
        console.error('Error sincronizando cajero con sistema:', e);
      }
    }
    
    agregarAuditLog({
      usuarioId: 'admin',
      usuarioTipo: 'admin',
      accion: 'actualizar_cajero',
      entidadTipo: 'cajero',
      entidadId: id,
      cambiosNuevos: datos,
    });
  };

  const pagarComisionCajero = async (
    cajeroId: string,
    monto: number,
    metodoPago: 'efectivo' | 'transferencia' | 'cheque' | 'otro',
    nota?: string
  ): Promise<void> => {
    // Obtener el cajero actual del estado
    const cajeroActual = cajeros.find((c) => c.id === cajeroId);
    if (!cajeroActual) {
      throw new Error('Cajero no encontrado');
    }

    // Convertir monto a puntos (1 dólar = 100 puntos)
    const montoEnPuntos = Math.round(monto * 100);

    const comisionAcumulada = cajeroActual.comisionAcumulada || 0;
    const comisionPagada = cajeroActual.comisionPagada || 0;
    const comisionAdeudada = comisionAcumulada - comisionPagada;

    if (montoEnPuntos > comisionAdeudada) {
      throw new Error(`El monto a pagar ($${monto.toFixed(2)}) no puede ser mayor a la comisión adeudada ($${(comisionAdeudada / 100).toFixed(2)})`);
    }

    const nuevaComisionPagada = comisionPagada + montoEnPuntos;

    await actualizarCajero(cajeroId, {
      comisionPagada: nuevaComisionPagada,
    });

    agregarAuditLog({
      usuarioId: 'admin',
      usuarioTipo: 'admin',
      accion: 'pagar_comision',
      entidadTipo: 'cajero',
      entidadId: cajeroId,
      cambiosNuevos: {
        montoPagado: montoEnPuntos,
        metodoPago,
        nota,
        comisionPagadaAnterior: comisionPagada,
        comisionPagadaNueva: nuevaComisionPagada,
      },
    });
  };

  // Loterías
  const crearLoteria = async (datos: Omit<Lotería, 'id'>): Promise<Lotería> => {
    const nuevaLoteria: Lotería = {
      ...datos,
      id: `l${Date.now()}`,
    };
    setLoterias((prev) => [...prev, nuevaLoteria]);
    return nuevaLoteria;
  };

  const actualizarLoteria = async (id: string, datos: Partial<Lotería>): Promise<void> => {
    setLoterias((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...datos } : l))
    );
  };

  // Sorteos
  const crearSorteo = async (datos: Omit<Sorteo, 'id'>): Promise<Sorteo> => {
    const nuevoSorteo: Sorteo = {
      ...datos,
      id: `s${Date.now()}`,
    };
    setSorteos((prev) => [...prev, nuevoSorteo]);
    return nuevoSorteo;
  };

  const actualizarSorteo = async (id: string, datos: Partial<Sorteo>): Promise<void> => {
    setSorteos((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...datos } : s))
    );
  };

  // Tickets
  const obtenerTickets = (filtros?: FiltrosTickets): Ticket[] => {
    let resultado = [...tickets];

    if (filtros?.jugadorId) {
      resultado = resultado.filter((t) => t.jugadorId === filtros.jugadorId);
    }

    if (filtros?.estado) {
      resultado = resultado.filter((t) => t.estado === filtros.estado);
    }

    if (filtros?.fechaDesde) {
      resultado = resultado.filter((t) => t.fecha >= filtros.fechaDesde!);
    }

    if (filtros?.fechaHasta) {
      resultado = resultado.filter((t) => t.fecha <= filtros.fechaHasta!);
    }

    return resultado;
  };

  const crearTicket = async (jugadorId: string, jugadas: Jugada[], montoTotal: number): Promise<Ticket> => {
    const jugador = jugadores.find((j) => j.id === jugadorId);
    if (!jugador) throw new Error('Jugador no encontrado');

    // Validar restricciones y exposición: rechazar si alguna jugada está bloqueada
    const restriccionesConCalculo = getRestriccionesConCalculo(tickets, loterias || []);
    for (const j of jugadas) {
      const clave = claveJugada(j.tipoApuesta, j.numeros || []);
      if (estaJugadaBloqueada(restriccionesConCalculo, j.tipoApuesta, clave, j.loteriaId)) {
        const display = clave.includes('-') ? clave.replace(/-/g, ' - ') : clave;
        throw new Error(`La jugada ${display} está bloqueada por restricción de exposición o límite de venta.`);
      }
    }

    const ahora = new Date();
    const fecha = ahora.toISOString().split('T')[0];
    const hora = ahora.toTimeString().slice(0, 5);

    // Obtener fecha y hora del sorteo de la primera jugada
    const primeraJugada = jugadas[0];
    const sorteo = sorteos.find((s) => s.id === primeraJugada.sorteoId) || {
      fecha,
      hora: '14:30',
    };

    const nuevoTicket: Ticket = {
      id: Date.now().toString(),
      numero: `T-${String(Date.now()).slice(-6)}`,
      jugadorId,
      fecha,
      hora,
      jugadas,
      montoTotal,
      estado: 'pendiente',
      sorteoFecha: sorteo.fecha || fecha,
      sorteoHora: sorteo.hora || '14:30',
    };

    const nuevosTickets = [nuevoTicket, ...tickets];
    setTickets(nuevosTickets);
    
    // Guardar en localStorage
    localStorage.setItem('admin_tickets', JSON.stringify(nuevosTickets));
    
    // También guardar en tickets_sistema para compatibilidad
    const ticketsSistema = localStorage.getItem('tickets_sistema');
    if (ticketsSistema) {
      try {
        const todosLosTickets = JSON.parse(ticketsSistema);
        todosLosTickets.unshift(nuevoTicket);
        localStorage.setItem('tickets_sistema', JSON.stringify(todosLosTickets));
      } catch (e) {
        // Si hay error, crear nuevo array
        localStorage.setItem('tickets_sistema', JSON.stringify([nuevoTicket]));
      }
    } else {
      localStorage.setItem('tickets_sistema', JSON.stringify([nuevoTicket]));
    }

    // Guardar también en tickets del jugador
    const ticketsJugador = localStorage.getItem(`tickets_${jugadorId}`);
    if (ticketsJugador) {
      try {
        const ticketsJugadorArray = JSON.parse(ticketsJugador);
        ticketsJugadorArray.unshift(nuevoTicket);
        localStorage.setItem(`tickets_${jugadorId}`, JSON.stringify(ticketsJugadorArray));
      } catch (e) {
        localStorage.setItem(`tickets_${jugadorId}`, JSON.stringify([nuevoTicket]));
      }
    } else {
      localStorage.setItem(`tickets_${jugadorId}`, JSON.stringify([nuevoTicket]));
    }

    // Agregar movimiento de apuesta
    const nuevoMovimiento: Movimiento = {
      id: `m${Date.now()}`,
      jugadorId,
      tipo: 'apuesta',
      monto: -montoTotal,
      balanceAnterior: jugador.saldo,
      balanceResultante: jugador.saldo - montoTotal,
      fecha,
      hora,
      descripcion: `Apuesta - Ticket ${nuevoTicket.numero}`,
      ticketId: nuevoTicket.id,
    };

    const nuevosMovimientos = [nuevoMovimiento, ...movimientos];
    setMovimientos(nuevosMovimientos);

    // Actualizar saldo del jugador (una sola fuente de verdad; evita doble movimiento)
    const nuevoSaldo = jugador.saldo - montoTotal;
    setJugadores((prev) =>
      prev.map((j) => (j.id === jugadorId ? { ...j, saldo: nuevoSaldo } : j))
    );
    
    // Guardar movimientos
    const movimientosJugador = localStorage.getItem(`movimientos_${jugadorId}`);
    if (movimientosJugador) {
      try {
        const movimientosArray = JSON.parse(movimientosJugador);
        movimientosArray.unshift(nuevoMovimiento);
        localStorage.setItem(`movimientos_${jugadorId}`, JSON.stringify(movimientosArray));
      } catch (e) {
        localStorage.setItem(`movimientos_${jugadorId}`, JSON.stringify([nuevoMovimiento]));
      }
    } else {
      localStorage.setItem(`movimientos_${jugadorId}`, JSON.stringify([nuevoMovimiento]));
    }

    // Guardar movimientos admin
    const movimientosAdmin = localStorage.getItem('admin_movimientos');
    if (movimientosAdmin) {
      try {
        const movimientosAdminArray = JSON.parse(movimientosAdmin);
        movimientosAdminArray.unshift(nuevoMovimiento);
        localStorage.setItem('admin_movimientos', JSON.stringify(movimientosAdminArray));
      } catch (e) {
        localStorage.setItem('admin_movimientos', JSON.stringify([nuevoMovimiento]));
      }
    } else {
      localStorage.setItem('admin_movimientos', JSON.stringify([nuevoMovimiento]));
    }

    return nuevoTicket;
  };

  const actualizarTicket = async (id: string, datos: Partial<Ticket>): Promise<void> => {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...datos } : t))
    );
    agregarAuditLog({
      usuarioId: 'admin',
      usuarioTipo: 'admin',
      accion: 'actualizar_ticket',
      entidadTipo: 'ticket',
      entidadId: id,
      cambiosNuevos: datos,
    });
  };

  const cancelarTicket = async (id: string, razon: string): Promise<void> => {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, estado: 'cancelado' as const } : t))
    );
    agregarAuditLog({
      usuarioId: 'admin',
      usuarioTipo: 'admin',
      accion: 'cancelar_ticket',
      entidadTipo: 'ticket',
      entidadId: id,
      cambiosNuevos: { razon },
    });
  };

  const validarTicketGanador = async (id: string): Promise<void> => {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, estado: 'ganador' as const } : t))
    );
    agregarAuditLog({
      usuarioId: 'admin',
      usuarioTipo: 'admin',
      accion: 'validar_ticket_ganador',
      entidadTipo: 'ticket',
      entidadId: id,
    });
  };

  const marcarTicketPerdedor = async (id: string): Promise<void> => {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, estado: 'perdedor' as const } : t))
    );
    agregarAuditLog({
      usuarioId: 'admin',
      usuarioTipo: 'admin',
      accion: 'marcar_ticket_perdedor',
      entidadTipo: 'ticket',
      entidadId: id,
    });
  };

  // Movimientos
  const obtenerMovimientos = (jugadorId?: string): Movimiento[] => {
    if (jugadorId) {
      return movimientos.filter((m) => m.jugadorId === jugadorId);
    }
    return [...movimientos];
  };

  // Estadísticas
  const obtenerEstadisticas = (): EstadisticasAdmin => {
    const hoy = new Date().toISOString().split('T')[0];
    const ticketsHoy = tickets.filter((t) => t.fecha === hoy);
    const jugadoresActivos = jugadores.filter((j) => j.estado === 'activo').length;
    const jugadoresBloqueados = jugadores.filter((j) => j.estado === 'bloqueado').length;

    // Calcular ventas últimos 7 días
    const ventasUltimos7Dias = [];
    for (let i = 6; i >= 0; i--) {
      const fecha = new Date();
      fecha.setDate(fecha.getDate() - i);
      const fechaStr = fecha.toISOString().split('T')[0];
      const ticketsDia = tickets.filter((t) => t.fecha === fechaStr);
      ventasUltimos7Dias.push({
        fecha: fechaStr,
        monto: ticketsDia.reduce((sum, t) => sum + t.montoTotal, 0),
        cantidad: ticketsDia.length,
      });
    }

    return {
      jugadoresActivos,
      jugadoresBloqueados,
      totalJugadores: jugadores.length,
      cajerosActivos: cajeros.filter((c) => c.estado === 'activo').length,
      ticketsHoy: ticketsHoy.length,
      montoTicketsHoy: ticketsHoy.reduce((sum, t) => sum + t.montoTotal, 0),
      ventasDia: ticketsHoy.reduce((sum, t) => sum + t.montoTotal, 0) / 100,
      recargasDia: movimientos
        .filter((m) => m.tipo === 'recarga' && m.fecha === hoy)
        .reduce((sum, m) => sum + m.monto, 0),
      ticketsPendientes: tickets.filter((t) => t.estado === 'pendiente').length,
      ventasUltimos7Dias,
    };
  };

  const sincronizarLiquidacionesSemanales = () => {
    setLiquidaciones((prev) => {
      const existingIds = new Set(prev.map((l) => l.id));
      const out = [...prev];
      const cajerosLiq = cajeros.filter((c) => c.rol !== 'admin');
      for (const c of cajerosLiq) {
        if (c.estadoLiquidacionConfig === 'pausa') continue;
        const dia = c.diaCierreSemanal ?? 0;
        const hora = c.horaCorteLiquidacion ?? '18:00';
        let ref = new Date();
        for (let w = 0; w < 20; w++) {
          const { desdeStr, hastaStr } = periodoSemanaAnterior(dia, hora, ref);
          const id = `liq-${c.id}-${hastaStr}`;
          if (!existingIds.has(id)) {
            const jids = jugadoresDeCajero(jugadores, c.id);
            const metrics = agregarMetricasLiquidacion(c, jids, movimientos, tickets, desdeStr, hastaStr);
            const corteFin = new Date(`${hastaStr}T${hora}:00`);
            const estadoIni: EstadoLiquidacionSemanal =
              corteFin.getTime() < Date.now() ? 'pendiente' : 'borrador';
            const liq: LiquidacionSemanal = {
              id,
              cajeroId: c.id,
              periodoDesde: metrics.periodoDesde,
              periodoHasta: metrics.periodoHasta,
              diaCierre: metrics.diaCierre,
              horaCorte: metrics.horaCorte,
              tipoLiquidacion: metrics.tipoLiquidacion,
              totalRecargado: metrics.totalRecargado,
              totalJugado: metrics.totalJugado,
              ventasPorTipo: metrics.ventasPorTipo,
              premiosPagados: metrics.premiosPagados,
              comisionGenerada: metrics.comisionGenerada,
              comisionPagadaLiquidacion: 0,
              comisionPendiente: metrics.comisionPendiente,
              ajustes: metrics.ajustes,
              balancePorEntregar: metrics.balancePorEntregar,
              estado: estadoIni,
              congelada: false,
              fechaGeneracion: new Date().toISOString().split('T')[0],
              horaGeneracion: new Date().toTimeString().slice(0, 5),
              pagos: [],
              ajustesLiquidacion: [],
              porcentajeComisionAplicado: metrics.porcentajeComisionAplicado,
            };
            out.push(liq);
            existingIds.add(id);
          }
          ref = new Date(desdeStr + 'T12:00:00');
          ref.setDate(ref.getDate() - 1);
        }
      }
      const merged = out.map((l) => {
        if (l.congelada && l.estado !== 'reabierta') return l;
        if (!['borrador', 'pendiente', 'reabierta'].includes(l.estado)) return l;
        const c = cajeros.find((x) => x.id === l.cajeroId);
        if (!c) return l;
        const jids = jugadoresDeCajero(jugadores, c.id);
        const m = agregarMetricasLiquidacion(c, jids, movimientos, tickets, l.periodoDesde, l.periodoHasta);
        const ajustesExtra = l.ajustesLiquidacion.reduce((s, a) => s + a.monto, 0);
        const pagado = l.comisionPagadaLiquidacion;
        return {
          ...l,
          totalRecargado: m.totalRecargado,
          totalJugado: m.totalJugado,
          ventasPorTipo: m.ventasPorTipo,
          premiosPagados: m.premiosPagados,
          comisionGenerada: m.comisionGenerada,
          comisionPendiente: Math.max(0, m.comisionGenerada - pagado),
          ajustes: m.ajustes,
          balancePorEntregar: m.totalRecargado - m.premiosPagados - pagado + m.ajustes + ajustesExtra,
          porcentajeComisionAplicado: m.porcentajeComisionAplicado,
        };
      });
      return merged.sort(
        (a, b) => b.periodoHasta.localeCompare(a.periodoHasta) || a.cajeroId.localeCompare(b.cajeroId)
      );
    });
  };

  const obtenerLiquidacionesCajero = (cajeroId: string) =>
    liquidaciones.filter((l) => l.cajeroId === cajeroId).sort((a, b) => b.periodoHasta.localeCompare(a.periodoHasta));

  const auditLiq = (accion: string, id: string, cambios: object) => {
    agregarAuditLog({
      usuarioId: 'admin',
      usuarioTipo: 'admin',
      accion,
      entidadTipo: 'liquidacion_semanal',
      entidadId: id,
      cambiosNuevos: cambios,
    });
  };

  const aprobarLiquidacion = async (id: string) => {
    setLiquidaciones((prev) =>
      prev.map((l) =>
        l.id === id && (l.estado === 'pendiente' || l.estado === 'borrador')
          ? { ...l, estado: 'pendiente' as const, congelada: false }
          : l
      )
    );
    auditLiq('liquidacion_aprobar', id, {});
  };

  const cerrarLiquidacion = async (id: string, saldoCajaDeclarado?: number) => {
    setLiquidaciones((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        const diff =
          saldoCajaDeclarado != null ? Math.round(saldoCajaDeclarado * 100) - l.balancePorEntregar : undefined;
        return {
          ...l,
          estado: 'cerrada' as const,
          congelada: true,
          fechaCierre: new Date().toISOString().split('T')[0],
          saldoCajaDeclarado: saldoCajaDeclarado != null ? Math.round(saldoCajaDeclarado * 100) : l.saldoCajaDeclarado,
          diferenciaCaja: diff,
        };
      })
    );
    auditLiq('liquidacion_cerrar', id, { saldoCajaDeclarado });
  };

  const registrarPagoLiquidacion = async (id: string, montoPts: number, nota?: string, metodo?: string) => {
    setLiquidaciones((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        if (l.congelada && l.estado !== 'reabierta') return l;
        const pago = {
          id: `pago-${Date.now()}`,
          monto: montoPts,
          fecha: new Date().toISOString().split('T')[0],
          hora: new Date().toTimeString().slice(0, 5),
          nota,
          metodo,
        };
        const pagado = l.comisionPagadaLiquidacion + montoPts;
        const pend = Math.max(0, l.comisionGenerada - pagado);
        const bal = l.totalRecargado - l.premiosPagados - pagado + l.ajustes + l.ajustesLiquidacion.reduce((s, a) => s + a.monto, 0);
        let estado: EstadoLiquidacionSemanal = l.estado;
        if (pagado >= l.comisionGenerada && l.estado !== 'reabierta') estado = 'pagada';
        else if (pagado > 0) estado = 'parcial';
        return {
          ...l,
          pagos: [...l.pagos, pago],
          comisionPagadaLiquidacion: pagado,
          comisionPendiente: pend,
          balancePorEntregar: bal,
          estado,
        };
      })
    );
    auditLiq('liquidacion_pago', id, { montoPts, nota });
  };

  const aplicarAjusteLiquidacion = async (id: string, montoPts: number, motivo: string) => {
    setLiquidaciones((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        const adj = {
          id: `adj-${Date.now()}`,
          monto: montoPts,
          motivo,
          fecha: new Date().toISOString().split('T')[0],
          hora: new Date().toTimeString().slice(0, 5),
          usuarioAdmin: 'admin',
        };
        const ajustesExtra = l.ajustesLiquidacion.reduce((s, a) => s + a.monto, 0) + montoPts;
        const bal = l.totalRecargado - l.premiosPagados - l.comisionPagadaLiquidacion + l.ajustes + ajustesExtra;
        return {
          ...l,
          ajustesLiquidacion: [...l.ajustesLiquidacion, adj],
          balancePorEntregar: bal,
        };
      })
    );
    auditLiq('liquidacion_ajuste', id, { montoPts, motivo });
  };

  const reabrirLiquidacion = async (id: string, motivo: string) => {
    setLiquidaciones((prev) =>
      prev.map((l) =>
        l.id === id
          ? { ...l, estado: 'reabierta' as const, congelada: false }
          : l
      )
    );
    auditLiq('liquidacion_reabrir', id, { motivo });
  };

  const marcarVencidaLiquidacion = async (id: string) => {
    setLiquidaciones((prev) =>
      prev.map((l) => (l.id === id ? { ...l, estado: 'vencida' as const } : l))
    );
    auditLiq('liquidacion_vencida', id, {});
  };

  const exportarLiquidacionCSV = (id: string): string => {
    const l = liquidaciones.find((x) => x.id === id);
    if (!l) return '';
    const rows = [
      ['Cajero', l.cajeroId],
      ['Periodo', `${l.periodoDesde} - ${l.periodoHasta}`],
      ['Recargado', l.totalRecargado],
      ['Jugado', l.totalJugado],
      ['Premios', l.premiosPagados],
      ['Comisión gen.', l.comisionGenerada],
      ['Comisión pag.', l.comisionPagadaLiquidacion],
      ['Balance', l.balancePorEntregar],
      ['Estado', l.estado],
    ];
    return rows.map((r) => r.join(',')).join('\n');
  };

  // Auditoría
  const agregarAuditLog = (log: Omit<AuditLog, 'id' | 'fecha' | 'hora'>): void => {
    const nuevoLog: AuditLog = {
      ...log,
      id: `audit-${Date.now()}`,
      fecha: new Date().toISOString().split('T')[0],
      hora: new Date().toTimeString().split(' ')[0].substring(0, 5),
    };
    setAuditLogs((prev) => [...prev, nuevoLog]);
  };

  return (
    <AdminDataContext.Provider
      value={{
        jugadores,
        obtenerJugadores,
        crearJugador,
        actualizarJugador,
        bloquearJugador,
        desbloquearJugador,
        ajustarSaldoJugador,
        cajeros,
        obtenerCajeros,
        crearCajero,
        actualizarCajero,
        pagarComisionCajero,
        loterias,
        crearLoteria,
        actualizarLoteria,
        sorteos,
        crearSorteo,
        actualizarSorteo,
        obtenerSorteos: () => [...sorteos],
        tickets,
        obtenerTickets,
        crearTicket,
        actualizarTicket,
        cancelarTicket,
        validarTicketGanador,
        marcarTicketPerdedor,
        movimientos,
        obtenerMovimientos,
        obtenerEstadisticas,
        auditLogs,
        agregarAuditLog,
        liquidaciones,
        sincronizarLiquidacionesSemanales,
        obtenerLiquidacionesCajero,
        aprobarLiquidacion,
        cerrarLiquidacion,
        registrarPagoLiquidacion,
        aplicarAjusteLiquidacion,
        reabrirLiquidacion,
        marcarVencidaLiquidacion,
        exportarLiquidacionCSV,
      }}
    >
      {children}
    </AdminDataContext.Provider>
  );
};
