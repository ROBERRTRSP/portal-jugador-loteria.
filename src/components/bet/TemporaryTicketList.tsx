import { Jugada } from '../../types';
import { Lotería, Sorteo } from '../../types';

interface TemporaryTicketListProps {
  jugadas: Jugada[];
  loterias: Lotería[];
  sorteos: Sorteo[];
  onEdit: (jugadaId: string) => void;
  onDelete: (jugadaId: string) => void;
}

const tiposNombres: Record<string, string> = {
  quiniela: 'Quiniela',
  pale: 'Palé',
  tripleta: 'Tripleta',
  superpale: 'Super Palé',
};

export default function TemporaryTicketList({
  jugadas,
  loterias,
  sorteos,
  onEdit,
  onDelete,
}: TemporaryTicketListProps) {
  if (jugadas.length === 0) return null;

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Ticket temporal ({jugadas.length} jugada{jugadas.length > 1 ? 's' : ''})
      </h3>
      {jugadas.map((jugada) => {
        const loteria = loterias.find((l) => l.id === jugada.loteriaId);
        const sorteo = sorteos.find((s) => s.id === jugada.sorteoId);
        const tipoNombre = tiposNombres[jugada.tipoApuesta] || jugada.tipoApuesta;

        return (
          <div
            key={jugada.id}
            className="bg-gray-50 border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: loteria?.color }}
                  />
                  <span className="font-semibold text-gray-900">{loteria?.nombre}</span>
                  <span className="text-sm text-gray-500">•</span>
                  <span className="text-sm text-gray-600">{sorteo?.nombre}</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-gray-700">{tipoNombre}:</span>
                  <div className="flex gap-1.5">
                    {jugada.numeros.map((numero, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 bg-white border border-gray-300 rounded font-mono font-semibold text-gray-900 text-sm"
                      >
                        {numero}
                      </span>
                    ))}
                  </div>
                  <span className="text-sm text-gray-500">•</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {jugada.monto.toLocaleString()} pts
                  </span>
                </div>
              </div>
              <div className="flex gap-2 ml-4">
                <button
                  onClick={() => onEdit(jugada.id)}
                  className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                  aria-label="Editar jugada"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                    />
                  </svg>
                </button>
                <button
                  onClick={() => onDelete(jugada.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  aria-label="Eliminar jugada"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
