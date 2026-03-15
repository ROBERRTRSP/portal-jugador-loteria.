import React, { createContext, useContext, useState, useEffect } from 'react';
import { Ticket, Movimiento, Jugada } from '../types';
import { useAuth } from './AuthContext';
import { leerLoteriasSorteos } from '../data/mockData';
import { horaEfectivaSorteo, fechaHoraCierreSorteo } from '../utils/sorteoHorario';
import { appendMovimientoToSistema, appendMovimientoToAdmin, updateTicketInSistema } from '../utils/storageSync';

interface DataContextType {
  tickets: Ticket[];
  movimientos: Movimiento[];
  crearTicket: (jugadas: Jugada[], montoTotal: number) => Ticket;
  agregarMovimiento: (movimiento: Omit<Movimiento, 'id' | 'fecha' | 'hora'>) => void;
  actualizarSaldo: (monto: number) => void;
  recargarSaldo: (monto: number) => void;
  cancelarTicket: (ticketId: string) => { exito: boolean; mensaje: string };
  puedeCancelarTicket: (ticket: Ticket) => boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData debe usarse dentro de DataProvider');
  }
  return context;
};

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { jugador, actualizarJugador } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);

  useEffect(() => {
    if (jugador) {
      // Cargar datos guardados
      const savedTickets = localStorage.getItem(`tickets_${jugador.id}`);
      const savedMovimientos = localStorage.getItem(`movimientos_${jugador.id}`);
      
      if (savedTickets) {
        setTickets(JSON.parse(savedTickets));
      } else {
        setTickets([]);
      }

      if (savedMovimientos) {
        setMovimientos(JSON.parse(savedMovimientos));
      } else {
        setMovimientos([]);
      }
    }
  }, [jugador]);

  const crearTicket = (jugadas: Jugada[], montoTotal: number): Ticket => {
    if (!jugador) throw new Error('No hay jugador autenticado');

    const ahora = new Date();
    const fecha = ahora.toISOString().split('T')[0];
    const hora = ahora.toTimeString().slice(0, 5);

    // Obtener fecha y hora del sorteo de la primera jugada
    const primeraJugada = jugadas[0];
    const cat = leerLoteriasSorteos();
    const sorteo = cat.sorteos.find((s) => s.id === primeraJugada.sorteoId) || {
      fecha,
      hora: '14:30',
    };
    const horaTicket = 'hora' in sorteo && sorteo.hora ? horaEfectivaSorteo(sorteo as import('../types').Sorteo) : '14:30';

    const nuevoTicket: Ticket = {
      id: Date.now().toString(),
      numero: `T-${String(Date.now()).slice(-6)}`,
      jugadorId: jugador.id,
      fecha,
      hora,
      jugadas,
      montoTotal,
      estado: 'pendiente',
      sorteoFecha: sorteo.fecha || fecha,
      sorteoHora: horaTicket,
    };

    const nuevosTickets = [nuevoTicket, ...tickets];
    setTickets(nuevosTickets);
    localStorage.setItem(`tickets_${jugador.id}`, JSON.stringify(nuevosTickets));
    
    // Actualizar también tickets_sistema para el panel de cajero
    const ticketsSistema = localStorage.getItem('tickets_sistema');
    if (ticketsSistema) {
      try {
        const todosLosTickets = JSON.parse(ticketsSistema);
        todosLosTickets.unshift(nuevoTicket);
        localStorage.setItem('tickets_sistema', JSON.stringify(todosLosTickets));
      } catch (e) {
        // Si hay error, no hacer nada
      }
    }

    // Agregar movimiento de apuesta
    agregarMovimiento({
      jugadorId: jugador.id,
      tipo: 'apuesta',
      monto: -montoTotal,
      balanceAnterior: jugador.saldo,
      balanceResultante: jugador.saldo - montoTotal,
      descripcion: `Apuesta - Ticket ${nuevoTicket.numero}`,
      ticketId: nuevoTicket.id,
    });

    return nuevoTicket;
  };

  const agregarMovimiento = (movimiento: Omit<Movimiento, 'id' | 'fecha' | 'hora'>) => {
    if (!jugador) return;

    const ahora = new Date();
    const nuevoMovimiento: Movimiento = {
      ...movimiento,
      id: Date.now().toString(),
      fecha: ahora.toISOString().split('T')[0],
      hora: ahora.toTimeString().slice(0, 5),
    };

    const nuevosMovimientos = [nuevoMovimiento, ...movimientos];
    setMovimientos(nuevosMovimientos);
    localStorage.setItem(`movimientos_${jugador.id}`, JSON.stringify(nuevosMovimientos));
    appendMovimientoToSistema(nuevoMovimiento);
    appendMovimientoToAdmin(nuevoMovimiento);
  };

  const actualizarSaldo = (monto: number) => {
    if (!jugador) return;
    const nuevoSaldo = jugador.saldo + monto;
    const jugadorActualizado = { ...jugador, saldo: nuevoSaldo };
    actualizarJugador(jugadorActualizado);
  };

  const recargarSaldo = (monto: number) => {
    if (!jugador) return;
    const balanceAnterior = jugador.saldo;
    const balanceResultante = balanceAnterior + monto;
    
    agregarMovimiento({
      jugadorId: jugador.id,
      tipo: 'recarga',
      monto,
      balanceAnterior,
      balanceResultante,
      descripcion: `Recarga de ${monto} puntos`,
    });

    actualizarSaldo(monto);
  };

  const puedeCancelarTicket = (ticket: Ticket): boolean => {
    // Solo se puede cancelar si está pendiente
    if (ticket.estado !== 'pendiente') return false;

    // Verificar si el sorteo aún está abierto
    const ahora = new Date();
    const primeraJugada = ticket.jugadas[0];
    const cat = leerLoteriasSorteos();
    let sorteo = cat.sorteos.find((s) => s.id === primeraJugada?.sorteoId);
    if (!sorteo) {
      sorteo = cat.sorteos.find(
        (s) => s.loteriaId === primeraJugada?.loteriaId && s.hora === ticket.sorteoHora
      );
    }
    if (!sorteo) return false;
    const fechaCierre = fechaHoraCierreSorteo(sorteo, ahora);
    return fechaCierre > ahora;
  };

  const cancelarTicket = (ticketId: string): { exito: boolean; mensaje: string } => {
    if (!jugador) {
      return { exito: false, mensaje: 'No hay jugador autenticado' };
    }

    const ticket = tickets.find((t) => t.id === ticketId);
    if (!ticket) {
      return { exito: false, mensaje: 'Ticket no encontrado' };
    }

    // Validar que se pueda cancelar
    if (ticket.estado !== 'pendiente') {
      return { exito: false, mensaje: 'Solo se pueden cancelar tickets pendientes' };
    }

    if (!puedeCancelarTicket(ticket)) {
      return { exito: false, mensaje: 'El sorteo ya está cerrado. No se puede cancelar el ticket' };
    }

    // Actualizar estado del ticket
    const ticketCancelado = { ...ticket, estado: 'cancelado' as const };
    const ticketsActualizados = tickets.map((t) =>
      t.id === ticketId ? ticketCancelado : t
    );
    setTickets(ticketsActualizados);
    localStorage.setItem(`tickets_${jugador.id}`, JSON.stringify(ticketsActualizados));
    updateTicketInSistema(ticketId, ticketCancelado);

    // Reembolsar saldo
    const balanceAnterior = jugador.saldo;
    const balanceResultante = balanceAnterior + ticket.montoTotal;
    
    agregarMovimiento({
      jugadorId: jugador.id,
      tipo: 'reembolso',
      monto: ticket.montoTotal,
      balanceAnterior,
      balanceResultante,
      descripcion: `Reembolso - Ticket ${ticket.numero} cancelado`,
      ticketId: ticket.id,
    });

    actualizarSaldo(ticket.montoTotal);

    return { exito: true, mensaje: `Ticket ${ticket.numero} cancelado exitosamente. ${ticket.montoTotal} pts reembolsados` };
  };

  return (
    <DataContext.Provider
      value={{
        tickets,
        movimientos,
        crearTicket,
        agregarMovimiento,
        actualizarSaldo,
        recargarSaldo,
        cancelarTicket,
        puedeCancelarTicket,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};
