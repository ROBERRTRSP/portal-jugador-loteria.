import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminData } from '../../../context/AdminDataContext';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { Jugada, TipoApuesta, Ticket } from '../../../types';
import { tiposApuestaConfig } from '../../../data/mockData';
import { sorteoDisponibleAhora } from '../../../utils/sorteoHorario';

type Paso = 'jugador' | 'loteria' | 'tipo' | 'numeros' | 'monto' | 'resumen' | 'confirmado';

export default function AdminNuevaVenta() {
  const navigate = useNavigate();
  const {
    obtenerJugadores,
    crearTicket,
    agregarAuditLog,
    loterias: mockLoterias,
    sorteos: mockSorteos,
  } = useAdminData();
  const { tienePermiso } = useAdminAuth();

  const [pasoActual, setPasoActual] = useState<Paso>('jugador');
  const [jugadorSeleccionado, setJugadorSeleccionado] = useState<string>('');
  const [busquedaJugador, setBusquedaJugador] = useState('');
  const [loteriaSeleccionada, setLoteriaSeleccionada] = useState<string>('');
  const [sorteoSeleccionado, setSorteoSeleccionado] = useState<string>('');
  const [tipoApuesta, setTipoApuesta] = useState<TipoApuesta>('quiniela');
  const [numeros, setNumeros] = useState<string[]>(['', '']);
  const [monto, setMonto] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [ticketCreado, setTicketCreado] = useState<Ticket | null>(null);

  const jugadores = obtenerJugadores();
  const jugador = jugadores.find((j) => j.id === jugadorSeleccionado);

  // Filtrar jugadores por búsqueda
  const jugadoresFiltrados = useMemo(() => {
    if (!busquedaJugador.trim()) return jugadores.slice(0, 10);
    
    const busqueda = busquedaJugador.toLowerCase();
    return jugadores.filter(
      (j) =>
        j.nombre.toLowerCase().includes(busqueda) ||
        j.usuario.toLowerCase().includes(busqueda) ||
        j.telefono.includes(busqueda)
    );
  }, [jugadores, busquedaJugador]);

  // Sorteos disponibles para la lotería seleccionada
  const sorteosDisponibles = useMemo(() => {
    if (!loteriaSeleccionada) return [];
    
    return mockSorteos.filter(
      (s) => s.loteriaId === loteriaSeleccionada && s.activo && sorteoDisponibleAhora(s)
    );
  }, [loteriaSeleccionada]);

  // Validar si sorteo está abierto
  const sorteoAbierto = useMemo(() => {
    if (!sorteoSeleccionado) return false;
    
    const sorteo = mockSorteos.find((s) => s.id === sorteoSeleccionado);
    return sorteo ? sorteoDisponibleAhora(sorteo) : false;
  }, [sorteoSeleccionado]);

  // Configuración del tipo de apuesta
  const configTipoApuesta = tiposApuestaConfig.find((t) => t.tipo === tipoApuesta);

  // Validar números según tipo de apuesta
  const validarNumeros = (): boolean => {
    const nuevosErrores: Record<string, string> = {};
    
    if (!configTipoApuesta) {
      nuevosErrores.numeros = 'Tipo de apuesta no válido';
      setErrores(nuevosErrores);
      return false;
    }
    
    const numerosCompletos = numeros.slice(0, configTipoApuesta.cantidadNumeros);
    const numerosVacios = numerosCompletos.filter((n) => !n || n.length !== 2);
    
    if (numerosVacios.length > 0) {
      nuevosErrores.numeros = `Debe ingresar ${configTipoApuesta.cantidadNumeros} número(s) de 2 dígitos`;
      setErrores(nuevosErrores);
      return false;
    }
    
    // Validar rango (00-99)
    for (const numero of numerosCompletos) {
      const num = parseInt(numero);
      if (isNaN(num) || num < 0 || num > 99) {
        nuevosErrores.numeros = 'Los números deben estar entre 00 y 99';
        setErrores(nuevosErrores);
        return false;
      }
    }
    
    setErrores({});
    return true;
  };

  // Validar monto
  const validarMonto = (): boolean => {
    const nuevosErrores: Record<string, string> = {};
    
    if (!monto || parseFloat(monto) <= 0) {
      nuevosErrores.monto = 'Debe ingresar un monto válido';
      setErrores(nuevosErrores);
      return false;
    }
    
    const montoNum = parseFloat(monto) * 100; // Convertir a puntos
    
    if (configTipoApuesta && montoNum < configTipoApuesta.montoMinimo) {
      nuevosErrores.monto = `Monto mínimo: $${(configTipoApuesta.montoMinimo / 100).toFixed(2)}`;
      setErrores(nuevosErrores);
      return false;
    }
    
    if (configTipoApuesta && montoNum > configTipoApuesta.montoMaximo) {
      nuevosErrores.monto = `Monto máximo: $${(configTipoApuesta.montoMaximo / 100).toFixed(2)}`;
      setErrores(nuevosErrores);
      return false;
    }
    
    // Validar saldo suficiente
    if (jugador && montoNum > jugador.saldo) {
      nuevosErrores.monto = `Saldo insuficiente. Disponible: $${(jugador.saldo / 100).toFixed(2)}`;
      setErrores(nuevosErrores);
      return false;
    }
    
    setErrores({});
    return true;
  };

  // Calcular total
  const montoTotal = useMemo(() => {
    const montoNum = parseFloat(monto) || 0;
    return montoNum * 100; // Convertir a puntos
  }, [monto]);

  // Avanzar al siguiente paso
  const avanzarPaso = () => {
    switch (pasoActual) {
      case 'jugador':
        if (!jugadorSeleccionado) {
          setErrores({ jugador: 'Debe seleccionar un jugador' });
          return;
        }
        if (jugador && jugador.estado !== 'activo') {
          setErrores({ jugador: 'El jugador está bloqueado' });
          return;
        }
        setPasoActual('loteria');
        break;
      case 'loteria':
        if (!loteriaSeleccionada || !sorteoSeleccionado) {
          setErrores({ loteria: 'Debe seleccionar lotería y sorteo' });
          return;
        }
        if (!sorteoAbierto) {
          setErrores({ loteria: 'El sorteo ya cerró' });
          return;
        }
        setPasoActual('tipo');
        break;
      case 'tipo':
        setPasoActual('numeros');
        // Ajustar array de números según tipo
        const cantidad = configTipoApuesta?.cantidadNumeros || 1;
        setNumeros(Array(cantidad).fill(''));
        break;
      case 'numeros':
        if (!validarNumeros()) return;
        setPasoActual('monto');
        break;
      case 'monto':
        if (!validarMonto()) return;
        setPasoActual('resumen');
        break;
    }
  };

  // Volver al paso anterior
  const retrocederPaso = () => {
    switch (pasoActual) {
      case 'loteria':
        setPasoActual('jugador');
        break;
      case 'tipo':
        setPasoActual('loteria');
        break;
      case 'numeros':
        setPasoActual('tipo');
        break;
      case 'monto':
        setPasoActual('numeros');
        break;
      case 'resumen':
        setPasoActual('monto');
        break;
    }
  };

  // Confirmar venta
  const confirmarVenta = async () => {
    if (!jugador || !loteriaSeleccionada || !sorteoSeleccionado || !validarNumeros() || !validarMonto()) {
      return;
    }

    setIsLoading(true);
    try {
      // Crear jugada
      const jugada: Jugada = {
        id: Date.now().toString(),
        loteriaId: loteriaSeleccionada,
        sorteoId: sorteoSeleccionado,
        tipoApuesta,
        numeros: numeros.slice(0, configTipoApuesta?.cantidadNumeros || 1).filter((n) => n),
        monto: montoTotal,
      };

      // Crear ticket (crearTicket ya descuenta el saldo y registra el movimiento de apuesta)
      const ticket = await crearTicket(jugador.id, [jugada], montoTotal);
      
      // Registrar en auditoría
      agregarAuditLog({
        usuarioId: 'admin',
        usuarioTipo: 'admin',
        accion: 'crear_ticket',
        entidadTipo: 'ticket',
        entidadId: ticket.id,
        cambiosNuevos: { jugadorId: jugador.id, monto: montoTotal },
      });

      setTicketCreado(ticket);
      setPasoActual('confirmado');
    } catch (error) {
      console.error('Error al crear ticket:', error);
      setErrores({ general: 'Error al crear el ticket. Intente nuevamente.' });
    } finally {
      setIsLoading(false);
    }
  };

  // Verificar permisos
  if (!tienePermiso('ventas.crear')) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <p className="text-red-600 font-medium">No tiene permisos para crear ventas</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Nueva Venta</h1>
          <p className="text-gray-600 mt-1">Crear ticket para jugador</p>
        </div>
        <button onClick={() => navigate('/admin/dashboard')} className="btn-secondary">
          Cancelar
        </button>
      </div>

      {/* Indicador de Pasos */}
      <div className="card">
        <div className="flex items-center justify-between">
          {[
            { id: 'jugador', label: 'Jugador', icon: '👤' },
            { id: 'loteria', label: 'Lotería', icon: '🎲' },
            { id: 'tipo', label: 'Tipo', icon: '📝' },
            { id: 'numeros', label: 'Números', icon: '🔢' },
            { id: 'monto', label: 'Monto', icon: '💰' },
            { id: 'resumen', label: 'Confirmar', icon: '✓' },
          ].map((paso, index) => {
            const pasoIndex = ['jugador', 'loteria', 'tipo', 'numeros', 'monto', 'resumen'].indexOf(pasoActual);
            const estaCompleto = index < pasoIndex;
            const estaActivo = paso.id === pasoActual;
            
            return (
              <div key={paso.id} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                      estaActivo
                        ? 'bg-primary-600 text-white'
                        : estaCompleto
                        ? 'bg-green-500 text-white'
                        : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    {estaCompleto ? '✓' : paso.icon}
                  </div>
                  <span className={`text-xs mt-2 ${estaActivo ? 'font-semibold text-primary-600' : 'text-gray-500'}`}>
                    {paso.label}
                  </span>
                </div>
                {index < 5 && (
                  <div className={`flex-1 h-1 mx-2 ${estaCompleto ? 'bg-green-500' : 'bg-gray-200'}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Error General */}
      {errores.general && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded">
          <p className="text-red-700 text-sm">{errores.general}</p>
        </div>
      )}

      {/* Paso 1: Selección de Jugador */}
      {pasoActual === 'jugador' && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Seleccionar Jugador</h2>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Buscar jugador (nombre, usuario o teléfono)
            </label>
            <input
              type="text"
              value={busquedaJugador}
              onChange={(e) => setBusquedaJugador(e.target.value)}
              placeholder="Buscar..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              autoFocus
            />
          </div>

          {jugador && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-900">{jugador.nombre}</p>
                  <p className="text-sm text-gray-600">{jugador.usuario} • {jugador.telefono}</p>
                  <p className="text-sm font-medium text-green-700 mt-1">
                    Saldo: ${(jugador.saldo / 100).toFixed(2)} USD ({jugador.saldo.toLocaleString()} pts)
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  jugador.estado === 'activo' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {jugador.estado === 'activo' ? 'Activo' : 'Bloqueado'}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {jugadoresFiltrados.map((j) => (
              <button
                key={j.id}
                onClick={() => {
                  setJugadorSeleccionado(j.id);
                  setErrores({});
                }}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  jugadorSeleccionado === j.id
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{j.nombre}</p>
                    <p className="text-sm text-gray-600">{j.usuario} • {j.telefono}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">
                      ${(j.saldo / 100).toFixed(2)} USD
                    </p>
                    <span className={`text-xs px-2 py-1 rounded ${
                      j.estado === 'activo' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {j.estado}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {errores.jugador && (
            <p className="text-red-600 text-sm mt-2">{errores.jugador}</p>
          )}

          <div className="flex justify-end mt-6">
            <button onClick={avanzarPaso} className="btn-primary">
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {/* Paso 2: Selección de Lotería y Sorteo */}
      {pasoActual === 'loteria' && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Seleccionar Lotería y Sorteo</h2>
          
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Lotería</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {mockLoterias.filter((l) => l.activa).map((loteria) => (
                <button
                  key={loteria.id}
                  onClick={() => {
                    setLoteriaSeleccionada(loteria.id);
                    setSorteoSeleccionado('');
                    setErrores({});
                  }}
                  className={`p-4 rounded-lg border-2 transition-colors ${
                    loteriaSeleccionada === loteria.id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  style={{
                    borderColor: loteriaSeleccionada === loteria.id ? loteria.color : undefined,
                  }}
                >
                  <div
                    className="w-full h-3 rounded mb-2"
                    style={{ backgroundColor: loteria.color }}
                  />
                  <p className="font-semibold text-gray-900">{loteria.nombre}</p>
                </button>
              ))}
            </div>
          </div>

          {loteriaSeleccionada && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Sorteo</label>
              {sorteosDisponibles.length > 0 ? (
                <div className="space-y-2">
                  {sorteosDisponibles.map((sorteo) => {
                    const [hora, minuto] = sorteo.hora.split(':').map(Number);
                    const ahora = new Date();
                    const horaCierre = new Date(ahora);
                    horaCierre.setHours(hora, minuto - sorteo.cierreAntesMinutos, 0, 0);
                    const minutosRestantes = Math.max(0, Math.floor((horaCierre.getTime() - ahora.getTime()) / 60000));
                    const estaAbierto = ahora < horaCierre;
                    
                    return (
                      <button
                        key={sorteo.id}
                        onClick={() => {
                          if (estaAbierto) {
                            setSorteoSeleccionado(sorteo.id);
                            setErrores({});
                          }
                        }}
                        disabled={!estaAbierto}
                        className={`w-full text-left p-4 rounded-lg border-2 transition-colors ${
                          sorteoSeleccionado === sorteo.id
                            ? 'border-primary-500 bg-primary-50'
                            : estaAbierto
                            ? 'border-gray-200 hover:border-gray-300'
                            : 'border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-gray-900">{sorteo.nombre}</p>
                            <p className="text-sm text-gray-600">
                              Cierra: {sorteo.hora} ({sorteo.cierreAntesMinutos} min antes)
                            </p>
                          </div>
                          <div className="text-right">
                            {estaAbierto ? (
                              <span className="text-xs font-medium text-green-600">
                                {minutosRestantes} min restantes
                              </span>
                            ) : (
                              <span className="text-xs font-medium text-red-600">Cerrado</span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">No hay sorteos disponibles para esta lotería hoy</p>
              )}
            </div>
          )}

          {errores.loteria && (
            <p className="text-red-600 text-sm mt-2">{errores.loteria}</p>
          )}

          <div className="flex justify-between mt-6">
            <button onClick={retrocederPaso} className="btn-secondary">
              ← Atrás
            </button>
            <button onClick={avanzarPaso} className="btn-primary" disabled={!sorteoAbierto}>
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {/* Paso 3: Tipo de Apuesta */}
      {pasoActual === 'tipo' && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Tipo de Apuesta</h2>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {tiposApuestaConfig.map((tipo) => (
              <button
                key={tipo.tipo}
                onClick={() => {
                  setTipoApuesta(tipo.tipo as TipoApuesta);
                  setErrores({});
                }}
                className={`p-4 rounded-lg border-2 transition-colors ${
                  tipoApuesta === tipo.tipo
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <p className="font-semibold text-gray-900 mb-1">{tipo.nombre}</p>
                <p className="text-xs text-gray-600">
                  {tipo.cantidadNumeros} número{tipo.cantidadNumeros > 1 ? 's' : ''}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  ${(tipo.montoMinimo / 100).toFixed(2)} - ${(tipo.montoMaximo / 100).toFixed(2)}
                </p>
              </button>
            ))}
          </div>

          <div className="flex justify-between mt-6">
            <button onClick={retrocederPaso} className="btn-secondary">
              ← Atrás
            </button>
            <button onClick={avanzarPaso} className="btn-primary">
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {/* Paso 4: Ingreso de Números */}
      {pasoActual === 'numeros' && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Ingresar Números - {configTipoApuesta?.nombre}
          </h2>
          
          <div className="mb-4">
            <p className="text-sm text-gray-600 mb-4">
              Ingrese {configTipoApuesta?.cantidadNumeros} número(s) de 2 dígitos (00-99)
            </p>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: configTipoApuesta?.cantidadNumeros || 1 }).map((_, index) => (
                <div key={index}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Número {index + 1}
                  </label>
                  <input
                    type="text"
                    value={numeros[index] || ''}
                    onChange={(e) => {
                      const valor = e.target.value.replace(/\D/g, '').slice(0, 2);
                      const nuevosNumeros = [...numeros];
                      nuevosNumeros[index] = valor;
                      setNumeros(nuevosNumeros);
                      setErrores({});
                    }}
                    placeholder="00"
                    className="w-full px-4 py-3 text-center text-2xl font-bold border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    maxLength={2}
                  />
                </div>
              ))}
            </div>
          </div>

          {errores.numeros && (
            <p className="text-red-600 text-sm mt-2">{errores.numeros}</p>
          )}

          <div className="flex justify-between mt-6">
            <button onClick={retrocederPaso} className="btn-secondary">
              ← Atrás
            </button>
            <button onClick={avanzarPaso} className="btn-primary">
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {/* Paso 5: Monto */}
      {pasoActual === 'monto' && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Monto de la Apuesta</h2>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Monto en USD
            </label>
            <input
              type="number"
              value={monto}
              onChange={(e) => {
                setMonto(e.target.value);
                setErrores({});
              }}
              placeholder="0.00"
              step="0.01"
              min={configTipoApuesta ? (configTipoApuesta.montoMinimo / 100).toFixed(2) : '0'}
              max={configTipoApuesta ? (configTipoApuesta.montoMaximo / 100).toFixed(2) : '10000'}
              className="w-full px-4 py-3 text-2xl font-bold border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              autoFocus
            />
            
            {configTipoApuesta && (
              <p className="text-sm text-gray-500 mt-2">
                Rango permitido: ${(configTipoApuesta.montoMinimo / 100).toFixed(2)} - ${(configTipoApuesta.montoMaximo / 100).toFixed(2)}
              </p>
            )}
            
            {jugador && (
              <p className={`text-sm mt-2 ${
                montoTotal > jugador.saldo ? 'text-red-600 font-medium' : 'text-gray-600'
              }`}>
                Saldo disponible: ${(jugador.saldo / 100).toFixed(2)} USD
              </p>
            )}
          </div>

          {errores.monto && (
            <p className="text-red-600 text-sm mt-2">{errores.monto}</p>
          )}

          <div className="flex justify-between mt-6">
            <button onClick={retrocederPaso} className="btn-secondary">
              ← Atrás
            </button>
            <button onClick={avanzarPaso} className="btn-primary">
              Siguiente →
            </button>
          </div>
        </div>
      )}

      {/* Paso 6: Resumen */}
      {pasoActual === 'resumen' && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Resumen de la Venta</h2>
          
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Información del Jugador</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-gray-600">Nombre:</span>
                  <span className="ml-2 font-medium text-gray-900">{jugador?.nombre}</span>
                </div>
                <div>
                  <span className="text-gray-600">Usuario:</span>
                  <span className="ml-2 font-medium text-gray-900">{jugador?.usuario}</span>
                </div>
                <div>
                  <span className="text-gray-600">Saldo Actual:</span>
                  <span className="ml-2 font-medium text-gray-900">
                    ${(jugador?.saldo || 0) / 100} USD
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Saldo Después:</span>
                  <span className="ml-2 font-medium text-gray-900">
                    ${((jugador?.saldo || 0) - montoTotal) / 100} USD
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Información de la Apuesta</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Lotería:</span>
                  <span className="font-medium text-gray-900">
                    {mockLoterias.find((l) => l.id === loteriaSeleccionada)?.nombre}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Sorteo:</span>
                  <span className="font-medium text-gray-900">
                    {mockSorteos.find((s) => s.id === sorteoSeleccionado)?.nombre}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tipo de Apuesta:</span>
                  <span className="font-medium text-gray-900">{configTipoApuesta?.nombre}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Números:</span>
                  <span className="font-medium text-gray-900">
                    {numeros.slice(0, configTipoApuesta?.cantidadNumeros || 1).filter((n) => n).join(' - ')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Monto:</span>
                  <span className="font-bold text-lg text-primary-600">
                    ${(montoTotal / 100).toFixed(2)} USD
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-between mt-6">
            <button onClick={retrocederPaso} className="btn-secondary" disabled={isLoading}>
              ← Atrás
            </button>
            <button
              onClick={confirmarVenta}
              className="btn-primary"
              disabled={isLoading}
            >
              {isLoading ? 'Procesando...' : '✓ Confirmar Venta'}
            </button>
          </div>
        </div>
      )}

      {/* Paso 7: Confirmado */}
      {pasoActual === 'confirmado' && ticketCreado && (
        <div className="card">
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">¡Ticket Creado Exitosamente!</h2>
            <p className="text-gray-600 mb-6">Número de ticket: <span className="font-bold text-primary-600">{ticketCreado.numero}</span></p>
            
            <div className="bg-gray-50 rounded-lg p-6 mb-6 text-left max-w-md mx-auto">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Jugador:</span>
                  <span className="font-medium">{jugador?.nombre}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Números:</span>
                  <span className="font-medium">
                    {numeros.slice(0, configTipoApuesta?.cantidadNumeros || 1).filter((n) => n).join(' - ')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Monto:</span>
                  <span className="font-bold text-primary-600">${(montoTotal / 100).toFixed(2)} USD</span>
                </div>
              </div>
            </div>

            <div className="flex gap-4 justify-center">
              <button
                onClick={() => {
                  // Resetear formulario
                  setPasoActual('jugador');
                  setJugadorSeleccionado('');
                  setBusquedaJugador('');
                  setLoteriaSeleccionada('');
                  setSorteoSeleccionado('');
                  setTipoApuesta('quiniela');
                  setNumeros(['', '']);
                  setMonto('');
                  setTicketCreado(null);
                  setErrores({});
                }}
                className="btn-secondary"
              >
                Nueva Venta
              </button>
              <button onClick={() => navigate('/admin/tickets')} className="btn-primary">
                Ver Tickets
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
