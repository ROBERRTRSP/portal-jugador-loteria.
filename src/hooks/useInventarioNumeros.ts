import { useMemo } from 'react';
import { Ticket, Jugada, TipoApuesta, Jugador } from '../types';

export interface InventarioNumero {
  numero: string; // "00" a "99"
  cantidadVecesJugado: number;
  puntosTotalesVendidos: number;
  clientesUnicos: number;
  clientes: Array<{
    jugadorId: string;
    nombre: string;
    vecesJugado: number;
    puntosJugados: number;
  }>;
  loterias: Set<string>;
  sorteos: Set<string>;
  tiposApuesta: Set<TipoApuesta>;
  ultimaVezJugado: string;
  tickets: Array<{
    ticketId: string;
    ticketNumero: string;
    fecha: string;
    monto: number;
  }>;
  // Conteo por tipo de apuesta
  conteoPorTipo: {
    quiniela: number;
    pale: number;
    tripleta: number;
    superpale: number;
  };
  puntosPorTipo: {
    quiniela: number;
    pale: number;
    tripleta: number;
    superpale: number;
  };
}

interface ClienteNumero {
  jugadorId: string;
  nombre: string;
  telefono: string;
  numerosJugados: Array<{
    numero: string;
    vecesJugado: number;
    puntosTotales: number;
    ultimaVez: string;
  }>;
  totalPuntosJugados: number;
  totalVecesJugado: number;
}

/**
 * Extrae los números de una jugada según su tipo de apuesta
 */
function extraerNumeros(jugada: Jugada): string[] {
  switch (jugada.tipoApuesta) {
    case 'quiniela':
      // Quiniela: 1 número
      return jugada.numeros.length > 0 ? [jugada.numeros[0]] : [];
    
    case 'pale':
      // Palé: 2 números (cada uno se cuenta por separado)
      return jugada.numeros.filter(n => n.length === 2);
    
    case 'tripleta':
      // Tripleta: 3 números (cada uno se cuenta por separado)
      return jugada.numeros.filter(n => n.length === 2);
    
    case 'superpale':
      // Super Palé: todas las combinaciones de los números
      // Por ahora, tratamos cada número por separado
      return jugada.numeros.filter(n => n.length === 2);
    
    default:
      return [];
  }
}

/**
 * Genera el inventario de números jugados a partir de los tickets
 */
export function useInventarioNumeros(
  tickets: Ticket[],
  jugadores: Jugador[] = []
): {
  inventario: InventarioNumero[];
  clientesPorNumero: ClienteNumero[];
  estadisticas: {
    totalNumerosUnicos: number;
    totalPuntosVendidos: number;
    totalVecesJugado: number;
  };
} {
  const inventario = useMemo(() => {
    const inventarioMap = new Map<string, InventarioNumero>();
    const jugadoresMap = new Map(jugadores.map(j => [j.id, j]));

    tickets.forEach((ticket) => {
      ticket.jugadas.forEach((jugada) => {
        const numeros = extraerNumeros(jugada);
        
        numeros.forEach((numero) => {
          // Validar que el número tenga 2 dígitos
          if (numero.length !== 2) return;

          // Obtener o crear entrada en inventario
          let entrada = inventarioMap.get(numero);
          if (!entrada) {
            entrada = {
              numero,
              cantidadVecesJugado: 0,
              puntosTotalesVendidos: 0,
              clientesUnicos: 0,
              clientes: [],
              loterias: new Set(),
              sorteos: new Set(),
              tiposApuesta: new Set(),
              ultimaVezJugado: ticket.fecha,
              tickets: [],
              conteoPorTipo: {
                quiniela: 0,
                pale: 0,
                tripleta: 0,
                superpale: 0,
              },
              puntosPorTipo: {
                quiniela: 0,
                pale: 0,
                tripleta: 0,
                superpale: 0,
              },
            };
            inventarioMap.set(numero, entrada);
          }

          // Actualizar estadísticas
          entrada.cantidadVecesJugado += 1;
          entrada.puntosTotalesVendidos += jugada.monto;
          entrada.loterias.add(jugada.loteriaId);
          entrada.sorteos.add(jugada.sorteoId);
          entrada.tiposApuesta.add(jugada.tipoApuesta);

          // Actualizar conteo por tipo de apuesta
          if (jugada.tipoApuesta === 'quiniela') {
            entrada.conteoPorTipo.quiniela += 1;
            entrada.puntosPorTipo.quiniela += jugada.monto;
          } else if (jugada.tipoApuesta === 'pale') {
            entrada.conteoPorTipo.pale += 1;
            entrada.puntosPorTipo.pale += jugada.monto;
          } else if (jugada.tipoApuesta === 'tripleta') {
            entrada.conteoPorTipo.tripleta += 1;
            entrada.puntosPorTipo.tripleta += jugada.monto;
          } else if (jugada.tipoApuesta === 'superpale') {
            entrada.conteoPorTipo.superpale += 1;
            entrada.puntosPorTipo.superpale += jugada.monto;
          }

          // Actualizar fecha de última vez jugado
          if (ticket.fecha > entrada.ultimaVezJugado) {
            entrada.ultimaVezJugado = ticket.fecha;
          }

          // Agregar ticket
          entrada.tickets.push({
            ticketId: ticket.id,
            ticketNumero: ticket.numero,
            fecha: ticket.fecha,
            monto: jugada.monto,
          });

          // Actualizar información de cliente
          const jugador = jugadoresMap.get(ticket.jugadorId);
          const clienteIndex = entrada.clientes.findIndex(
            (c) => c.jugadorId === ticket.jugadorId
          );

          if (clienteIndex >= 0) {
            // Cliente ya existe, actualizar
            entrada.clientes[clienteIndex].vecesJugado += 1;
            entrada.clientes[clienteIndex].puntosJugados += jugada.monto;
          } else {
            // Nuevo cliente
            entrada.clientes.push({
              jugadorId: ticket.jugadorId,
              nombre: jugador?.nombre || `Jugador ${ticket.jugadorId}`,
              vecesJugado: 1,
              puntosJugados: jugada.monto,
            });
          }
        });
      });
    });

    // Convertir Sets a Arrays y calcular clientes únicos
    const inventarioArray = Array.from(inventarioMap.values()).map((entrada) => ({
      ...entrada,
      loterias: Array.from(entrada.loterias),
      sorteos: Array.from(entrada.sorteos),
      tiposApuesta: Array.from(entrada.tiposApuesta),
      clientesUnicos: entrada.clientes.length,
    }));

    return inventarioArray;
  }, [tickets, jugadores]);

  const clientesPorNumero = useMemo(() => {
    const clientesMap = new Map<string, ClienteNumero>();
    const jugadoresMap = new Map(jugadores.map(j => [j.id, j]));

    tickets.forEach((ticket) => {
      const jugador = jugadoresMap.get(ticket.jugadorId);
      if (!jugador) return;

      ticket.jugadas.forEach((jugada) => {
        const numeros = extraerNumeros(jugada);
        
        numeros.forEach((numero) => {
          if (numero.length !== 2) return;

          let cliente = clientesMap.get(ticket.jugadorId);
          if (!cliente) {
            cliente = {
              jugadorId: ticket.jugadorId,
              nombre: jugador.nombre,
              telefono: jugador.telefono,
              numerosJugados: [],
              totalPuntosJugados: 0,
              totalVecesJugado: 0,
            };
            clientesMap.set(ticket.jugadorId, cliente);
          }

          const numeroIndex = cliente.numerosJugados.findIndex(
            (n) => n.numero === numero
          );

          if (numeroIndex >= 0) {
            cliente.numerosJugados[numeroIndex].vecesJugado += 1;
            cliente.numerosJugados[numeroIndex].puntosTotales += jugada.monto;
            if (ticket.fecha > cliente.numerosJugados[numeroIndex].ultimaVez) {
              cliente.numerosJugados[numeroIndex].ultimaVez = ticket.fecha;
            }
          } else {
            cliente.numerosJugados.push({
              numero,
              vecesJugado: 1,
              puntosTotales: jugada.monto,
              ultimaVez: ticket.fecha,
            });
          }

          cliente.totalPuntosJugados += jugada.monto;
          cliente.totalVecesJugado += 1;
        });
      });
    });

    return Array.from(clientesMap.values());
  }, [tickets, jugadores]);

  const estadisticas = useMemo(() => {
    return {
      totalNumerosUnicos: inventario.length,
      totalPuntosVendidos: inventario.reduce(
        (sum, item) => sum + item.puntosTotalesVendidos,
        0
      ),
      totalVecesJugado: inventario.reduce(
        (sum, item) => sum + item.cantidadVecesJugado,
        0
      ),
    };
  }, [inventario]);

  return {
    inventario,
    clientesPorNumero,
    estadisticas,
  };
}
