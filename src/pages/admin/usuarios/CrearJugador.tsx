import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminData } from '../../../context/AdminDataContext';
import { useAdminAuth } from '../../../context/AdminAuthContext';

export default function CrearJugador() {
  const navigate = useNavigate();
  const { crearJugador, obtenerCajeros } = useAdminData();
  const { tienePermiso } = useAdminAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    nombre: '',
    usuario: '',
    contraseña: '',
    confirmarContraseña: '',
    telefono: '',
    saldo: '0',
    estado: 'activo' as 'activo' | 'bloqueado',
    bancaId: '',
    cajeroId: '',
  });

  // Obtener lista de cajeros activos
  const cajerosDisponibles = useMemo(() => {
    return obtenerCajeros().filter((c) => c.estado === 'activo');
  }, [obtenerCajeros]);

  if (!tienePermiso('usuarios.crear')) {
    return (
      <div className="card">
        <p className="text-red-600">No tienes permiso para crear jugadores</p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMensajeExito(null);

    // Validaciones
    if (!formData.nombre.trim()) {
      setError('El nombre es requerido');
      return;
    }
    if (!formData.usuario.trim()) {
      setError('El usuario es requerido');
      return;
    }
    if (!formData.contraseña.trim()) {
      setError('La contraseña es requerida');
      return;
    }
    if (formData.contraseña.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }
    if (formData.contraseña !== formData.confirmarContraseña) {
      setError('Las contraseñas no coinciden');
      return;
    }
    if (!formData.telefono.trim()) {
      setError('El teléfono es requerido');
      return;
    }
    if (!formData.cajeroId.trim()) {
      setError('Debes seleccionar un cajero para este jugador');
      return;
    }

    const saldoNum = parseFloat(formData.saldo);
    if (isNaN(saldoNum) || saldoNum < 0) {
      setError('El saldo debe ser un número válido mayor o igual a 0');
      return;
    }

    // Verificar si el usuario ya existe
    const credencialesExistentes = localStorage.getItem('credenciales_jugadores');
    if (credencialesExistentes) {
      const credenciales = JSON.parse(credencialesExistentes);
      if (credenciales[formData.usuario.trim()]) {
        setError('Este usuario ya existe. Por favor elige otro.');
        return;
      }
    }

    setLoading(true);
    try {
      const nuevoJugador = await crearJugador({
        nombre: formData.nombre.trim(),
        usuario: formData.usuario.trim(),
        telefono: formData.telefono.trim(),
        saldo: saldoNum,
        estado: formData.estado,
        bancaId: formData.bancaId || undefined,
        cajeroId: formData.cajeroId || undefined,
      });

      // Guardar credenciales (hash simple de la contraseña)
      const credencialesExistentes = localStorage.getItem('credenciales_jugadores');
      const credenciales = credencialesExistentes ? JSON.parse(credencialesExistentes) : {};
      
      // Hash simple (en producción usar bcrypt o similar)
      const hashContraseña = btoa(formData.contraseña); // Base64 encoding (solo para demo)
      credenciales[formData.usuario.trim()] = {
        jugadorId: nuevoJugador.id,
        contraseñaHash: hashContraseña,
      };
      
      localStorage.setItem('credenciales_jugadores', JSON.stringify(credenciales));

      setMensajeExito(`Jugador creado exitosamente. Usuario: ${formData.usuario.trim()}`);
      setTimeout(() => {
        navigate('/admin/usuarios/jugadores');
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear el jugador');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Crear Jugador</h1>
          <p className="text-gray-600 mt-1">Registra un nuevo jugador en el sistema</p>
        </div>
        <button
          onClick={() => navigate('/admin/usuarios/jugadores')}
          className="btn-secondary"
        >
          Cancelar
        </button>
      </div>

      {error && (
        <div className="card bg-red-50 border border-red-200">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {mensajeExito && (
        <div className="card bg-green-50 border border-green-200">
          <p className="text-green-800">{mensajeExito}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nombre Completo *
            </label>
            <input
              type="text"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              className="input-field"
              placeholder="Ej: Juan Pérez"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Usuario *
            </label>
            <input
              type="text"
              value={formData.usuario}
              onChange={(e) => setFormData({ ...formData, usuario: e.target.value })}
              className="input-field"
              placeholder="Ej: juanperez"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Este será el nombre de usuario para iniciar sesión</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Contraseña *
            </label>
            <input
              type="password"
              value={formData.contraseña}
              onChange={(e) => setFormData({ ...formData, contraseña: e.target.value })}
              className="input-field"
              placeholder="Mínimo 6 caracteres"
              required
              minLength={6}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Confirmar Contraseña *
            </label>
            <input
              type="password"
              value={formData.confirmarContraseña}
              onChange={(e) => setFormData({ ...formData, confirmarContraseña: e.target.value })}
              className="input-field"
              placeholder="Repite la contraseña"
              required
              minLength={6}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Teléfono *
            </label>
            <input
              type="tel"
              value={formData.telefono}
              onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
              className="input-field"
              placeholder="Ej: 8091234567"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Saldo Inicial (puntos)
            </label>
            <input
              type="number"
              value={formData.saldo}
              onChange={(e) => setFormData({ ...formData, saldo: e.target.value })}
              className="input-field"
              placeholder="0"
              min="0"
              step="1"
            />
            <p className="text-xs text-gray-500 mt-1">
              ${(parseFloat(formData.saldo) || 0).toFixed(2)} USD
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Estado *
            </label>
            <select
              value={formData.estado}
              onChange={(e) =>
                setFormData({ ...formData, estado: e.target.value as 'activo' | 'bloqueado' })
              }
              className="input-field"
              required
            >
              <option value="activo">Activo</option>
              <option value="bloqueado">Bloqueado</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cajero Asignado *
            </label>
            {cajerosDisponibles.length > 0 ? (
              <>
                <select
                  value={formData.cajeroId}
                  onChange={(e) => setFormData({ ...formData, cajeroId: e.target.value })}
                  className="input-field"
                  required
                >
                  <option value="">Selecciona un cajero</option>
                  {cajerosDisponibles.map((cajero) => (
                    <option key={cajero.id} value={cajero.id}>
                      {cajero.nombre} ({cajero.usuario})
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Selecciona el cajero al que pertenece este jugador
                </p>
              </>
            ) : (
              <div className="input-field bg-yellow-50 border-yellow-200">
                <p className="text-yellow-800 text-sm">
                  No hay cajeros activos disponibles. Por favor crea un cajero primero.
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Banca ID (opcional)
            </label>
            <input
              type="text"
              value={formData.bancaId}
              onChange={(e) => setFormData({ ...formData, bancaId: e.target.value })}
              className="input-field"
              placeholder="ID de la banca"
            />
          </div>
        </div>

        <div className="flex gap-4 pt-4 border-t border-gray-200">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex-1"
          >
            {loading ? 'Creando...' : 'Crear Jugador'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/usuarios/jugadores')}
            className="btn-secondary"
            disabled={loading}
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
