import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CajeroLayout from '../../components/cajero/CajeroLayout';
import { useCajeroData } from '../../context/CajeroDataContext';

export default function CajeroCrearJugador() {
  const navigate = useNavigate();
  const { crearJugador } = useCajeroData();
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nombre: '',
    usuario: '',
    telefono: '',
    contraseña: '',
    confirmarContraseña: '',
    saldo: '0',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setExito(null);
    if (!formData.nombre.trim()) {
      setError('El nombre es requerido');
      return;
    }
    if (!formData.usuario.trim()) {
      setError('El usuario es requerido');
      return;
    }
    if (!formData.telefono.trim()) {
      setError('El teléfono es requerido');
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
    const saldoNum = parseFloat(formData.saldo);
    if (isNaN(saldoNum) || saldoNum < 0) {
      setError('El saldo debe ser 0 o mayor');
      return;
    }
    const resultado = crearJugador({
      nombre: formData.nombre.trim(),
      usuario: formData.usuario.trim(),
      telefono: formData.telefono.trim(),
      contraseña: formData.contraseña,
      saldo: saldoNum,
    });
    if (!resultado.exito) {
      setError(resultado.mensaje);
      return;
    }
    setExito(resultado.mensaje);
    setFormData({ nombre: '', usuario: '', telefono: '', contraseña: '', confirmarContraseña: '', saldo: '0' });
    setTimeout(() => {
      if (resultado.jugador) navigate(`/cajero/recargar?jugadorId=${resultado.jugador.id}`);
      else navigate('/cajero/jugadores');
    }, 1500);
  };

  return (
    <CajeroLayout>
      <div className="max-w-lg mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">Crear perfil de jugador</h2>
          <button
            type="button"
            onClick={() => navigate('/cajero/jugadores')}
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            Volver a jugadores
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}
        {exito && (
          <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg text-sm">
            {exito}. Redirigiendo…
          </div>
        )}

        <form onSubmit={handleSubmit} className="card space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre completo *</label>
            <input
              type="text"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              className="input-field w-full"
              placeholder="Ej. Juan Pérez"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Usuario (para iniciar sesión) *</label>
            <input
              type="text"
              value={formData.usuario}
              onChange={(e) => setFormData({ ...formData, usuario: e.target.value })}
              className="input-field w-full"
              placeholder="Ej. juanperez"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono *</label>
            <input
              type="text"
              value={formData.telefono}
              onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
              className="input-field w-full"
              placeholder="Ej. 809-555-1234"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña (mín. 6 caracteres) *</label>
            <input
              type="password"
              value={formData.contraseña}
              onChange={(e) => setFormData({ ...formData, contraseña: e.target.value })}
              className="input-field w-full"
              placeholder="••••••••"
              required
              minLength={6}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirmar contraseña *</label>
            <input
              type="password"
              value={formData.confirmarContraseña}
              onChange={(e) => setFormData({ ...formData, confirmarContraseña: e.target.value })}
              className="input-field w-full"
              placeholder="••••••••"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Saldo inicial (pts)</label>
            <input
              type="number"
              min="0"
              step="100"
              value={formData.saldo}
              onChange={(e) => setFormData({ ...formData, saldo: e.target.value })}
              className="input-field w-full"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-primary flex-1">
              Crear jugador
            </button>
            <button type="button" onClick={() => navigate('/cajero/jugadores')} className="btn-secondary">
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </CajeroLayout>
  );
}
