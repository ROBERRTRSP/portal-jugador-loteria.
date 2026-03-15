import { Lotería, Sorteo } from '../../types';
import { fechaHoraCierreSorteo, horaEfectivaSorteo, sorteoDisponibleAhora } from '../../utils/sorteoHorario';

interface LotteryDrawSelectorProps {
  loterias: Lotería[];
  sorteos: Sorteo[];
  loteriasSeleccionadas: string[];
  sorteosSeleccionados: string[];
  onLoteriaToggle: (loteriaId: string) => void;
  onSorteoToggle: (sorteoId: string) => void;
  error?: string;
}

export default function LotteryDrawSelector({
  loterias,
  sorteos,
  loteriasSeleccionadas,
  sorteosSeleccionados,
  onLoteriaToggle,
  onSorteoToggle,
  error,
}: LotteryDrawSelectorProps) {
  const loteriasActivas = loterias.filter((l) => l.activa);
  const ahora = new Date();

  const calcularHoraCierre = (sorteo: Sorteo): string => {
    return fechaHoraCierreSorteo(sorteo, ahora).toTimeString().slice(0, 5);
  };

  const esSorteoDisponible = (sorteo: Sorteo): boolean => sorteoDisponibleAhora(sorteo, ahora);

  // Obtener todos los sorteos disponibles agrupados por lotería
  const sorteosPorLoteria = loteriasActivas.map((loteria) => {
    const sorteosDeLoteria = sorteos.filter((s) => s.loteriaId === loteria.id);
    const sorteosDisponibles = sorteosDeLoteria.filter(esSorteoDisponible);
    return {
      loteria,
      sorteos: sorteosDisponibles,
    };
  });

  return (
    <div>
      {/* Mostrar cada sorteo como un recuadro independiente */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
        {sorteosPorLoteria.map(({ loteria, sorteos }) =>
          sorteos.map((sorteo) => {
            const estaSorteoSeleccionado = sorteosSeleccionados.includes(sorteo.id);
            const loteriaEstaSeleccionada = loteriasSeleccionadas.includes(loteria.id);
            
            return (
              <button
                key={sorteo.id}
                type="button"
                onClick={() => {
                  // Al seleccionar un sorteo, también seleccionar su lotería automáticamente
                  if (!loteriaEstaSeleccionada) {
                    onLoteriaToggle(loteria.id);
                  }
                  onSorteoToggle(sorteo.id);
                }}
                className={`p-2 rounded-lg border-2 text-left transition-all duration-200 hover:shadow-md ${
                  estaSorteoSeleccionado
                    ? 'border-primary-600 bg-primary-50 shadow-sm'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                {/* Header con lotería */}
                <div className="flex items-center gap-1.5 mb-1.5">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor: loteria.color,
                    }}
                  />
                  <span className="font-semibold text-[10px] text-gray-700 truncate">{loteria.nombre}</span>
                  {estaSorteoSeleccionado && (
                    <div className="ml-auto w-3.5 h-3.5 bg-primary-600 rounded-full flex items-center justify-center flex-shrink-0">
                      <svg className="w-2 h-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Información del sorteo */}
                <div className="space-y-0.5">
                  <div className={`font-bold text-sm ${estaSorteoSeleccionado ? 'text-primary-700' : 'text-gray-900'}`}>
                    {sorteo.nombre}
                    {sorteo.horaDomingo && ahora.getDay() === 0 && (
                      <span className="block text-[8px] font-normal text-amber-700">Hoy: {horaEfectivaSorteo(sorteo, ahora)}</span>
                    )}
                  </div>
                  <div className="text-[9px] text-gray-600">
                    <span className="font-medium">Cierre:</span> {calcularHoraCierre(sorteo)}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Mensaje si no hay sorteos disponibles */}
      {sorteosPorLoteria.every(({ sorteos }) => sorteos.length === 0) && (
        <div className="card text-center py-8">
          <p className="text-gray-500">No hay sorteos disponibles en este momento</p>
        </div>
      )}

      {(loteriasSeleccionadas.length > 0 || sorteosSeleccionados.length > 0) && (
        <p className="text-[10px] md:text-xs text-gray-500 mt-2">
          {loteriasSeleccionadas.length > 0 && (
            <span>
              {loteriasSeleccionadas.length} lotería{loteriasSeleccionadas.length > 1 ? 's' : ''}
            </span>
          )}
          {loteriasSeleccionadas.length > 0 && sorteosSeleccionados.length > 0 && ' • '}
          {sorteosSeleccionados.length > 0 && (
            <span>
              {sorteosSeleccionados.length} sorteo{sorteosSeleccionados.length > 1 ? 's' : ''}
            </span>
          )}
        </p>
      )}

      {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
    </div>
  );
}
