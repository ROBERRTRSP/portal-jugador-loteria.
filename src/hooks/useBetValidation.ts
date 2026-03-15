import { TipoApuesta } from '../types';

interface ValidationErrors {
  loteria?: string;
  sorteo?: string;
  tipoApuesta?: string;
  numeros?: string;
  monto?: string;
  sorteoCerrado?: string;
}

interface ValidationInput {
  loteriaId: string;
  sorteoId: string;
  tipoApuesta: TipoApuesta;
  numeros: string[];
  monto: string;
  sorteoHora?: string;
  sorteoCierreAntesMinutos?: number;
}

export function useBetValidation() {
  const validarJugada = (input: ValidationInput): { valida: boolean; errores: ValidationErrors } => {
    const errores: ValidationErrors = {};

    // Validar lotería
    if (!input.loteriaId) {
      errores.loteria = 'Debes seleccionar una lotería';
    }

    // Validar sorteo
    if (!input.sorteoId) {
      errores.sorteo = 'Debes seleccionar un sorteo';
    } else if (input.sorteoHora && input.sorteoCierreAntesMinutos) {
      // Validar si el sorteo está cerrado
      const ahora = new Date();
      const [hora, minutos] = input.sorteoHora.split(':').map(Number);
      const fechaCierre = new Date();
      fechaCierre.setHours(hora, minutos - input.sorteoCierreAntesMinutos, 0, 0);
      
      if (fechaCierre <= ahora) {
        errores.sorteoCerrado = 'El sorteo ya está cerrado';
      }
    }

    // Validar tipo de apuesta
    if (!input.tipoApuesta) {
      errores.tipoApuesta = 'Debes seleccionar un tipo de apuesta';
    }

    // Validar números según tipo (solo los números completos cuentan)
    const tiposConfig: Record<TipoApuesta, { cantidad: number; nombre: string }> = {
      quiniela: { cantidad: 1, nombre: 'Quiniela' },
      pale: { cantidad: 2, nombre: 'Palé' },
      tripleta: { cantidad: 3, nombre: 'Tripleta' },
      superpale: { cantidad: 2, nombre: 'Super Palé' },
    };

    const config = tiposConfig[input.tipoApuesta];
    if (config) {
      // Filtrar solo los números completos (de 2 dígitos)
      const numerosCompletos = input.numeros.filter((n) => n && n.length === 2 && /^\d{2}$/.test(n));
      
      if (numerosCompletos.length !== config.cantidad) {
        errores.numeros = `La ${config.nombre.toLowerCase()} requiere ${config.cantidad} número${config.cantidad > 1 ? 's' : ''} de 2 dígitos`;
      } else {
        // Validar que los números sean válidos
        const numerosInvalidos = numerosCompletos.filter((n) => !/^\d{2}$/.test(n));
        if (numerosInvalidos.length > 0) {
          errores.numeros = `La ${config.nombre.toLowerCase()} requiere ${config.cantidad} número${config.cantidad > 1 ? 's' : ''} válido${config.cantidad > 1 ? 's' : ''} de 2 dígitos`;
        }
      }
    }

    // Validar monto
    const montoNum = parseFloat(input.monto);
    if (!input.monto || input.monto.trim() === '') {
      errores.monto = 'El monto debe ser mayor que cero';
    } else if (isNaN(montoNum) || montoNum <= 0) {
      errores.monto = 'El monto debe ser mayor que cero';
    } else if (montoNum < 10) {
      errores.monto = 'El monto mínimo es de 10 puntos';
    } else if (montoNum > 10000) {
      errores.monto = 'El monto máximo es de 10,000 puntos';
    }

    return {
      valida: Object.keys(errores).length === 0,
      errores,
    };
  };

  const validarConfirmacion = (jugadas: any[], saldo: number): { valida: boolean; error?: string } => {
    if (jugadas.length === 0) {
      return { valida: false, error: 'No hay jugadas agregadas al ticket' };
    }

    const total = jugadas.reduce((sum, j) => sum + j.monto, 0);
    if (total > saldo) {
      return {
        valida: false,
        error: `Saldo insuficiente. Necesitas ${total.toLocaleString()} pts pero tu saldo es de ${saldo.toLocaleString()} pts`,
      };
    }

    return { valida: true };
  };

  return { validarJugada, validarConfirmacion };
}
