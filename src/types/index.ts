// Tipos principales del sistema

export interface Jugador {
  id: string;
  nombre: string;
  telefono: string;
  usuario: string;
  saldo: number; // en puntos (1 dólar = 100 puntos)
  estado: 'activo' | 'bloqueado';
  bancaId?: string;
  cajeroId?: string; // ID del cajero asignado al jugador
  /** Fecha de registro (YYYY-MM-DD). Usado para métricas "Jugadores nuevos". */
  fechaCreacion?: string;
}

export interface Lotería {
  id: string;
  nombre: string;
  color: string;
  activa: boolean;
}

export interface Sorteo {
  id: string;
  loteriaId: string;
  nombre: string;
  hora: string; // formato HH:mm (24h)
  fecha: string; // formato YYYY-MM-DD (plantilla / última edición)
  activo: boolean;
  cierreAntesMinutos: number; // minutos antes del sorteo para cerrar venta
  /** Si se define, solo esos días: 0=domingo … 6=sábado. Omitido = todos los días. */
  diasActivo?: number[];
  /** En domingo, sustituye `hora` para cierre y etiqueta (ej. Leidsa). */
  horaDomingo?: string;
}

export type TipoApuesta = 'quiniela' | 'pale' | 'tripleta' | 'superpale';

export interface TipoApuestaConfig {
  tipo: TipoApuesta;
  nombre: string;
  cantidadNumeros: number;
  largoNumero: number;
  montoMinimo: number;
  montoMaximo: number;
}

export interface Jugada {
  id: string;
  loteriaId: string;
  sorteoId: string;
  tipoApuesta: TipoApuesta;
  numeros: string[];
  monto: number;
}

export interface Ticket {
  id: string;
  numero: string;
  jugadorId: string;
  fecha: string;
  hora: string;
  jugadas: Jugada[];
  montoTotal: number;
  estado: 'pendiente' | 'ganador' | 'perdedor' | 'cancelado' | 'expirado';
  sorteoFecha: string;
  sorteoHora: string;
  posiblePremio?: number;
}

export interface Movimiento {
  id: string;
  jugadorId: string;
  tipo: 'recarga' | 'apuesta' | 'premio' | 'ajuste' | 'reembolso';
  monto: number;
  balanceAnterior: number;
  balanceResultante: number;
  fecha: string;
  hora: string;
  descripcion: string;
  ticketId?: string;
  cajeroId?: string; // ID del cajero que procesó la transacción
  metodoPago?: 'efectivo' | 'transferencia' | 'tarjeta' | 'otro';
}

export interface Cajero {
  id: string;
  nombre: string;
  usuario: string;
  telefono?: string;
  email?: string;
  estado: 'activo' | 'inactivo';
  rol: 'cajero' | 'supervisor' | 'admin';
  bancaId?: string;
  fechaCreacion: string;
  porcentajeComision: number; // Porcentaje de comisión (ej: 5 para 5%)
  comisionAcumulada?: number; // Comisión total ganada (opcional)
  comisionPagada?: number; // Comisión total pagada (opcional, default 0)
  /** 0=domingo … 6=sábado — día de cierre semanal para liquidación */
  diaCierreSemanal?: number;
  /** HH:mm — hora de corte del cierre */
  horaCorteLiquidacion?: string;
  tipoLiquidacion?: 'semanal' | 'quincenal';
  estadoLiquidacionConfig?: 'activa' | 'pausa';
  ultimaLiquidacionId?: string;
  ultimaLiquidacionFecha?: string;
  proximaLiquidacionFecha?: string;
}

export type EstadoLiquidacionSemanal =
  | 'borrador'
  | 'pendiente'
  | 'cerrada'
  | 'pagada'
  | 'parcial'
  | 'vencida'
  | 'reabierta';

export interface VentasPorTipoApuesta {
  quiniela: number;
  pale: number;
  tripleta: number;
  superpale: number;
}

export interface PagoLiquidacion {
  id: string;
  monto: number;
  fecha: string;
  hora: string;
  metodo?: string;
  nota?: string;
}

export interface AjusteLiquidacion {
  id: string;
  monto: number;
  motivo: string;
  fecha: string;
  hora: string;
  usuarioAdmin?: string;
}

/** Liquidación semanal con período congelado al cerrar */
export interface LiquidacionSemanal {
  id: string;
  cajeroId: string;
  periodoDesde: string;
  periodoHasta: string;
  diaCierre: number;
  horaCorte: string;
  tipoLiquidacion: string;
  totalRecargado: number;
  totalJugado: number;
  ventasPorTipo: VentasPorTipoApuesta;
  premiosPagados: number;
  comisionGenerada: number;
  comisionPagadaLiquidacion: number;
  comisionPendiente: number;
  ajustes: number;
  balancePorEntregar: number;
  diferenciaCaja?: number;
  saldoCajaDeclarado?: number;
  estado: EstadoLiquidacionSemanal;
  congelada: boolean;
  fechaGeneracion: string;
  horaGeneracion: string;
  fechaCierre?: string;
  pagos: PagoLiquidacion[];
  ajustesLiquidacion: AjusteLiquidacion[];
  porcentajeComisionAplicado: number;
}

export interface RecargaCajero {
  id: string;
  jugadorId: string;
  cajeroId: string;
  monto: number;
  metodoPago: 'efectivo' | 'transferencia' | 'tarjeta' | 'otro';
  fecha: string;
  hora: string;
  descripcion?: string;
  estado: 'completada' | 'cancelada';
}

export interface ComisionCajero {
  id: string;
  cajeroId: string;
  recargaId: string;
  jugadorId: string;
  montoRecarga: number;
  porcentajeAplicado: number;
  montoComision: number;
  fecha: string;
  hora: string;
  estado: 'pendiente' | 'pagada' | 'cancelada';
  fechaPago?: string;
  metodoPagoRecarga?: 'efectivo' | 'transferencia' | 'tarjeta' | 'otro';
}

export interface Banca {
  id: string;
  nombre: string;
  codigo: string;
  direccion?: string;
  telefono?: string;
  estado: 'activa' | 'inactiva';
  fechaCreacion: string;
  porcentajeComision: number;
}

export interface ResumenVenta {
  id: string;
  bancaId: string;
  bancaNombre: string;
  bancaCodigo: string;
  fecha: string;
  periodo: 'dia' | 'semana' | 'mes' | 'personalizado';
  fechaInicio: string;
  fechaFin: string;
  
  // Balance
  balanceInicial: number;
  balanceFinal: number;
  balanceAFecha: number;
  
  // Tickets
  ticketsPendientes: number;
  ticketsPerdedores: number;
  ticketsGanadores: number;
  ticketsTotal: number;
  montoTicketsPendientes: number;
  
  // Movimientos financieros
  venta: number;
  recargas: number;
  comisiones: number;
  premios: number;
  gastos: number;
  neto: number;
  
  // Estadísticas adicionales
  promedioTicket: number;
  ticketMasAlto: number;
  ticketMasBajo: number;
  
  // Auditoría
  generadoPor: string;
  fechaGeneracion: string;
  horaGeneracion: string;
}

export interface CierreVenta {
  id: string;
  bancaId: string;
  cajeroId: string;
  fecha: string;
  hora: string;
  
  // Balance
  balanceInicial: number;
  balanceFinal: number;
  
  // Resumen
  ventaTotal: number;
  recargasTotal: number;
  comisionesTotal: number;
  premiosTotal: number;
  neto: number;
  
  // Tickets
  ticketsVendidos: number;
  ticketsPendientes: number;
  ticketsGanadores: number;
  ticketsPerdedores: number;
  
  // Estado
  estado: 'abierto' | 'cerrado' | 'conciliado';
  observaciones?: string;
  
  // Auditoría
  cerradoPor: string;
  fechaCierre?: string;
  horaCierre?: string;
}

// Tipos para Panel de Administración
export type RolAdmin = 'super_admin' | 'admin' | 'supervisor' | 'auditor';

export type TipoPermiso = 
  | 'usuarios.crear'
  | 'usuarios.editar'
  | 'usuarios.eliminar'
  | 'usuarios.bloquear'
  | 'jugadores.ajustar_saldo'
  | 'ventas.crear'
  | 'loterias.ver'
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
  hora: string;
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

export interface EstadisticasAdmin {
  jugadoresActivos: number;
  jugadoresBloqueados: number;
  totalJugadores: number;
  cajerosActivos: number;
  ticketsHoy: number;
  montoTicketsHoy: number;
  ventasDia: number;
  recargasDia: number;
  ticketsPendientes: number;
  ventasUltimos7Dias: Array<{
    fecha: string;
    monto: number;
    cantidad: number;
  }>;
}

// --- Alertas de Riesgo y Apuestas Altas ---
export type NivelRiesgo = 'atencion' | 'alto' | 'critico';

export interface UmbralesRiesgo {
  /** pts: apuesta individual máxima permitida sin alerta */
  apuestaIndividualMax: number;
  /** pts: ticket total máximo permitido sin alerta */
  ticketMax: number;
  /** pts: pago potencial máximo permitido sin alerta */
  pagoPotencialMax: number;
  /** pts: exposición máxima por número/combinación sin alerta */
  exposicionNumeroMax: number;
}

export interface AlertaRiesgoBase {
  jugadorId: string;
  jugadorNombre: string;
  cajeroId: string;
  cajeroNombre: string;
  ticketId: string;
  ticketNumero: string;
  loteriaId: string;
  loteriaNombre: string;
  tipoApuesta: TipoApuesta;
  numerosJugados: string[];
  montoApostado: number;
  pagoPotencial: number;
  fecha: string;
  hora: string;
  nivelRiesgo: NivelRiesgo;
}

export interface AlertaApuestaIndividual extends AlertaRiesgoBase {
  tipo: 'apuesta_individual';
  periodo: 'dia' | 'semana' | 'mes';
}

export interface AlertaTicketAlto extends AlertaRiesgoBase {
  tipo: 'ticket_alto';
  periodo: 'dia' | 'semana' | 'mes';
}

export interface AlertaPagoPotencial extends AlertaRiesgoBase {
  tipo: 'pago_potencial';
  periodo: 'dia' | 'semana' | 'mes';
}

export interface ExposicionNumero {
  numero: string;
  loteriaId: string;
  loteriaNombre: string;
  tipoApuesta: TipoApuesta;
  exposicionMonto: number;
  exposicionPagoPotencial: number;
  cantidadApuestas: number;
  nivelRiesgo: NivelRiesgo;
}

export type AlertaRiesgo = AlertaApuestaIndividual | AlertaTicketAlto | AlertaPagoPotencial;

// --- Exposición Global por Jugada ---
export interface FactoresPagoPorTipo {
  quiniela: number;
  pale: number;
  tripleta: number;
  superpale: number;
}

export interface ExposicionGlobalJugada {
  jugada: string;           // representación (ej. "45" o "12 - 34")
  tipoApuesta: TipoApuesta;
  loteriaId: string;
  loteriaNombre: string;
  totalApostadoGlobal: number;  // pts
  cantidadTickets: number;
  cantidadJugadores: number;
  pagoPotencial: number;    // pts
  exposicionNeta: number;    // pagoPotencial - totalApostadoGlobal (pts)
  nivelRiesgo: NivelRiesgo;
  /** Clave para emparejar con restricciones (ej. "45", "12-34"); opcional en respuestas legacy */
  jugadaClave?: string;
  /** IDs de tickets que incluyen esta jugada (para acciones "Ver tickets") */
  ticketIds?: string[];
}

/** Jugada de exposición global con límite configurado, % consumido, margen y estado (para módulo Alertas) */
export interface ExposicionGlobalJugadaConLimite extends ExposicionGlobalJugada {
  jugadaClave: string;        // clave para emparejar con restricciones (ej. "45", "12-34")
  limiteConfigurado: number;  // pts (límite de exposición/pago potencial)
  porcentajeConsumido: number;
  margenRestante: number;     // pts
  estado: EstadoRestriccion;
  restriccionId?: string;
}

/** Estado mostrado en UI del módulo de exposición (incluye derivados) */
export type EstadoExposicionDisplay =
  | 'disponible'
  | 'atencion'
  | 'cerca_del_limite'
  | 'restringida'
  | 'bloqueada_automatica'
  | 'bloqueada_manual';

export interface UmbralesExposicionGlobal {
  exposicionNetaMax: number;   // pts: alerta si se supera
  pagoPotencialMax: number;   // pts
  limiteRiesgoPorcentaje: number; // 0-100: "cerca del límite" si exposición >= este % del límite
}

/** Estado de riesgo de la exposición global de la banca */
export type EstadoRiesgoGlobal =
  | 'normal'
  | 'atencion'
  | 'riesgo_alto'
  | 'riesgo_critico'
  | 'bloqueado';

/** Acción automática al llegar al límite de exposición global */
export type AccionAutomaticaLimite =
  | 'solo_alertar'
  | 'restringir_montos'
  | 'bloquear_alto_riesgo'
  | 'bloquear_todo';

/** Configuración de Exposición Global de la Banca (capital, reserva, umbrales, acción) */
export interface ExposicionGlobalBancaConfig {
  /** Capital total disponible para aguantar riesgo (pts) */
  capitalGlobalDisponible: number;
  /** Reserva mínima de seguridad que no se usa para exposición (pts) */
  reservaMinima: number;
  /** Techo de exposición máxima utilizable (pts) */
  exposicionMaximaUtilizable: number;
  /** Umbral % para alerta (ej. 70) */
  umbralAlerta70: number;
  /** Umbral % para alerta fuerte (ej. 90) */
  umbralAlerta90: number;
  /** Umbral % para bloqueo (100) */
  umbralBloqueo100: number;
  /** Modo de acción automática al llegar al límite */
  modoAccionAutomatica: AccionAutomaticaLimite;
}

/** Resumen calculado de exposición global de la banca */
export interface ExposicionGlobalBancaResumen {
  capitalGlobalDisponible: number;
  reservaMinima: number;
  exposicionGlobalDisponible: number;
  exposicionGlobalActual: number;
  disponibleRestante: number;
  porcentajeConsumido: number;
  estadoRiesgo: EstadoRiesgoGlobal;
  alertasActivas: Array<70 | 90 | 100>;
}

// --- Configuración de Pagos ---
export type TipoJugadaPago = 'quiniela' | 'pale' | 'tripleta' | 'superpale' | 'especial';

export type VariantePago =
  | '1er_premio'      // Quiniela 1er premio
  | '2do_premio'      // Quiniela 2do premio
  | '3er_premio'      // Quiniela 3er premio
  | '1ro_2do'         // Palé 1ro-2do
  | '1ro_3ro'         // Palé 1ro-3ro
  | '2do_3ro'         // Palé 2do-3ro
  | 'exacta'          // Tripleta exacta
  | '2_de_3'          // Tripleta 2 de 3
  | 'superpale'       // Super Palé
  | string;           // Juegos especiales por lotería (ej. nombre variante)

export interface ConfigPago {
  id: string;
  tipoJugada: TipoJugadaPago;
  variante: VariantePago;
  /** Multiplicador: pago por cada unidad apostada (ej. 60 = 60x) */
  pagoPorPeso: number;
  /** null = global; id de lotería = específico por lotería */
  loteriaId: string | null;
  /** Opcional: si se define, la config aplica solo a este cajero */
  cajeroId?: string | null;
  estado: 'activo' | 'inactivo';
  vigenciaDesde: string;  // YYYY-MM-DD
  vigenciaHasta?: string; // YYYY-MM-DD opcional
  ultimaModificacion: string; // ISO o YYYY-MM-DD
  modificadoPor: string;   // usuario admin id o nombre
  fechaCreacion: string;
  creadoPor: string;
}

export interface HistorialConfigPago {
  id: string;
  configPagoId: string;
  campo: string;        // ej. 'pagoPorPeso', 'estado'
  valorAnterior: unknown;
  valorNuevo: unknown;
  fecha: string;
  hora: string;
  usuarioId: string;
  usuarioNombre: string;
}

// --- Restricciones y Exposición ---
export type EstadoRestriccion =
  | 'disponible'
  | 'cerca_del_limite'
  | 'bloqueado_por_venta'
  | 'bloqueado_por_exposicion'
  | 'bloqueado_manualmente';

export type AplicacionRestriccion = 'global' | 'por_loteria' | 'por_horario' | 'por_cajero';

export interface RestriccionExposicion {
  id: string;
  tipoJugada: TipoApuesta;
  /** Jugada o combinación normalizada: quiniela "45", pale "12-34", etc. */
  jugada: string;
  /** null = global; id = por lotería */
  loteriaId: string | null;
  limiteVenta: number;       // pts
  limiteExposicion: number;  // pts (pago potencial máximo)
  /** Bloqueo manual: si true, estado efectivo es bloqueado_manualmente */
  bloqueadoManual: boolean;
  estado: EstadoRestriccion; // calculado o manual
  fechaInicio: string;       // YYYY-MM-DD
  fechaFin?: string;         // YYYY-MM-DD opcional
  aplicacion: AplicacionRestriccion;
  /** HH:mm - solo si aplicacion === 'por_horario' */
  horarioDesde?: string;
  horarioHasta?: string;
  /** Solo si aplicacion === 'por_cajero' */
  cajeroId?: string | null;
  ultimaModificacion: string;
  modificadoPor: string;
  fechaCreacion: string;
  creadoPor: string;
}

/** Para tabla: restricción con valores calculados desde tickets */
export interface RestriccionExposicionConCalculo extends RestriccionExposicion {
  vendidoActual: number;
  pagoPotencialActual: number;
  /** Porcentaje máximo de uso del límite (venta o exposición) para alerta 70/90/100 */
  riesgoPorcentaje: number;
  loteriaNombre?: string;
}

export interface HistorialRestriccionExposicion {
  id: string;
  restriccionId: string;
  campo: string;
  valorAnterior: unknown;
  valorNuevo: unknown;
  fecha: string;
  hora: string;
  usuarioId: string;
  usuarioNombre: string;
}
