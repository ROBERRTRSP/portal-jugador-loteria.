import { useState, useMemo } from 'react';
import CajeroLayout from '../../components/cajero/CajeroLayout';
import { useCajeroData } from '../../context/CajeroDataContext';
import { useCajeroAuth } from '../../context/CajeroAuthContext';

export default function CajeroVenta() {
  const { generarResumenVenta, obtenerTodosLosTickets } = useCajeroData();
  const { cajero } = useCajeroAuth();
  
  const [periodo, setPeriodo] = useState<'hoy' | 'ayer' | 'semana' | 'mes' | 'personalizado'>('hoy');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [balanceInicial, setBalanceInicial] = useState('45.59'); // Valor por defecto del ejemplo

  // Calcular fechas según período seleccionado
  const fechasPeriodo = useMemo(() => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    
    switch (periodo) {
      case 'hoy':
        const hoyStr = hoy.toISOString().split('T')[0];
        return { inicio: hoyStr, fin: hoyStr };
      
      case 'ayer':
        const ayer = new Date(hoy);
        ayer.setDate(ayer.getDate() - 1);
        const ayerStr = ayer.toISOString().split('T')[0];
        return { inicio: ayerStr, fin: ayerStr };
      
      case 'semana':
        const inicioSemana = new Date(hoy);
        inicioSemana.setDate(hoy.getDate() - hoy.getDay());
        return {
          inicio: inicioSemana.toISOString().split('T')[0],
          fin: hoy.toISOString().split('T')[0],
        };
      
      case 'mes':
        const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        return {
          inicio: inicioMes.toISOString().split('T')[0],
          fin: hoy.toISOString().split('T')[0],
        };
      
      case 'personalizado':
        return {
          inicio: fechaInicio || hoy.toISOString().split('T')[0],
          fin: fechaFin || hoy.toISOString().split('T')[0],
        };
      
      default:
        const hoyDefault = hoy.toISOString().split('T')[0];
        return { inicio: hoyDefault, fin: hoyDefault };
    }
  }, [periodo, fechaInicio, fechaFin]);

  // Generar resumen de venta
  const resumen = useMemo(() => {
    if (!cajero) return null;
    const balanceInicialNum = parseFloat(balanceInicial) || 0;
    return generarResumenVenta(fechasPeriodo.inicio, fechasPeriodo.fin, balanceInicialNum);
  }, [fechasPeriodo, balanceInicial, generarResumenVenta, cajero]);

  const fechaFormateada = useMemo(() => {
    if (!resumen) return '';
    const fecha = new Date(resumen.fecha);
    return fecha.toLocaleDateString('es-DO', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }, [resumen]);

  return (
    <CajeroLayout>
      <div className="space-y-6">
        {/* Encabezado */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Panel de Venta</h2>
            <p className="text-gray-600 mt-1">{fechaFormateada}</p>
          </div>
          
          {/* Filtros */}
          <div className="flex flex-wrap gap-3">
            <select
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value as any)}
              className="input-field"
            >
              <option value="hoy">Hoy</option>
              <option value="ayer">Ayer</option>
              <option value="semana">Esta Semana</option>
              <option value="mes">Este Mes</option>
              <option value="personalizado">Personalizado</option>
            </select>
            
            {periodo === 'personalizado' && (
              <>
                <input
                  type="date"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                  className="input-field"
                />
                <input
                  type="date"
                  value={fechaFin}
                  onChange={(e) => setFechaFin(e.target.value)}
                  className="input-field"
                />
              </>
            )}
            
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600">Balance Inicial:</label>
              <input
                type="number"
                value={balanceInicial}
                onChange={(e) => setBalanceInicial(e.target.value)}
                className="input-field w-24"
                step="0.01"
                placeholder="0.00"
              />
            </div>
          </div>
        </div>

        {resumen && (
          <>
            {/* Resumen Principal - Estilo del ejemplo */}
            <div className="card bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-gray-300">
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Resumen de Venta</h3>
                <div className="flex items-center justify-center gap-4 text-sm text-gray-600">
                  <span><strong>Banca:</strong> {resumen.bancaNombre}</span>
                  <span><strong>Código:</strong> {resumen.bancaCodigo}</span>
                </div>
              </div>

              {/* Balance */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="bg-white rounded-lg p-4 border border-gray-200">
                  <p className="text-sm text-gray-600 mb-1">Balance a la fecha</p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${resumen.balanceAFecha.toFixed(2)}
                  </p>
                </div>
                <div className="bg-white rounded-lg p-4 border border-gray-200">
                  <p className="text-sm text-gray-600 mb-1">Monto total de tickets pendientes</p>
                  <p className="text-2xl font-bold text-orange-600">
                    ${resumen.montoTicketsPendientes.toFixed(2)}
                  </p>
                </div>
              </div>

              {/* Movimientos Financieros */}
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-4">Movimientos Financieros</h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-700">Balance inicial</span>
                    <span className="font-semibold text-gray-900">${resumen.balanceInicial.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-700">Venta</span>
                    <span className="font-semibold text-green-600">${resumen.venta.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-700">Comisiones</span>
                    <span className="font-semibold text-red-600">${resumen.comisiones.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-700">Premios</span>
                    <span className="font-semibold text-red-600">${resumen.premios.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b-2 border-gray-400 mt-2">
                    <span className="font-bold text-gray-900">Neto</span>
                    <span className="font-bold text-lg text-blue-600">${resumen.neto.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-700">Final</span>
                    <span className="font-semibold text-gray-900">${resumen.balanceFinal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 mt-2 bg-green-50 rounded p-2">
                    <span className="font-bold text-gray-900">Balance</span>
                    <span className="font-bold text-2xl text-green-600">${resumen.balanceAFecha.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Estadísticas Adicionales */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="card">
                <p className="text-sm text-gray-600 mb-1">Promedio por Ticket</p>
                <p className="text-xl font-bold text-gray-900">${resumen.promedioTicket.toFixed(2)}</p>
              </div>
              <div className="card">
                <p className="text-sm text-gray-600 mb-1">Ticket Más Alto</p>
                <p className="text-xl font-bold text-green-600">${resumen.ticketMasAlto.toFixed(2)}</p>
              </div>
              <div className="card">
                <p className="text-sm text-gray-600 mb-1">Ticket Más Bajo</p>
                <p className="text-xl font-bold text-gray-600">${resumen.ticketMasBajo.toFixed(2)}</p>
              </div>
            </div>

            {/* Información del Período */}
            <div className="card bg-blue-50 border border-blue-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-600 mb-1">Período del Reporte</p>
                  <p className="font-semibold text-blue-900">
                    {new Date(resumen.fechaInicio).toLocaleDateString('es-DO')} - {new Date(resumen.fechaFin).toLocaleDateString('es-DO')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-blue-600 mb-1">Generado</p>
                  <p className="text-sm font-medium text-blue-900">
                    {resumen.fechaGeneracion} {resumen.horaGeneracion}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}

        {!resumen && (
          <div className="card text-center py-12">
            <p className="text-gray-500">No hay datos disponibles para el período seleccionado</p>
          </div>
        )}
      </div>
    </CajeroLayout>
  );
}
