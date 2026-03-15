// Utilidad para generar datos de ejemplo
// Se puede llamar desde la consola del navegador o desde componentes

export const generarDatosEjemplo = () => {
  // Limpiar datos existentes
  localStorage.removeItem('admin_jugadores');
  localStorage.removeItem('admin_cajeros');
  localStorage.removeItem('admin_tickets');
  localStorage.removeItem('admin_movimientos');
  localStorage.removeItem('admin_audit_logs');
  localStorage.removeItem('tickets_sistema');
  localStorage.removeItem('credenciales_jugadores');
  localStorage.removeItem('credenciales_cajeros');
  localStorage.removeItem('admin_loterias');
  localStorage.removeItem('admin_sorteos');
  localStorage.removeItem('admin_loterias_catalogo_version');
  localStorage.removeItem('admin_liquidaciones');
  
  // Limpiar tickets y movimientos por jugador
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && (key.startsWith('tickets_') || key.startsWith('movimientos_'))) {
      localStorage.removeItem(key);
    }
  }
  
  // Recargar página para que se generen los datos
  window.location.reload();
};

// Hacer disponible globalmente para uso desde consola
if (typeof window !== 'undefined') {
  (window as any).generarDatosEjemplo = generarDatosEjemplo;
}
