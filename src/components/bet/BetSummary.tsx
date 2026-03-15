interface BetSummaryProps {
  total: number;
  saldo: number;
  cantidadJugadas: number;
  onConfirm: () => void;
  isLoading?: boolean;
}

export default function BetSummary({
  total,
  saldo,
  cantidadJugadas,
  onConfirm,
  isLoading,
}: BetSummaryProps) {
  const saldoSuficiente = total <= saldo;
  const puedeConfirmar = cantidadJugadas > 0 && saldoSuficiente && !isLoading;

  return (
    <div className="bg-primary-50 border-2 border-primary-200 rounded-xl p-4 md:p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Resumen</h3>

      <div className="space-y-3 mb-6">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Jugadas:</span>
          <span className="font-semibold text-gray-900">{cantidadJugadas}</span>
        </div>
        <div className="flex justify-between text-lg font-semibold pt-3 border-t border-primary-200">
          <span className="text-gray-900">Total:</span>
          <span className="text-primary-600 text-xl">{total.toLocaleString()} pts</span>
        </div>
        <div className="text-xs text-gray-500">
          Equivalente: ${total.toFixed(2)} USD
        </div>
      </div>

      {!saldoSuficiente && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
          <p className="font-semibold mb-1">Saldo insuficiente</p>
          <p>
            Necesitas {total.toLocaleString()} pts pero tu saldo es de {saldo.toLocaleString()} pts
          </p>
        </div>
      )}

      {cantidadJugadas === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded-lg text-sm mb-4">
          No hay jugadas agregadas al ticket
        </div>
      )}

      <button
        onClick={onConfirm}
        disabled={!puedeConfirmar}
        className={`w-full py-4 rounded-lg font-semibold text-lg transition-all ${
          puedeConfirmar
            ? 'bg-primary-600 hover:bg-primary-700 text-white shadow-lg hover:shadow-xl active:scale-95'
            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
        }`}
      >
        {isLoading ? 'Confirmando...' : 'Confirmar Ticket'}
      </button>
    </div>
  );
}
