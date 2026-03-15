import React, { createContext, useContext, useState, useEffect } from 'react';
import { Jugador, Movimiento, RecargaCajero, ComisionCajero, Ticket, ResumenVenta } from '../types';
import { useCajeroAuth } from './CajeroAuthContext';

interface CajeroDataContextType {
  jugadores: Jugador[];
  movimientos: Movimiento[];
  recargas: RecargaCajero[];
  comisiones: ComisionCajero[];
  tickets: Ticket[];
  buscarJugador: (termino: string) => Jugador[];
  obtenerJugador: (id: string) => Jugador | undefined;
  obtenerMovimientosJugador: (jugadorId: string) => Movimiento[];
  recargarSaldoJugador: (jugadorId: string, monto: number, metodoPago: string, descripcion?: string) => { exito: boolean; mensaje: string };
  bloquearJugador: (jugadorId: string, razon: string) => { exito: boolean; mensaje: string };
  desbloquearJugador: (jugadorId: string, razon: string) => { exito: boolean; mensaje: string };
  ajustarSaldoJugador: (jugadorId: string, monto: number, tipo: 'positivo' | 'negativo', razon: string, referencia?: string) => { exito: boolean; mensaje: string };
  crearJugador: (datos: { nombre: string; usuario: string; telefono: string; contraseña: string; saldo?: number }) => { exito: boolean; mensaje: string; jugador?: Jugador };
  obtenerComisionesCajero: (cajeroId: string, fechaInicio?: string, fechaFin?: string) => ComisionCajero[];
  obtenerComisionAcumulada: (cajeroId: string) => number;
  obtenerTodosLosTickets: () => Ticket[];
  generarResumenVenta: (fechaInicio: string, fechaFin: string, balanceInicial: number) => ResumenVenta;
  obtenerEstadisticas: () => {
    totalRecargasHoy: number;
    montoRecargasHoy: number;
    totalJugadores: number;
    recargasUltimos7Dias: { fecha: string; cantidad: number; monto: number }[];
    comisionHoy: number;
    comisionSemana: number;
    comisionMes: number;
    comisionAcumulada: number;
  };
}

const CajeroDataContext = createContext<CajeroDataContextType | undefined>(undefined);

export const useCajeroData = () => {
  const context = useContext(CajeroDataContext);
  if (!context) {
    throw new Error('useCajeroData debe usarse dentro de CajeroDataProvider');
  }
  return context;
};

export const CajeroDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { cajero } = useCajeroAuth();
  const [jugadores, setJugadores] = useState<Jugador[]>([]);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [recargas, setRecargas] = useState<RecargaCajero[]>([]);
  const [comisiones, setComisiones] = useState<ComisionCajero[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);

  useEffect(() => {
    if (cajero) {
      // Cargar datos guardados
      const savedJugadores = localStorage.getItem('jugadores_sistema');
      const savedMovimientos = localStorage.getItem('movimientos_sistema');
      const savedRecargas = localStorage.getItem('recargas_sistema');
      const savedComisiones = localStorage.getItem('comisiones_sistema');
      const savedTickets = localStorage.getItem('tickets_sistema');

      if (savedJugadores) {
        setJugadores(JSON.parse(savedJugadores));
      } else {
        setJugadores([]);
      }

      if (savedMovimientos) {
        setMovimientos(JSON.parse(savedMovimientos));
      } else {
        setMovimientos([]);
      }

      if (savedRecargas) {
        setRecargas(JSON.parse(savedRecargas));
      } else {
        setRecargas([]);
      }

      if (savedComisiones) {
        setComisiones(JSON.parse(savedComisiones));
      } else {
        setComisiones([]);
      }
    }
  }, [cajero]);

  // Cargar tickets después de que los jugadores estén cargados
  useEffect(() => {
    if (cajero && jugadores.length > 0) {
      const cargarTicketsDesdeJugadores = () => {
        const todosLosTickets: Ticket[] = [];
        jugadores.forEach((jugador) => {
          const ticketsJugador = localStorage.getItem(`tickets_${jugador.id}`);
          if (ticketsJugador) {
            try {
              const tickets = JSON.parse(ticketsJugador);
              todosLosTickets.push(...tickets);
            } catch (e) {
              console.error(`Error cargando tickets de jugador ${jugador.id}:`, e);
            }
          }
        });
        setTickets(todosLosTickets);
        localStorage.setItem('tickets_sistema', JSON.stringify(todosLosTickets));
      };

      const savedTickets = localStorage.getItem('tickets_sistema');
      if (savedTickets) {
        try {
          setTickets(JSON.parse(savedTickets));
        } catch (e) {
          console.error('Error cargando tickets del sistema:', e);
          cargarTicketsDesdeJugadores();
        }
      } else {
        cargarTicketsDesdeJugadores();
      }
    }
  }, [cajero, jugadores]);

  const buscarJugador = (termino: string): Jugador[] => {
    if (!termino.trim()) return [];
    const terminoLower = termino.toLowerCase();
    return jugadores.filter(
      (j) =>
        j.nombre.toLowerCase().includes(terminoLower) ||
        j.usuario.toLowerCase().includes(terminoLower) ||
        j.telefono.includes(termino) ||
        j.id === termino
    );
  };

  const obtenerJugador = (id: string): Jugador | undefined => {
    return jugadores.find((j) => j.id === id);
  };

  const obtenerMovimientosJugador = (jugadorId: string): Movimiento[] => {
    return movimientos.filter((m) => m.jugadorId === jugadorId);
  };

  const recargarSaldoJugador = (
    jugadorId: string,
    monto: number,
    metodoPago: string,
    descripcion?: string
  ): { exito: boolean; mensaje: string } => {
    if (!cajero) {
      return { exito: false, mensaje: 'No hay cajero autenticado' };
    }

    const jugador = jugadores.find((j) => j.id === jugadorId);
    if (!jugador) {
      return { exito: false, mensaje: 'Jugador no encontrado' };
    }

    if (jugador.estado === 'bloqueado') {
      return { exito: false, mensaje: 'El jugador está bloqueado' };
    }

    if (monto <= 0) {
      return { exito: false, mensaje: 'El monto debe ser mayor a 0' };
    }

    // Actualizar saldo del jugador
    const balanceAnterior = jugador.saldo;
    const balanceResultante = balanceAnterior + monto;
    const jugadorActualizado = { ...jugador, saldo: balanceResultante };

    const jugadoresActualizados = jugadores.map((j) =>
      j.id === jugadorId ? jugadorActualizado : j
    );
    setJugadores(jugadoresActualizados);
    localStorage.setItem('jugadores_sistema', JSON.stringify(jugadoresActualizados));
    localStorage.setItem('admin_jugadores', JSON.stringify(jugadoresActualizados));

    // Crear movimiento
    const ahora = new Date();
    const nuevoMovimiento: Movimiento = {
      id: `mov-${Date.now()}`,
      jugadorId: jugadorId,
      tipo: 'recarga',
      monto,
      balanceAnterior,
      balanceResultante,
      fecha: ahora.toISOString().split('T')[0],
      hora: ahora.toTimeString().slice(0, 5),
      descripcion: descripcion || `Recarga de ${monto} puntos`,
      cajeroId: cajero.id,
      metodoPago: metodoPago as 'efectivo' | 'transferencia' | 'tarjeta' | 'otro',
    };

    const movimientosActualizados = [nuevoMovimiento, ...movimientos];
    setMovimientos(movimientosActualizados);
    localStorage.setItem('movimientos_sistema', JSON.stringify(movimientosActualizados));

    // Crear registro de recarga
    const nuevaRecarga: RecargaCajero = {
      id: `rec-${Date.now()}`,
      jugadorId: jugadorId,
      cajeroId: cajero.id,
      monto,
      metodoPago: metodoPago as 'efectivo' | 'transferencia' | 'tarjeta' | 'otro',
      fecha: ahora.toISOString().split('T')[0],
      hora: ahora.toTimeString().slice(0, 5),
      descripcion: descripcion || `Recarga de ${monto} puntos`,
      estado: 'completada',
    };

    const recargasActualizadas = [nuevaRecarga, ...recargas];
    setRecargas(recargasActualizadas);
    localStorage.setItem('recargas_sistema', JSON.stringify(recargasActualizadas));

    // Calcular y registrar comisión
    const porcentajeComision = cajero.porcentajeComision || 0;
    const montoComision = (monto * porcentajeComision) / 100;

    if (montoComision > 0) {
      const nuevaComision: ComisionCajero = {
        id: `com-${Date.now()}`,
        cajeroId: cajero.id,
        recargaId: nuevaRecarga.id,
        jugadorId: jugadorId,
        montoRecarga: monto,
        porcentajeAplicado: porcentajeComision,
        montoComision: montoComision,
        fecha: ahora.toISOString().split('T')[0],
        hora: ahora.toTimeString().slice(0, 5),
        estado: 'pendiente',
        metodoPagoRecarga: metodoPago as 'efectivo' | 'transferencia' | 'tarjeta' | 'otro',
      };

      const comisionesActualizadas = [nuevaComision, ...comisiones];
      setComisiones(comisionesActualizadas);
      localStorage.setItem('comisiones_sistema', JSON.stringify(comisionesActualizadas));

      // Actualizar comisión acumulada del cajero
      const cajeroActualizado = {
        ...cajero,
        comisionAcumulada: (cajero.comisionAcumulada || 0) + montoComision,
      };
      localStorage.setItem('cajero', JSON.stringify(cajeroActualizado));
    }

    return {
      exito: true,
      mensaje: `Recarga de ${monto.toLocaleString()} pts procesada exitosamente. Nuevo saldo: ${balanceResultante.toLocaleString()} pts${montoComision > 0 ? `. Comisión ganada: ${montoComision.toLocaleString()} pts (${porcentajeComision}%)` : ''}`,
    };
  };

  const bloquearJugador = (
    jugadorId: string,
    razon: string
  ): { exito: boolean; mensaje: string } => {
    if (!cajero) {
      return { exito: false, mensaje: 'No hay cajero autenticado' };
    }

    if (!razon.trim()) {
      return { exito: false, mensaje: 'Debe proporcionar una razón para bloquear' };
    }

    const jugador = jugadores.find((j) => j.id === jugadorId);
    if (!jugador) {
      return { exito: false, mensaje: 'Jugador no encontrado' };
    }

    if (jugador.estado === 'bloqueado') {
      return { exito: false, mensaje: 'El jugador ya está bloqueado' };
    }

    // Actualizar estado del jugador
    const jugadorActualizado = { ...jugador, estado: 'bloqueado' as const };
    const jugadoresActualizados = jugadores.map((j) =>
      j.id === jugadorId ? jugadorActualizado : j
    );
    setJugadores(jugadoresActualizados);
    localStorage.setItem('jugadores_sistema', JSON.stringify(jugadoresActualizados));
    localStorage.setItem('admin_jugadores', JSON.stringify(jugadoresActualizados));

    // Registrar movimiento de auditoría
    const ahora = new Date();
    const movimientoAuditoria: Movimiento = {
      id: `audit-${Date.now()}`,
      jugadorId: jugadorId,
      tipo: 'ajuste',
      monto: 0,
      balanceAnterior: jugador.saldo,
      balanceResultante: jugador.saldo,
      fecha: ahora.toISOString().split('T')[0],
      hora: ahora.toTimeString().slice(0, 5),
      descripcion: `Jugador bloqueado. Razón: ${razon}`,
      cajeroId: cajero.id,
    };

    const movimientosActualizados = [movimientoAuditoria, ...movimientos];
    setMovimientos(movimientosActualizados);
    localStorage.setItem('movimientos_sistema', JSON.stringify(movimientosActualizados));

    return {
      exito: true,
      mensaje: `Jugador ${jugador.nombre} bloqueado exitosamente`,
    };
  };

  const desbloquearJugador = (
    jugadorId: string,
    razon: string
  ): { exito: boolean; mensaje: string } => {
    if (!cajero) {
      return { exito: false, mensaje: 'No hay cajero autenticado' };
    }

    if (!razon.trim()) {
      return { exito: false, mensaje: 'Debe proporcionar una razón para desbloquear' };
    }

    const jugador = jugadores.find((j) => j.id === jugadorId);
    if (!jugador) {
      return { exito: false, mensaje: 'Jugador no encontrado' };
    }

    if (jugador.estado === 'activo') {
      return { exito: false, mensaje: 'El jugador ya está activo' };
    }

    // Actualizar estado del jugador
    const jugadorActualizado = { ...jugador, estado: 'activo' as const };
    const jugadoresActualizados = jugadores.map((j) =>
      j.id === jugadorId ? jugadorActualizado : j
    );
    setJugadores(jugadoresActualizados);
    localStorage.setItem('jugadores_sistema', JSON.stringify(jugadoresActualizados));
    localStorage.setItem('admin_jugadores', JSON.stringify(jugadoresActualizados));

    // Registrar movimiento de auditoría
    const ahora = new Date();
    const movimientoAuditoria: Movimiento = {
      id: `audit-${Date.now()}`,
      jugadorId: jugadorId,
      tipo: 'ajuste',
      monto: 0,
      balanceAnterior: jugador.saldo,
      balanceResultante: jugador.saldo,
      fecha: ahora.toISOString().split('T')[0],
      hora: ahora.toTimeString().slice(0, 5),
      descripcion: `Jugador desbloqueado. Razón: ${razon}`,
      cajeroId: cajero.id,
    };

    const movimientosActualizados = [movimientoAuditoria, ...movimientos];
    setMovimientos(movimientosActualizados);
    localStorage.setItem('movimientos_sistema', JSON.stringify(movimientosActualizados));

    return {
      exito: true,
      mensaje: `Jugador ${jugador.nombre} desbloqueado exitosamente`,
    };
  };

  const ajustarSaldoJugador = (
    jugadorId: string,
    monto: number,
    tipo: 'positivo' | 'negativo',
    razon: string,
    referencia?: string
  ): { exito: boolean; mensaje: string } => {
    if (!cajero) {
      return { exito: false, mensaje: 'No hay cajero autenticado' };
    }

    if (!razon.trim()) {
      return { exito: false, mensaje: 'Debe proporcionar una razón para el ajuste' };
    }

    if (monto <= 0) {
      return { exito: false, mensaje: 'El monto debe ser mayor a 0' };
    }

    const jugador = jugadores.find((j) => j.id === jugadorId);
    if (!jugador) {
      return { exito: false, mensaje: 'Jugador no encontrado' };
    }

    // Calcular nuevo saldo
    const balanceAnterior = jugador.saldo;
    const ajuste = tipo === 'positivo' ? monto : -monto;
    const balanceResultante = balanceAnterior + ajuste;

    // Validar saldo negativo (permitir con justificación)
    if (balanceResultante < 0) {
      // En producción, esto podría requerir aprobación adicional
    }

    // Actualizar saldo del jugador
    const jugadorActualizado = { ...jugador, saldo: balanceResultante };
    const jugadoresActualizados = jugadores.map((j) =>
      j.id === jugadorId ? jugadorActualizado : j
    );
    setJugadores(jugadoresActualizados);
    localStorage.setItem('jugadores_sistema', JSON.stringify(jugadoresActualizados));
    localStorage.setItem('admin_jugadores', JSON.stringify(jugadoresActualizados));

    // Crear movimiento de ajuste
    const ahora = new Date();
    const nuevoMovimiento: Movimiento = {
      id: `ajuste-${Date.now()}`,
      jugadorId: jugadorId,
      tipo: 'ajuste',
      monto: ajuste,
      balanceAnterior,
      balanceResultante,
      fecha: ahora.toISOString().split('T')[0],
      hora: ahora.toTimeString().slice(0, 5),
      descripcion: `Ajuste ${tipo === 'positivo' ? 'positivo' : 'negativo'} de ${monto} pts. Razón: ${razon}${referencia ? `. Ref: ${referencia}` : ''}`,
      cajeroId: cajero.id,
    };

    const movimientosActualizados = [nuevoMovimiento, ...movimientos];
    setMovimientos(movimientosActualizados);
    localStorage.setItem('movimientos_sistema', JSON.stringify(movimientosActualizados));

    return {
      exito: true,
      mensaje: `Ajuste de ${ajuste > 0 ? '+' : ''}${ajuste.toLocaleString()} pts procesado exitosamente. Nuevo saldo: ${balanceResultante.toLocaleString()} pts`,
    };
  };

  const crearJugador = (datos: {
    nombre: string;
    usuario: string;
    telefono: string;
    contraseña: string;
    saldo?: number;
  }): { exito: boolean; mensaje: string; jugador?: Jugador } => {
    if (!cajero) {
      return { exito: false, mensaje: 'No hay cajero autenticado' };
    }
    const nombre = datos.nombre.trim();
    const usuario = datos.usuario.trim();
    const telefono = datos.telefono.trim();
    const contraseña = datos.contraseña || '';
    if (!nombre) return { exito: false, mensaje: 'El nombre es requerido' };
    if (!usuario) return { exito: false, mensaje: 'El usuario es requerido' };
    if (!telefono) return { exito: false, mensaje: 'El teléfono es requerido' };
    if (contraseña.length < 6) return { exito: false, mensaje: 'La contraseña debe tener al menos 6 caracteres' };
    const saldo = Math.max(0, datos.saldo ?? 0);
    const credencialesExistentes = localStorage.getItem('credenciales_jugadores');
    const credenciales = credencialesExistentes ? JSON.parse(credencialesExistentes) : {};
    if (credenciales[usuario]) {
      return { exito: false, mensaje: 'Este usuario ya existe. Elige otro.' };
    }
    const hoy = new Date().toISOString().split('T')[0];
    const nuevoJugador: Jugador = {
      id: `j${Date.now()}`,
      nombre,
      usuario,
      telefono,
      saldo,
      estado: 'activo',
      cajeroId: cajero.id,
      fechaCreacion: hoy,
    };
    const jugadoresActualizados = [...jugadores, nuevoJugador];
    setJugadores(jugadoresActualizados);
    localStorage.setItem('jugadores_sistema', JSON.stringify(jugadoresActualizados));
    localStorage.setItem('admin_jugadores', JSON.stringify(jugadoresActualizados));
    credenciales[usuario] = { jugadorId: nuevoJugador.id, contraseñaHash: btoa(contraseña) };
    localStorage.setItem('credenciales_jugadores', JSON.stringify(credenciales));
    return { exito: true, mensaje: `Jugador ${nombre} creado. Usuario: ${usuario}`, jugador: nuevoJugador };
  };

  const obtenerComisionesCajero = (
    cajeroId: string,
    fechaInicio?: string,
    fechaFin?: string
  ): ComisionCajero[] => {
    let comisionesFiltradas = comisiones.filter((c) => c.cajeroId === cajeroId && c.estado !== 'cancelada');

    if (fechaInicio) {
      comisionesFiltradas = comisionesFiltradas.filter((c) => c.fecha >= fechaInicio);
    }

    if (fechaFin) {
      comisionesFiltradas = comisionesFiltradas.filter((c) => c.fecha <= fechaFin);
    }

    return comisionesFiltradas.sort((a, b) => {
      const fechaA = new Date(`${a.fecha} ${a.hora}`).getTime();
      const fechaB = new Date(`${b.fecha} ${b.hora}`).getTime();
      return fechaB - fechaA;
    });
  };

  const obtenerComisionAcumulada = (cajeroId: string): number => {
    const comisionesCajero = comisiones.filter(
      (c) => c.cajeroId === cajeroId && c.estado === 'pendiente'
    );
    return comisionesCajero.reduce((sum, c) => sum + c.montoComision, 0);
  };

  const obtenerTodosLosTickets = (): Ticket[] => {
    // Si ya tenemos tickets cargados, devolverlos
    if (tickets.length > 0) {
      return tickets;
    }
    
    // Sincronizar tickets desde localStorage de todos los jugadores
    const todosLosTickets: Ticket[] = [];
    jugadores.forEach((jugador) => {
      const ticketsJugador = localStorage.getItem(`tickets_${jugador.id}`);
      if (ticketsJugador) {
        try {
          const tickets = JSON.parse(ticketsJugador);
          todosLosTickets.push(...tickets);
        } catch (e) {
          console.error(`Error cargando tickets de jugador ${jugador.id}:`, e);
        }
      }
    });
    
    // Actualizar estado y localStorage
    setTickets(todosLosTickets);
    localStorage.setItem('tickets_sistema', JSON.stringify(todosLosTickets));
    
    return todosLosTickets;
  };

  const generarResumenVenta = (
    fechaInicio: string,
    fechaFin: string,
    balanceInicial: number
  ): ResumenVenta => {
    const ahora = new Date();
    const fechaInicioDate = new Date(fechaInicio);
    const fechaFinDate = new Date(fechaFin);
    fechaFinDate.setHours(23, 59, 59, 999); // Incluir todo el día final

    // Obtener todos los tickets
    const todosLosTickets = obtenerTodosLosTickets();

    // Filtrar tickets del período
    const ticketsPeriodo = todosLosTickets.filter((t) => {
      const fechaTicket = new Date(t.fecha);
      return fechaTicket >= fechaInicioDate && fechaTicket <= fechaFinDate && t.estado !== 'cancelado';
    });

    // Calcular estadísticas de tickets
    const ticketsPendientes = ticketsPeriodo.filter((t) => t.estado === 'pendiente');
    const ticketsGanadores = ticketsPeriodo.filter((t) => t.estado === 'ganador');
    const ticketsPerdedores = ticketsPeriodo.filter((t) => t.estado === 'perdedor');

    const montoTicketsPendientes = ticketsPendientes.reduce((sum, t) => sum + t.montoTotal, 0);

    // Calcular venta (todos los tickets vendidos en el período)
    const venta = ticketsPeriodo.reduce((sum, t) => sum + t.montoTotal, 0);

    // Calcular recargas del período
    const recargasPeriodo = recargas.filter((r) => {
      const fechaRecarga = new Date(r.fecha);
      return fechaRecarga >= fechaInicioDate && fechaRecarga <= fechaFinDate && r.estado === 'completada';
    });
    const recargasTotal = recargasPeriodo.reduce((sum, r) => sum + r.monto, 0);

    // Calcular comisiones del período (pagadas)
    const comisionesPeriodo = comisiones.filter((c) => {
      const fechaComision = new Date(c.fecha);
      return fechaComision >= fechaInicioDate && fechaComision <= fechaFinDate && c.estado === 'pagada';
    });
    const comisionesTotal = comisionesPeriodo.reduce((sum, c) => sum + c.montoComision, 0);

    // Calcular premios del período
    const premiosPeriodo = movimientos.filter((m) => {
      const fechaMov = new Date(m.fecha);
      return fechaMov >= fechaInicioDate && fechaMov <= fechaFinDate && m.tipo === 'premio' && m.monto > 0;
    });
    const premiosTotal = premiosPeriodo.reduce((sum, m) => sum + m.monto, 0);

    // Calcular neto
    const neto = venta - comisionesTotal - premiosTotal;

    // Calcular balance final
    const balanceFinal = balanceInicial + neto;

    // Estadísticas adicionales
    const montosTickets = ticketsPeriodo.map((t) => t.montoTotal);
    const promedioTicket = montosTickets.length > 0 ? venta / montosTickets.length : 0;
    const ticketMasAlto = montosTickets.length > 0 ? Math.max(...montosTickets) : 0;
    const ticketMasBajo = montosTickets.length > 0 ? Math.min(...montosTickets) : 0;

    // Calcular balance a la fecha (balance actual del sistema)
    // Esto sería el balance inicial + todas las recargas - todas las comisiones pagadas - todos los premios pagados
    const balanceAFecha = balanceInicial + recargasTotal - comisionesTotal - premiosTotal;

    const resumen: ResumenVenta = {
      id: `resumen-${Date.now()}`,
      bancaId: cajero?.bancaId || 'banca-1',
      bancaNombre: 'ELITE 14', // TODO: Obtener de configuración
      bancaCodigo: 'bei-0014', // TODO: Obtener de configuración
      fecha: ahora.toISOString().split('T')[0],
      periodo: fechaInicio === fechaFin ? 'dia' : 'personalizado',
      fechaInicio,
      fechaFin,
      balanceInicial,
      balanceFinal,
      balanceAFecha,
      ticketsPendientes: ticketsPendientes.length,
      ticketsPerdedores: ticketsPerdedores.length,
      ticketsGanadores: ticketsGanadores.length,
      ticketsTotal: ticketsPeriodo.length,
      montoTicketsPendientes,
      venta,
      recargas: recargasTotal,
      comisiones: comisionesTotal,
      premios: premiosTotal,
      gastos: 0, // Por ahora sin gastos adicionales
      neto,
      promedioTicket,
      ticketMasAlto,
      ticketMasBajo,
      generadoPor: cajero?.id || 'sistema',
      fechaGeneracion: ahora.toISOString().split('T')[0],
      horaGeneracion: ahora.toTimeString().slice(0, 5),
    };

    return resumen;
  };

  const obtenerEstadisticas = () => {
    if (!cajero) {
      return {
        totalRecargasHoy: 0,
        montoRecargasHoy: 0,
        totalJugadores: 0,
        recargasUltimos7Dias: [],
        comisionHoy: 0,
        comisionSemana: 0,
        comisionMes: 0,
        comisionAcumulada: 0,
      };
    }

    const hoy = new Date().toISOString().split('T')[0];
    const recargasHoy = recargas.filter((r) => r.fecha === hoy && r.estado === 'completada' && r.cajeroId === cajero.id);
    const totalRecargasHoy = recargasHoy.length;
    const montoRecargasHoy = recargasHoy.reduce((sum, r) => sum + r.monto, 0);

    // Comisiones del día
    const comisionesHoy = comisiones.filter(
      (c) => c.cajeroId === cajero.id && c.fecha === hoy && c.estado === 'pendiente'
    );
    const comisionHoy = comisionesHoy.reduce((sum, c) => sum + c.montoComision, 0);

    // Comisiones de la semana (últimos 7 días)
    const fechaSemana = new Date();
    fechaSemana.setDate(fechaSemana.getDate() - 7);
    const fechaSemanaStr = fechaSemana.toISOString().split('T')[0];
    const comisionesSemana = comisiones.filter(
      (c) => c.cajeroId === cajero.id && c.fecha >= fechaSemanaStr && c.estado === 'pendiente'
    );
    const comisionSemana = comisionesSemana.reduce((sum, c) => sum + c.montoComision, 0);

    // Comisiones del mes
    const fechaMes = new Date();
    fechaMes.setDate(1);
    const fechaMesStr = fechaMes.toISOString().split('T')[0];
    const comisionesMes = comisiones.filter(
      (c) => c.cajeroId === cajero.id && c.fecha >= fechaMesStr && c.estado === 'pendiente'
    );
    const comisionMes = comisionesMes.reduce((sum, c) => sum + c.montoComision, 0);

    // Comisión acumulada total (pendiente)
    const comisionAcumulada = obtenerComisionAcumulada(cajero.id);

    // Últimos 7 días
    const ultimos7Dias: { fecha: string; cantidad: number; monto: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const fecha = new Date();
      fecha.setDate(fecha.getDate() - i);
      const fechaStr = fecha.toISOString().split('T')[0];
      const recargasDia = recargas.filter(
        (r) => r.fecha === fechaStr && r.estado === 'completada' && r.cajeroId === cajero.id
      );
      ultimos7Dias.push({
        fecha: fechaStr,
        cantidad: recargasDia.length,
        monto: recargasDia.reduce((sum, r) => sum + r.monto, 0),
      });
    }

    return {
      totalRecargasHoy,
      montoRecargasHoy,
      totalJugadores: jugadores.filter((j) => j.estado === 'activo').length,
      recargasUltimos7Dias: ultimos7Dias,
      comisionHoy,
      comisionSemana,
      comisionMes,
      comisionAcumulada,
    };
  };

  return (
    <CajeroDataContext.Provider
      value={{
        jugadores,
        movimientos,
        recargas,
        comisiones,
        tickets,
        buscarJugador,
        obtenerJugador,
        obtenerMovimientosJugador,
        recargarSaldoJugador,
        bloquearJugador,
        desbloquearJugador,
        ajustarSaldoJugador,
        crearJugador,
        obtenerComisionesCajero,
        obtenerComisionAcumulada,
        obtenerTodosLosTickets,
        generarResumenVenta,
        obtenerEstadisticas,
      }}
    >
      {children}
    </CajeroDataContext.Provider>
  );
};
