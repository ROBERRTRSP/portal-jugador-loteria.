import { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import CajeroLayout from '../../components/cajero/CajeroLayout';
import { useCajeroData } from '../../context/CajeroDataContext';
import { Jugador } from '../../types';

export default function CajeroJugadores() {
  const navigate = useNavigate();
  const { 
    jugadores, 
    buscarJugador, 
    obtenerMovimientosJugador,
    bloquearJugador,
    desbloquearJugador,
    ajustarSaldoJugador
  } = useCajeroData();
  
  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'todos' | 'activo' | 'bloqueado'>('todos');
  const [ordenamiento, setOrdenamiento] = useState<'nombre' | 'saldo-desc' | 'saldo-asc'>('nombre');
  const [jugadorSeleccionado, setJugadorSeleccionado] = useState<Jugador | null>(null);
  const [mostrandoBloquear, setMostrandoBloquear] = useState(false);
  const [mostrandoAjuste, setMostrandoAjuste] = useState(false);
  const [razonBloqueo, setRazonBloqueo] = useState('');
  const [montoAjuste, setMontoAjuste] = useState('');
  const [tipoAjuste, setTipoAjuste] = useState<'positivo' | 'negativo'>('positivo');
  const [razonAjuste, setRazonAjuste] = useState('');
  const [referenciaAjuste, setReferenciaAjuste] = useState('');
  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null);
  const [buscando, setBuscando] = useState(false);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Lista de jugadores a mostrar (todos por defecto, filtrados por búsqueda y filtros)
  const jugadoresAMostrar = useMemo(() => {
    let lista = jugadores;

    // Aplicar búsqueda
    if (terminoBusqueda.trim()) {
      lista = buscarJugador(terminoBusqueda);
    }

    // Aplicar filtro de estado
    if (filtroEstado !== 'todos') {
      lista = lista.filter((j) => j.estado === filtroEstado);
    }

    // Aplicar ordenamiento
    const listaOrdenada = [...lista].sort((a, b) => {
      switch (ordenamiento) {
        case 'nombre':
          return a.nombre.localeCompare(b.nombre);
        case 'saldo-desc':
          return b.saldo - a.saldo;
        case 'saldo-asc':
          return a.saldo - b.saldo;
        default:
          return 0;
      }
    });

    return listaOrdenada;
  }, [jugadores, terminoBusqueda, filtroEstado, ordenamiento, buscarJugador]);

  // Búsqueda con debounce para el indicador de carga
  useEffect(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    if (!terminoBusqueda.trim()) {
      setBuscando(false);
      return;
    }

    setBuscando(true);
    debounceTimer.current = setTimeout(() => {
      setBuscando(false);
    }, 300);

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [terminoBusqueda]);

  // Actualizar jugador seleccionado cuando cambian los jugadores
  useEffect(() => {
    if (jugadorSeleccionado) {
      const jugadorActualizado = jugadores.find((j) => j.id === jugadorSeleccionado.id);
      if (jugadorActualizado) {
        setJugadorSeleccionado(jugadorActualizado);
      }
    }
  }, [jugadores, jugadorSeleccionado]);

  const movimientosJugador = useMemo(() => {
    if (!jugadorSeleccionado) return [];
    return obtenerMovimientosJugador(jugadorSeleccionado.id);
  }, [jugadorSeleccionado, obtenerMovimientosJugador]);

  // Estadísticas del jugador
  const estadisticasJugador = useMemo(() => {
    if (!jugadorSeleccionado) return null;
    
    const recargas = movimientosJugador.filter((m) => m.tipo === 'recarga');
    const apuestas = movimientosJugador.filter((m) => m.tipo === 'apuesta');
    const premios = movimientosJugador.filter((m) => m.tipo === 'premio');
    
    return {
      totalRecargas: recargas.length,
      montoRecargas: recargas.reduce((sum, m) => sum + m.monto, 0),
      totalApuestas: apuestas.length,
      montoApuestas: Math.abs(apuestas.reduce((sum, m) => sum + m.monto, 0)),
      totalPremios: premios.length,
      montoPremios: premios.reduce((sum, m) => sum + m.monto, 0),
      ultimaRecarga: recargas.length > 0 ? recargas[0] : null,
      ultimaApuesta: apuestas.length > 0 ? apuestas[0] : null,
    };
  }, [movimientosJugador, jugadorSeleccionado]);

  const handleBloquear = () => {
    if (!jugadorSeleccionado || !razonBloqueo.trim()) {
      setMensaje({ tipo: 'error', texto: 'Debe proporcionar una razón para bloquear' });
      return;
    }

    const resultado = bloquearJugador(jugadorSeleccionado.id, razonBloqueo);
    if (resultado.exito) {
      setMensaje({ tipo: 'exito', texto: resultado.mensaje });
      setMostrandoBloquear(false);
      setRazonBloqueo('');
      // Actualizar jugador seleccionado
      const jugadorActualizado = jugadores.find((j) => j.id === jugadorSeleccionado.id);
      if (jugadorActualizado) {
        setJugadorSeleccionado(jugadorActualizado);
      }
    } else {
      setMensaje({ tipo: 'error', texto: resultado.mensaje });
    }
  };

  const handleDesbloquear = () => {
    if (!jugadorSeleccionado || !razonBloqueo.trim()) {
      setMensaje({ tipo: 'error', texto: 'Debe proporcionar una razón para desbloquear' });
      return;
    }

    const resultado = desbloquearJugador(jugadorSeleccionado.id, razonBloqueo);
    if (resultado.exito) {
      setMensaje({ tipo: 'exito', texto: resultado.mensaje });
      setMostrandoBloquear(false);
      setRazonBloqueo('');
      // Actualizar jugador seleccionado
      const jugadorActualizado = jugadores.find((j) => j.id === jugadorSeleccionado.id);
      if (jugadorActualizado) {
        setJugadorSeleccionado(jugadorActualizado);
      }
    } else {
      setMensaje({ tipo: 'error', texto: resultado.mensaje });
    }
  };

  const handleAjustarSaldo = () => {
    if (!jugadorSeleccionado || !montoAjuste || !razonAjuste.trim()) {
      setMensaje({ tipo: 'error', texto: 'Complete todos los campos requeridos' });
      return;
    }

    const montoNum = parseFloat(montoAjuste);
    if (isNaN(montoNum) || montoNum <= 0) {
      setMensaje({ tipo: 'error', texto: 'El monto debe ser mayor a 0' });
      return;
    }

    const resultado = ajustarSaldoJugador(
      jugadorSeleccionado.id,
      montoNum,
      tipoAjuste,
      razonAjuste,
      referenciaAjuste || undefined
    );

    if (resultado.exito) {
      setMensaje({ tipo: 'exito', texto: resultado.mensaje });
      setMostrandoAjuste(false);
      setMontoAjuste('');
      setRazonAjuste('');
      setReferenciaAjuste('');
      // Actualizar jugador seleccionado
      const jugadorActualizado = jugadores.find((j) => j.id === jugadorSeleccionado.id);
      if (jugadorActualizado) {
        setJugadorSeleccionado(jugadorActualizado);
      }
    } else {
      setMensaje({ tipo: 'error', texto: resultado.mensaje });
    }
  };

  return (
    <CajeroLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Gestión de Jugadores</h2>
            <p className="text-gray-600 mt-1">Busca y gestiona jugadores del sistema</p>
          </div>
          <button
            onClick={() => navigate('/cajero/jugadores/nuevo')}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg shadow-sm"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
            Crear jugador
          </button>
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

        {/* Búsqueda y Filtros */}
        <div className="card">
          <div className="mb-4">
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
                }}
                className="input-field w-full pl-10"
                placeholder="Buscar por nombre, usuario, teléfono o ID..."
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
          </div>

          {/* Filtros y Ordenamiento */}
          <div className="flex flex-wrap gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs text-gray-600 mb-1">Filtrar por Estado</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setFiltroEstado('todos')}
                  className={`px-3 py-1.5 text-sm rounded-lg border-2 transition-colors ${
                    filtroEstado === 'todos'
                      ? 'border-blue-600 bg-blue-50 text-blue-700 font-medium'
                      : 'border-gray-200 text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Todos
                </button>
                <button
                  onClick={() => setFiltroEstado('activo')}
                  className={`px-3 py-1.5 text-sm rounded-lg border-2 transition-colors ${
                    filtroEstado === 'activo'
                      ? 'border-green-600 bg-green-50 text-green-700 font-medium'
                      : 'border-gray-200 text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Activos
                </button>
                <button
                  onClick={() => setFiltroEstado('bloqueado')}
                  className={`px-3 py-1.5 text-sm rounded-lg border-2 transition-colors ${
                    filtroEstado === 'bloqueado'
                      ? 'border-red-600 bg-red-50 text-red-700 font-medium'
                      : 'border-gray-200 text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Bloqueados
                </button>
              </div>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs text-gray-600 mb-1">Ordenar por</label>
              <select
                value={ordenamiento}
                onChange={(e) => setOrdenamiento(e.target.value as 'nombre' | 'saldo-desc' | 'saldo-asc')}
                className="input-field w-full text-sm"
              >
                <option value="nombre">Nombre (A-Z)</option>
                <option value="saldo-desc">Saldo (Mayor a Menor)</option>
                <option value="saldo-asc">Saldo (Menor a Mayor)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Lista de Jugadores */}
        <div className="card">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Jugadores ({jugadoresAMostrar.length})
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate('/cajero/jugadores/nuevo')}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Crear jugador
              </button>
              {terminoBusqueda && (
                <button
                  onClick={() => {
                    setTerminoBusqueda('');
                    setJugadorSeleccionado(null);
                  }}
                  className="text-sm text-blue-600 hover:text-blue-700"
                >
                  Limpiar búsqueda
                </button>
              )}
            </div>
          </div>

          {jugadoresAMostrar.length > 0 ? (
            <div className="overflow-x-auto">
              {/* Vista de Tabla para Desktop */}
              <div className="hidden md:block">
                <table className="w-full">
                  <thead>
                    <tr className="border-b-2 border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Nombre</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Usuario</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Teléfono</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Saldo</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Estado</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jugadoresAMostrar.map((jugador) => (
                      <tr
                        key={jugador.id}
                        onClick={() => setJugadorSeleccionado(jugador)}
                        className={`border-b border-gray-100 cursor-pointer transition-colors hover:bg-gray-50 ${
                          jugadorSeleccionado?.id === jugador.id ? 'bg-green-50' : ''
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="font-semibold text-gray-900">{jugador.nombre}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-sm text-gray-600">{jugador.usuario}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-sm text-gray-600">{jugador.telefono}</div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className={`font-bold text-lg ${
                            jugador.saldo === 0 
                              ? 'text-red-600' 
                              : jugador.saldo < 100 
                              ? 'text-orange-600' 
                              : 'text-green-600'
                          }`}>
                            {jugador.saldo.toLocaleString()} pts
                          </div>
                          <div className="text-xs text-gray-500">${jugador.saldo.toFixed(2)}</div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                              jugador.estado === 'activo'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {jugador.estado === 'activo' ? '✅ Activo' : '⛔ Bloqueado'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex gap-2 justify-center">
                            {jugador.estado === 'activo' && (
                              <button
                                onClick={() => navigate(`/cajero/recargar?jugadorId=${jugador.id}`)}
                                className="px-3 py-1.5 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 transition-colors font-medium"
                              >
                                Recargar
                              </button>
                            )}
                            <button
                              onClick={() => setJugadorSeleccionado(jugador)}
                              className="px-3 py-1.5 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700 transition-colors font-medium"
                            >
                              Ver
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Vista de Tarjetas para Mobile */}
              <div className="md:hidden space-y-3">
                {jugadoresAMostrar.map((jugador) => (
                  <div
                    key={jugador.id}
                    onClick={() => setJugadorSeleccionado(jugador)}
                    className={`p-4 rounded-lg border-2 transition-all cursor-pointer ${
                      jugadorSeleccionado?.id === jugador.id
                        ? 'border-green-600 bg-green-50'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-gray-900">{jugador.nombre}</h4>
                          <span
                            className={`text-xs px-2 py-1 rounded-full ${
                              jugador.estado === 'activo'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {jugador.estado === 'activo' ? '✅' : '⛔'}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">{jugador.usuario}</p>
                        <p className="text-sm text-gray-600">{jugador.telefono}</p>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold text-lg ${
                          jugador.saldo === 0 
                            ? 'text-red-600' 
                            : jugador.saldo < 100 
                            ? 'text-orange-600' 
                            : 'text-green-600'
                        }`}>
                          {jugador.saldo.toLocaleString()} pts
                        </p>
                        <p className="text-xs text-gray-600">${jugador.saldo.toFixed(2)}</p>
                      </div>
                    </div>
                    {jugador.estado === 'activo' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/cajero/recargar?jugadorId=${jugador.id}`);
                        }}
                        className="w-full mt-2 px-3 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors font-medium"
                      >
                        Recargar Saldo
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              {terminoBusqueda ? (
                <>
                  <p className="text-gray-500 mb-2">No se encontraron jugadores</p>
                  <p className="text-sm text-gray-400">Intenta con otro término de búsqueda</p>
                </>
              ) : (
                <p className="text-gray-500">No hay jugadores registrados</p>
              )}
            </div>
          )}
        </div>

        {/* Detalles del jugador seleccionado */}
        {jugadorSeleccionado && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Información del jugador */}
              <div className="card lg:col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Información del Jugador</h3>
                  <div className="flex gap-2">
                    {jugadorSeleccionado.estado === 'activo' ? (
                      <button
                        onClick={() => setMostrandoBloquear(true)}
                        className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors"
                      >
                        Bloquear
                      </button>
                    ) : (
                      <button
                        onClick={() => setMostrandoBloquear(true)}
                        className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                      >
                        Desbloquear
                      </button>
                    )}
                    <button
                      onClick={() => setMostrandoAjuste(true)}
                      className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Ajustar Saldo
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="text-xs text-gray-600">Nombre</label>
                    <p className="font-semibold text-gray-900">{jugadorSeleccionado.nombre}</p>
                  </div>
                  <div>
                    <label className="text-xs text-gray-600">Usuario</label>
                    <p className="font-semibold text-gray-900">{jugadorSeleccionado.usuario}</p>
                  </div>
                  <div>
                    <label className="text-xs text-gray-600">Teléfono</label>
                    <p className="font-semibold text-gray-900">{jugadorSeleccionado.telefono}</p>
                  </div>
                  <div>
                    <label className="text-xs text-gray-600">Estado</label>
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                        jugadorSeleccionado.estado === 'activo'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {jugadorSeleccionado.estado === 'activo' ? 'Activo' : 'Bloqueado'}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <label className="text-xs text-gray-600">Saldo Actual</label>
                  <p className="text-3xl font-bold text-green-600">
                    {jugadorSeleccionado.saldo.toLocaleString()} pts
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    ${jugadorSeleccionado.saldo.toFixed(2)} USD
                  </p>
                </div>

                {/* Estadísticas */}
                {estadisticasJugador && (
                  <div className="mt-6 pt-4 border-t border-gray-200">
                    <h4 className="text-sm font-semibold text-gray-900 mb-3">Estadísticas</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      <div>
                        <p className="text-xs text-gray-600">Total Recargas</p>
                        <p className="font-bold text-gray-900">{estadisticasJugador.totalRecargas}</p>
                        <p className="text-xs text-gray-600">{estadisticasJugador.montoRecargas.toLocaleString()} pts</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Total Apuestas</p>
                        <p className="font-bold text-gray-900">{estadisticasJugador.totalApuestas}</p>
                        <p className="text-xs text-gray-600">{estadisticasJugador.montoApuestas.toLocaleString()} pts</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Premios Ganados</p>
                        <p className="font-bold text-green-600">{estadisticasJugador.totalPremios}</p>
                        <p className="text-xs text-gray-600">{estadisticasJugador.montoPremios.toLocaleString()} pts</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Movimientos recientes */}
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Movimientos Recientes</h3>
                {movimientosJugador.length > 0 ? (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {movimientosJugador.slice(0, 15).map((movimiento) => (
                      <div
                        key={movimiento.id}
                        className="p-3 bg-gray-50 rounded-lg border border-gray-200"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-gray-900 capitalize">
                            {movimiento.tipo}
                          </span>
                          <span
                            className={`text-xs font-bold ${
                              movimiento.monto > 0 ? 'text-green-600' : 'text-red-600'
                            }`}
                          >
                            {movimiento.monto > 0 ? '+' : ''}
                            {movimiento.monto.toLocaleString()} pts
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 truncate">{movimiento.descripcion}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {movimiento.fecha} {movimiento.hora}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">No hay movimientos</p>
                )}
              </div>
            </div>
          </>
        )}

        {/* Modal Bloquear/Desbloquear */}
        {mostrandoBloquear && jugadorSeleccionado && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">
                {jugadorSeleccionado.estado === 'activo' ? 'Bloquear Jugador' : 'Desbloquear Jugador'}
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Jugador: <strong>{jugadorSeleccionado.nombre}</strong>
              </p>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Razón {jugadorSeleccionado.estado === 'activo' ? 'del bloqueo' : 'del desbloqueo'} *
                </label>
                <textarea
                  value={razonBloqueo}
                  onChange={(e) => setRazonBloqueo(e.target.value)}
                  className="input-field w-full"
                  rows={4}
                  placeholder="Describe la razón..."
                  required
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={jugadorSeleccionado.estado === 'activo' ? handleBloquear : handleDesbloquear}
                  disabled={!razonBloqueo.trim()}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {jugadorSeleccionado.estado === 'activo' ? 'Bloquear' : 'Desbloquear'}
                </button>
                <button
                  onClick={() => {
                    setMostrandoBloquear(false);
                    setRazonBloqueo('');
                  }}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-4 rounded-lg"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Ajustar Saldo */}
        {mostrandoAjuste && jugadorSeleccionado && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Ajustar Saldo</h3>
              <p className="text-sm text-gray-600 mb-4">
                Jugador: <strong>{jugadorSeleccionado.nombre}</strong>
              </p>
              <p className="text-sm text-gray-600 mb-4">
                Saldo actual: <strong>{jugadorSeleccionado.saldo.toLocaleString()} pts</strong>
              </p>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Ajuste *</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setTipoAjuste('positivo')}
                    className={`flex-1 py-2 px-4 rounded-lg border-2 font-medium ${
                      tipoAjuste === 'positivo'
                        ? 'border-green-600 bg-green-50 text-green-700'
                        : 'border-gray-200 text-gray-700'
                    }`}
                  >
                    Agregar Saldo
                  </button>
                  <button
                    onClick={() => setTipoAjuste('negativo')}
                    className={`flex-1 py-2 px-4 rounded-lg border-2 font-medium ${
                      tipoAjuste === 'negativo'
                        ? 'border-red-600 bg-red-50 text-red-700'
                        : 'border-gray-200 text-gray-700'
                    }`}
                  >
                    Quitar Saldo
                  </button>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Monto (puntos) *</label>
                <input
                  type="number"
                  value={montoAjuste}
                  onChange={(e) => setMontoAjuste(e.target.value)}
                  className="input-field w-full"
                  placeholder="Ej: 1000"
                  min="1"
                  required
                />
                {montoAjuste && (
                  <p className="text-xs text-gray-600 mt-1">
                    Nuevo saldo: <strong>
                      {(jugadorSeleccionado.saldo + (tipoAjuste === 'positivo' ? parseFloat(montoAjuste) || 0 : -(parseFloat(montoAjuste) || 0))).toLocaleString()} pts
                    </strong>
                  </p>
                )}
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Razón del ajuste *</label>
                <textarea
                  value={razonAjuste}
                  onChange={(e) => setRazonAjuste(e.target.value)}
                  className="input-field w-full"
                  rows={3}
                  placeholder="Describe la razón del ajuste..."
                  required
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Referencia (opcional)</label>
                <input
                  type="text"
                  value={referenciaAjuste}
                  onChange={(e) => setReferenciaAjuste(e.target.value)}
                  className="input-field w-full"
                  placeholder="Número de ticket, transacción, etc."
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleAjustarSaldo}
                  disabled={!montoAjuste || !razonAjuste.trim()}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Confirmar Ajuste
                </button>
                <button
                  onClick={() => {
                    setMostrandoAjuste(false);
                    setMontoAjuste('');
                    setRazonAjuste('');
                    setReferenciaAjuste('');
                  }}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-4 rounded-lg"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </CajeroLayout>
  );
}
