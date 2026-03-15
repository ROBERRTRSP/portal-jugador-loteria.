import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import Layout from '../components/Layout';

export default function Recargar() {
  const { jugador } = useAuth();
  const { recargarSaldo } = useData();
  const navigate = useNavigate();
  const [monto, setMonto] = useState('');
  const [metodoPago, setMetodoPago] = useState('transferencia');
  const [mostrandoConfirmacion, setMostrandoConfirmacion] = useState(false);

  const montosRapidos = [500, 1000, 2000, 5000, 10000];

  const handleRecargaRapida = (montoRapido: number) => {
    setMonto(montoRapido.toString());
  };

  const handleConfirmarRecarga = () => {
    const montoNum = parseFloat(monto);
    if (isNaN(montoNum) || montoNum < 1) {
      alert('El monto mínimo es de 1 punto ($1 USD)');
      return;
    }
    if (montoNum > 1000) {
      alert('El monto máximo es de 1,000 puntos ($1,000 USD)');
      return;
    }
    setMostrandoConfirmacion(true);
  };

  const procesarRecarga = () => {
    const montoNum = parseFloat(monto);
    recargarSaldo(montoNum);
    alert(`Recarga de ${montoNum.toLocaleString()} puntos procesada exitosamente`);
    navigate('/dashboard');
  };

  if (mostrandoConfirmacion) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto">
          <div className="card">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Confirmar Recarga</h2>

            <div className="bg-gray-50 rounded-lg p-6 mb-6">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Monto a recargar:</span>
                  <span className="font-bold text-gray-900">
                    {parseFloat(monto).toLocaleString()} pts
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Equivalente:</span>
                  <span className="font-bold text-gray-900">
                    ${parseFloat(monto).toFixed(2)} USD
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Método de pago:</span>
                  <span className="font-bold text-gray-900 capitalize">{metodoPago}</span>
                </div>
                <div className="flex justify-between pt-3 border-t border-gray-300">
                  <span className="text-lg font-semibold text-gray-900">Nuevo saldo:</span>
                  <span className="text-lg font-bold text-primary-600">
                    {((jugador?.saldo || 0) + parseFloat(monto)).toLocaleString()} pts
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-blue-800">
                <strong>Nota:</strong> Esta es una simulación. En producción, aquí se mostrarían
                las instrucciones de pago según el método seleccionado.
              </p>
            </div>

            <div className="flex gap-4">
              <button onClick={procesarRecarga} className="btn-primary flex-1">
                Confirmar Recarga
              </button>
              <button
                onClick={() => setMostrandoConfirmacion(false)}
                className="btn-secondary flex-1"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Recargar Saldo</h2>

        {/* Información importante */}
        <div className="card bg-blue-50 border-2 border-blue-200 mb-6">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-blue-900 mb-1">Recargas desde el Panel de Cajero</h3>
              <p className="text-sm text-blue-800">
                Las recargas de saldo se procesan únicamente desde el panel del cajero. 
                Por favor, acude a tu banca física para realizar una recarga.
              </p>
            </div>
          </div>
        </div>

        {/* Saldo actual */}
        <div className="card bg-gradient-to-r from-primary-600 to-primary-700 text-white mb-6">
          <p className="text-primary-100 text-sm mb-1">Saldo actual</p>
          <p className="text-3xl font-bold">{jugador?.saldo.toLocaleString() || 0} pts</p>
          <p className="text-primary-200 text-sm mt-1">
            ${(jugador?.saldo || 0).toFixed(2)} USD
          </p>
        </div>

        {/* Formulario de recarga */}
        <div className="card mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Monto a recargar</h3>

          {/* Montos rápidos */}
          <div className="mb-6">
            <p className="text-sm text-gray-600 mb-3">Montos rápidos (puntos)</p>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {montosRapidos.map((montoRapido) => (
                <button
                  key={montoRapido}
                  onClick={() => handleRecargaRapida(montoRapido)}
                  className={`px-4 py-3 rounded-lg border-2 transition-colors ${
                    monto === montoRapido.toString()
                      ? 'border-primary-600 bg-primary-50 text-primary-700 font-semibold'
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
              O ingresa un monto personalizado
            </label>
            <div className="relative">
              <input
                type="number"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                className="input-field pr-16"
                placeholder="Ej: 50"
                min="1"
                max="1000"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">pts</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Mínimo: 1 pt ($1 USD) | Máximo: 1,000 pts ($1,000 USD)
            </p>
            {monto && (
              <p className="text-sm text-gray-700 mt-2">
                Equivalente: <strong>${(parseFloat(monto) || 0).toFixed(2)} USD</strong>
              </p>
            )}
          </div>

          {/* Método de pago */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Método de pago</label>
            <select
              value={metodoPago}
              onChange={(e) => setMetodoPago(e.target.value)}
              className="input-field"
            >
              <option value="transferencia">Transferencia bancaria</option>
              <option value="efectivo">Efectivo</option>
              <option value="tarjeta">Tarjeta de crédito/débito</option>
              <option value="paypal">PayPal</option>
            </select>
          </div>

          {/* Botón continuar */}
          <button
            onClick={handleConfirmarRecarga}
            disabled={!monto || parseFloat(monto) < 1}
            className="btn-primary w-full text-lg py-4 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Continuar con la Recarga
          </button>
        </div>

        {/* Información adicional */}
        <div className="card bg-blue-50 border border-blue-200">
          <h4 className="font-semibold text-blue-900 mb-2">Información importante</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• 1 dólar = 1 punto</li>
            <li>• Las recargas se procesan inmediatamente</li>
            <li>• El saldo mínimo para apostar es de 1 punto</li>
            <li>• Contacta a tu agente para más información</li>
          </ul>
        </div>
      </div>
    </Layout>
  );
}
