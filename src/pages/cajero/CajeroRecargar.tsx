import { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import CajeroLayout from '../../components/cajero/CajeroLayout';
import { useCajeroData } from '../../context/CajeroDataContext';
import { useCajeroAuth } from '../../context/CajeroAuthContext';
import { Jugador } from '../../types';

export default function CajeroRecargar() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { jugadores, buscarJugador, recargarSaldoJugador, obtenerMovimientosJugador, obtenerJugador } = useCajeroData();
  const { cajero } = useCajeroAuth();
  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [jugadorSeleccionado, setJugadorSeleccionado] = useState<Jugador | null>(null);
  const [monto, setMonto] = useState('');
  const [metodoPago, setMetodoPago] = useState('efectivo');
  const [descripcion, setDescripcion] = useState('');
  const [mostrandoConfirmacion, setMostrandoConfirmacion] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [ultimaRecarga, setUltimaRecarga] = useState<{ fecha: string; monto: number } | null>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Búsqueda con debounce para mejor rendimiento
  const [resultadosBusqueda, setResultadosBusqueda] = useState<Jugador[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [sinResultados, setSinResultados] = useState(false);

  // Cargar jugador desde URL si existe jugadorId
  useEffect(() => {
    const jugadorId = searchParams.get('jugadorId');
    if (jugadorId && jugadores.length > 0) {
      const jugador = obtenerJugador(jugadorId);
      if (jugador) {
        setJugadorSeleccionado(jugador);
        // Limpiar parámetro de URL después de cargar
        navigate('/cajero/recargar', { replace: true });
      }
    }
  }, [searchParams, jugadores, obtenerJugador, navigate]);

  useEffect(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    if (!terminoBusqueda.trim()) {
      // Si no hay término de búsqueda, mostrar todos los jugadores
      setResultadosBusqueda(jugadores);
      setBuscando(false);
      setSinResultados(false);
      return;
    }

    setBuscando(true);
    setSinResultados(false);
    debounceTimer.current = setTimeout(() => {
      const resultados = buscarJugador(terminoBusqueda);
      if (resultados.length === 0) {
        // Si no hay resultados, mostrar todos los jugadores
        setResultadosBusqueda(jugadores);
        setSinResultados(true);
      } else {
        setResultadosBusqueda(resultados);
        setSinResultados(false);
      }
      setBuscando(false);
    }, 300);

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [terminoBusqueda, buscarJugador, jugadores]);

  // Obtener última recarga cuando se selecciona un jugador
  useEffect(() => {
    if (jugadorSeleccionado) {
      const movimientos = obtenerMovimientosJugador(jugadorSeleccionado.id);
      const recargas = movimientos
        .filter((m) => m.tipo === 'recarga')
        .sort((a, b) => {
          const fechaA = new Date(`${a.fecha} ${a.hora}`).getTime();
          const fechaB = new Date(`${b.fecha} ${b.hora}`).getTime();
          return fechaB - fechaA;
        });
      
      if (recargas.length > 0) {
        const ultima = recargas[0];
        setUltimaRecarga({
          fecha: `${ultima.fecha} ${ultima.hora}`,
          monto: ultima.monto,
        });
      } else {
        setUltimaRecarga(null);
      }
    }
  }, [jugadorSeleccionado, obtenerMovimientosJugador]);

  const montosRapidos = [100, 500, 1000, 2000, 5000, 10000];

  const handleMontoRapido = (montoRapido: number) => {
    setMonto(montoRapido.toString());
  };

  const handleConfirmar = () => {
    if (!jugadorSeleccionado) {
      setMensaje({ tipo: 'error', texto: 'Debes seleccionar un jugador' });
      return;
    }

    const montoNum = parseFloat(monto);
    if (isNaN(montoNum) || montoNum <= 0) {
      setMensaje({ tipo: 'error', texto: 'El monto debe ser mayor a 0' });
      return;
    }

    if (jugadorSeleccionado.estado === 'bloqueado') {
      setMensaje({ tipo: 'error', texto: 'No se puede recargar a un jugador bloqueado' });
      return;
    }

    setMostrandoConfirmacion(true);
    setMensaje(null);
  };

  const procesarRecarga = async () => {
    if (!jugadorSeleccionado) return;

    setIsLoading(true);
    const montoNum = parseFloat(monto);
    const resultado = recargarSaldoJugador(
      jugadorSeleccionado.id,
      montoNum,
      metodoPago,
      descripcion || undefined
    );

    setIsLoading(false);

    if (resultado.exito) {
      setMensaje({ tipo: 'exito', texto: resultado.mensaje });
      setMostrandoConfirmacion(false);
      setMonto('');
      setDescripcion('');
      setJugadorSeleccionado(null);
      setTerminoBusqueda('');
      setUltimaRecarga(null);
      setTimeout(() => {
        navigate('/cajero/dashboard');
      }, 2000);
    } else {
      setMensaje({ tipo: 'error', texto: resultado.mensaje });
      setMostrandoConfirmacion(false);
    }
  };

  const limpiarFormulario = () => {
    setJugadorSeleccionado(null);
    setMonto('');
    setDescripcion('');
    setTerminoBusqueda('');
    setUltimaRecarga(null);
    setMensaje(null);
  };

  if (mostrandoConfirmacion && jugadorSeleccionado) {
    return (
      <CajeroLayout>
        <div className="max-w-2xl mx-auto">
          <div className="card">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Confirmar Recarga</h2>

            <div className="bg-gray-50 rounded-lg p-6 mb-6 space-y-4">
              <div className="flex justify-between">
                <span className="text-gray-600">Jugador:</span>
                <span className="font-bold text-gray-900">{jugadorSeleccionado.nombre}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Usuario:</span>
                <span className="font-bold text-gray-900">{jugadorSeleccionado.usuario}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Saldo actual:</span>
                <span className="font-bold text-gray-900">
                  {jugadorSeleccionado.saldo.toLocaleString()} pts
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-gray-300">
                <span className="text-gray-600">Monto a recargar:</span>
                <span className="font-bold text-lg text-gray-900">
                  {parseFloat(monto).toLocaleString()} pts
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Método de pago:</span>
                <span className="font-bold text-gray-900 capitalize">{metodoPago}</span>
              </div>
              {descripcion && (
                <div>
                  <span className="text-gray-600">Descripción:</span>
                  <p className="text-gray-900 mt-1">{descripcion}</p>
                </div>
              )}
              {cajero && cajero.porcentajeComision > 0 && (
                <div className="flex justify-between pt-3 border-t border-gray-300">
                  <span className="text-gray-600">Tu comisión ({cajero.porcentajeComision}%):</span>
                  <span className="font-bold text-blue-600">
                    {((parseFloat(monto) * cajero.porcentajeComision) / 100).toLocaleString()} pts
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-3 border-t border-gray-300">
                <span className="text-lg font-semibold text-gray-900">Nuevo saldo:</span>
                <span className="text-lg font-bold text-green-600">
                  {(jugadorSeleccionado.saldo + parseFloat(monto)).toLocaleString()} pts
                </span>
              </div>
            </div>

            <div className="flex gap-4">
              <button 
                onClick={procesarRecarga} 
                disabled={isLoading}
                className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Procesando...' : 'Confirmar Recarga'}
              </button>
              <button
                onClick={() => setMostrandoConfirmacion(false)}
                disabled={isLoading}
                className="btn-secondary flex-1 disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      </CajeroLayout>
    );
  }

  return (
    <CajeroLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Recargar Saldo</h2>
          <p className="text-gray-600 mt-1">Procesa recargas de saldo para jugadores</p>
        </div>

        {mensaje && (
          <div
            className={`p-4 rounded-lg ${
              mensaje.tipo === 'exito'
                ? 'bg-green-50 border border-green-200 text-green-800'
                : 'bg-red-50 border border-red-200 text-red-800'
            }`}
          >
            {mensaje.texto}
          </div>
        )}

        {/* Búsqueda de jugador */}
        <div className="card">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Buscar Jugador
          </label>
          <div className="relative">
            <input
              type="text"
              value={terminoBusqueda}
              onChange={(e) => {
                setTerminoBusqueda(e.target.value);
                setJugadorSeleccionado(null);
                setUltimaRecarga(null);
              }}
              className="input-field w-full pl-10"
              placeholder="Buscar por nombre, usuario, teléfono..."
              autoFocus
            />
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {buscando && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <div className="w-5 h-5 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>

          {!buscando && resultadosBusqueda.length > 0 && (
            <div className="mt-4">
              {sinResultados && terminoBusqueda.trim() && (
                <div className="mb-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    No se encontraron jugadores con "<strong>{terminoBusqueda}</strong>". Mostrando todos los jugadores:
                  </p>
                </div>
              )}
              {!terminoBusqueda.trim() && (
                <p className="text-sm text-gray-600 mb-3 font-medium">
                  Todos los jugadores ({resultadosBusqueda.length}):
                </p>
              )}
              {terminoBusqueda.trim() && !sinResultados && (
                <p className="text-sm text-gray-600 mb-3 font-medium">
                  Resultados de búsqueda ({resultadosBusqueda.length}):
                </p>
              )}
              <div className="space-y-2">
                {resultadosBusqueda.map((jugador) => (
                <button
                  key={jugador.id}
                  onClick={() => setJugadorSeleccionado(jugador)}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                    jugadorSeleccionado?.id === jugador.id
                      ? 'border-green-600 bg-green-50'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  } ${jugador.estado === 'bloqueado' ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={jugador.estado === 'bloqueado'}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-gray-900">{jugador.nombre}</h4>
                        {jugador.estado === 'bloqueado' && (
                          <span className="text-xs px-2 py-1 bg-red-100 text-red-800 rounded-full">
                            Bloqueado
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600">{jugador.usuario} • {jugador.telefono}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-900">{jugador.saldo.toLocaleString()} pts</p>
                    </div>
                  </div>
                </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Formulario de recarga */}
        {jugadorSeleccionado && (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Recargar saldo para: {jugadorSeleccionado.nombre}
              </h3>
              <button
                onClick={limpiarFormulario}
                className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Cambiar jugador
              </button>
            </div>

            {/* Información del jugador */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-600 mb-1">Usuario</p>
                  <p className="font-semibold text-gray-900">{jugadorSeleccionado.usuario}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 mb-1">Teléfono</p>
                  <p className="font-semibold text-gray-900">{jugadorSeleccionado.telefono}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 mb-1">Saldo Actual</p>
                  <p className="font-bold text-lg text-green-600">
                    {jugadorSeleccionado.saldo.toLocaleString()} pts
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 mb-1">Estado</p>
                  <span className={`inline-block px-2 py-1 text-xs rounded-full ${
                    jugadorSeleccionado.estado === 'activo'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {jugadorSeleccionado.estado === 'activo' ? 'Activo' : 'Bloqueado'}
                  </span>
                </div>
              </div>
              {ultimaRecarga && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-xs text-gray-600 mb-1">Última Recarga</p>
                  <p className="text-sm text-gray-900">
                    {ultimaRecarga.monto.toLocaleString()} pts - {ultimaRecarga.fecha}
                  </p>
                </div>
              )}
            </div>

            {/* Montos rápidos */}
            <div className="mb-6">
              <p className="text-sm text-gray-600 mb-3">Montos rápidos (puntos)</p>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                {montosRapidos.map((montoRapido) => (
                  <button
                    key={montoRapido}
                    onClick={() => handleMontoRapido(montoRapido)}
                    className={`px-3 py-2 rounded-lg border-2 transition-colors text-sm ${
                      monto === montoRapido.toString()
                        ? 'border-green-600 bg-green-50 text-green-700 font-semibold'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                    }`}
                  >
                    {montoRapido.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Monto personalizado */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Monto a recargar
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={monto}
                  onChange={(e) => setMonto(e.target.value)}
                  className="input-field pr-16"
                  placeholder="Ej: 1000"
                  min="1"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">pts</span>
              </div>
              {monto && (
                <p className="text-sm text-gray-700 mt-2">
                  Equivalente: <strong>${(parseFloat(monto) || 0).toFixed(2)} USD</strong>
                </p>
              )}
            </div>

            {/* Método de pago */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Método de pago
              </label>
              <select
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value)}
                className="input-field"
              >
                <option value="efectivo">Efectivo</option>
                <option value="transferencia">Transferencia bancaria</option>
                <option value="tarjeta">Tarjeta de crédito/débito</option>
                <option value="otro">Otro</option>
              </select>
            </div>

            {/* Descripción opcional */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Descripción (opcional)
              </label>
              <textarea
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                className="input-field"
                rows={3}
                placeholder="Notas adicionales sobre la recarga..."
              />
            </div>

            {/* Resumen de la transacción */}
            {monto && parseFloat(monto) > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h4 className="font-semibold text-blue-900 mb-3">Resumen de la Transacción</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-blue-700">Saldo actual:</span>
                    <span className="font-semibold text-blue-900">
                      {jugadorSeleccionado.saldo.toLocaleString()} pts
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Monto a recargar:</span>
                    <span className="font-semibold text-blue-900">
                      {parseFloat(monto).toLocaleString()} pts
                    </span>
                  </div>
                  {cajero && cajero.porcentajeComision > 0 && (
                    <div className="flex justify-between">
                      <span className="text-blue-700">Tu comisión ({cajero.porcentajeComision}%):</span>
                      <span className="font-semibold text-blue-600">
                        {((parseFloat(monto) * cajero.porcentajeComision) / 100).toLocaleString()} pts
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-blue-200">
                    <span className="font-bold text-blue-900">Nuevo saldo:</span>
                    <span className="font-bold text-lg text-green-600">
                      {(jugadorSeleccionado.saldo + parseFloat(monto)).toLocaleString()} pts
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Botón continuar */}
            <button
              onClick={handleConfirmar}
              disabled={!monto || parseFloat(monto) <= 0 || jugadorSeleccionado.estado === 'bloqueado'}
              className="btn-primary w-full text-lg py-4 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continuar con la Recarga
            </button>
          </div>
        )}
      </div>
    </CajeroLayout>
  );
}
