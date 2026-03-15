/**
 * Permisos granulares para el panel admin.
 * Coinciden con el documento base de negocio (Fase 1).
 */
export const PERMISSIONS = {
  USUARIOS_CREAR: 'usuarios.crear',
  USUARIOS_EDITAR: 'usuarios.editar',
  USUARIOS_ELIMINAR: 'usuarios.eliminar',
  USUARIOS_BLOQUEAR: 'usuarios.bloquear',
  JUGADORES_AJUSTAR_SALDO: 'jugadores.ajustar_saldo',
  VENTAS_CREAR: 'ventas.crear',
  LOTERIAS_VER: 'loterias.ver',
  LOTERIAS_CREAR: 'loterias.crear',
  LOTERIAS_EDITAR: 'loterias.editar',
  LOTERIAS_ELIMINAR: 'loterias.eliminar',
  SORTEOS_CREAR: 'sorteos.crear',
  SORTEOS_EDITAR: 'sorteos.editar',
  TICKETS_VER: 'tickets.ver',
  TICKETS_CANCELAR: 'tickets.cancelar',
  TICKETS_VALIDAR: 'tickets.validar',
  REPORTES_VER: 'reportes.ver',
  REPORTES_EXPORTAR: 'reportes.exportar',
  FINANCIERO_AJUSTAR: 'financiero.ajustar',
  FINANCIERO_CONCILIAR: 'financiero.conciliar',
  CONFIGURACION_EDITAR: 'configuracion.editar',
  AUDITORIA_VER: 'auditoria.ver',
  BANCAS_CREAR: 'bancas.crear',
  BANCAS_EDITAR: 'bancas.editar',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
