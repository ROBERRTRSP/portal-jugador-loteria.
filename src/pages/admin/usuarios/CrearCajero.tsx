import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminData } from '../../../context/AdminDataContext';
import { useAdminAuth } from '../../../context/AdminAuthContext';

export default function CrearCajero() {
  const navigate = useNavigate();
  const { crearCajero } = useAdminData();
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
    email: '',
    porcentajeComision: '5',
    estado: 'activo' as 'activo' | 'inactivo',
  });

  if (!tienePermiso('usuarios.crear')) {
    return (
      <div className="card">
        <p className="text-red-600">No tienes permiso para crear cajeros</p>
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

    const porcentajeComision = parseFloat(formData.porcentajeComision);
    if (isNaN(porcentajeComision) || porcentajeComision < 0 || porcentajeComision > 100) {
      setError('El porcentaje de comisión debe ser un número entre 0 y 100');
      return;
    }

    // Verificar si el usuario ya existe
    const credencialesExistentes = localStorage.getItem('credenciales_cajeros');
    if (credencialesExistentes) {
      const credenciales = JSON.parse(credencialesExistentes);
      if (credenciales[formData.usuario.trim()]) {
        setError('Este usuario ya existe. Por favor elige otro.');
        return;
      }
    }

    setLoading(true);
    try {
      const nuevoCajero = await crearCajero({
        nombre: formData.nombre.trim(),
        usuario: formData.usuario.trim(),
        telefono: formData.telefono.trim(),
        email: formData.email.trim() || undefined,
        porcentajeComision,
        estado: formData.estado,
        rol: 'cajero',
        comisionAcumulada: 0,
      });

      // Guardar credenciales (hash simple de la contraseña)
      const credencialesExistentes = localStorage.getItem('credenciales_cajeros');
      const credenciales = credencialesExistentes ? JSON.parse(credencialesExistentes) : {};
      
      // Hash simple (en producción usar bcrypt o similar)
      const hashContraseña = btoa(formData.contraseña); // Base64 encoding (solo para demo)
      credenciales[formData.usuario.trim()] = {
        cajeroId: nuevoCajero.id,
        contraseñaHash: hashContraseña,
      };
      
      localStorage.setItem('credenciales_cajeros', JSON.stringify(credenciales));

      setMensajeExito(`Cajero creado exitosamente. Usuario: ${formData.usuario.trim()}`);
      setTimeout(() => {
        navigate('/admin/usuarios/cajeros');
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear el cajero');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Crear Cajero</h1>
          <p className="text-gray-600 mt-1">Registra un nuevo cajero en el sistema</p>
        </div>
        <button
          onClick={() => navigate('/admin/usuarios/cajeros')}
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
        <div className="space-y-6">
          {/* Información Personal */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Información Personal</h2>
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
                  placeholder="Ej: María González"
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
                  placeholder="Ej: mariagonzalez"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">Este será el nombre de usuario para iniciar sesión</p>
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
                  Email (opcional)
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="input-field"
                  placeholder="Ej: maria@banca.com"
                />
              </div>
            </div>
          </div>

          {/* Información de Acceso */}
          <div className="border-t border-gray-200 pt-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Información de Acceso</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
            </div>
          </div>

          {/* Configuración del Cajero */}
          <div className="border-t border-gray-200 pt-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Configuración del Cajero</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Porcentaje de Comisión *
                </label>
                <input
                  type="number"
                  value={formData.porcentajeComision}
                  onChange={(e) => setFormData({ ...formData, porcentajeComision: e.target.value })}
                  className="input-field"
                  placeholder="5"
                  min="0"
                  max="100"
                  step="0.1"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Porcentaje de comisión que recibirá el cajero por cada recarga (ej: 5 = 5%)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Estado *
                </label>
                <select
                  value={formData.estado}
                  onChange={(e) =>
                    setFormData({ ...formData, estado: e.target.value as 'activo' | 'inactivo' })
                  }
                  className="input-field"
                  required
                >
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Los cajeros activos pueden iniciar sesión y realizar operaciones
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-4 pt-4 border-t border-gray-200">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex-1"
          >
            {loading ? 'Creando...' : 'Crear Cajero'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/usuarios/cajeros')}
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
