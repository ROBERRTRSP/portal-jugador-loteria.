import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';

export default function Perfil() {
  const { jugador, logout } = useAuth();
  const [mostrarCambiarContraseña, setMostrarCambiarContraseña] = useState(false);
  const [contraseñaActual, setContraseñaActual] = useState('');
  const [nuevaContraseña, setNuevaContraseña] = useState('');
  const [confirmarContraseña, setConfirmarContraseña] = useState('');

  const handleCambiarContraseña = (e: React.FormEvent) => {
    e.preventDefault();
    if (nuevaContraseña !== confirmarContraseña) {
      alert('Las contraseñas no coinciden');
      return;
    }
    if (nuevaContraseña.length < 6) {
      alert('La contraseña debe tener al menos 6 caracteres');
      return;
    }
    // TODO: Conectar con backend
    alert('Contraseña actualizada correctamente');
    setMostrarCambiarContraseña(false);
    setContraseñaActual('');
    setNuevaContraseña('');
    setConfirmarContraseña('');
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Mi Perfil</h2>

        {/* Información básica */}
        <div className="card mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Información Personal</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
              <input
                type="text"
                value={jugador?.nombre || ''}
                className="input-field bg-gray-50"
                disabled
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Usuario</label>
              <input
                type="text"
                value={jugador?.usuario || ''}
                className="input-field bg-gray-50"
                disabled
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
              <input
                type="text"
                value={jugador?.telefono || ''}
                className="input-field bg-gray-50"
                disabled
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
              <span
                className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                  jugador?.estado === 'activo'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {jugador?.estado === 'activo' ? 'Activo' : 'Bloqueado'}
              </span>
            </div>
          </div>
        </div>

        {/* Cambiar contraseña */}
        <div className="card mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Seguridad</h3>
            {!mostrarCambiarContraseña && (
              <button
                onClick={() => setMostrarCambiarContraseña(true)}
                className="text-primary-600 hover:text-primary-700 font-medium text-sm"
              >
                Cambiar contraseña
              </button>
            )}
          </div>

          {mostrarCambiarContraseña && (
            <form onSubmit={handleCambiarContraseña} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contraseña actual
                </label>
                <input
                  type="password"
                  value={contraseñaActual}
                  onChange={(e) => setContraseñaActual(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nueva contraseña
                </label>
                <input
                  type="password"
                  value={nuevaContraseña}
                  onChange={(e) => setNuevaContraseña(e.target.value)}
                  className="input-field"
                  required
                  minLength={6}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confirmar nueva contraseña
                </label>
                <input
                  type="password"
                  value={confirmarContraseña}
                  onChange={(e) => setConfirmarContraseña(e.target.value)}
                  className="input-field"
                  required
                  minLength={6}
                />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="btn-primary">
                  Guardar cambios
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMostrarCambiarContraseña(false);
                    setContraseñaActual('');
                    setNuevaContraseña('');
                    setConfirmarContraseña('');
                  }}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Estadísticas */}
        <div className="card mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Estadísticas</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-900">{jugador?.saldo.toLocaleString()}</p>
              <p className="text-sm text-gray-600 mt-1">Puntos disponibles</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-900">
                ${(jugador?.saldo || 0).toFixed(2)}
              </p>
              <p className="text-sm text-gray-600 mt-1">Equivalente en USD</p>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-900">-</p>
              <p className="text-sm text-gray-600 mt-1">Tickets ganadores</p>
            </div>
          </div>
        </div>

        {/* Cerrar sesión */}
        <div className="card">
          <button
            onClick={logout}
            className="w-full btn-secondary text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            Cerrar Sesión
          </button>
        </div>
      </div>
    </Layout>
  );
}
