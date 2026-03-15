import { Lotería } from '../../types';

interface LotterySelectorProps {
  loterias: Lotería[];
  loteriasSeleccionadas: string[];
  onToggle: (loteriaId: string) => void;
  error?: string;
}

export default function LotterySelector({
  loterias,
  loteriasSeleccionadas,
  onToggle,
  error,
}: LotterySelectorProps) {
  const loteriasActivas = loterias.filter((l) => l.activa);

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2 md:gap-3">
        {loteriasActivas.map((loteria) => {
          const estaSeleccionada = loteriasSeleccionadas.includes(loteria.id);
          return (
            <button
              key={loteria.id}
              type="button"
              onClick={() => onToggle(loteria.id)}
              className={`px-3 py-3 md:py-4 rounded-xl border-2 transition-all font-semibold relative ${
                estaSeleccionada
                  ? 'border-primary-600 bg-primary-600 text-white shadow-md scale-105'
                  : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white hover:bg-gray-50 hover:shadow-sm'
              }`}
            >
              {estaSeleccionada && (
                <div className="absolute top-1 right-1 w-5 h-5 bg-white rounded-full flex items-center justify-center">
                  <svg className="w-3 h-3 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}
              <div
                className="w-4 h-4 rounded-full mx-auto mb-2"
                style={{ backgroundColor: estaSeleccionada ? 'white' : loteria.color }}
              />
              <div className="text-xs md:text-sm leading-tight">{loteria.nombre}</div>
            </button>
          );
        })}
      </div>
      {loteriasSeleccionadas.length > 0 && (
        <p className="text-xs text-gray-500 mt-2">
          {loteriasSeleccionadas.length} lotería{loteriasSeleccionadas.length > 1 ? 's' : ''} seleccionada{loteriasSeleccionadas.length > 1 ? 's' : ''}
        </p>
      )}
      {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
    </div>
  );
}
