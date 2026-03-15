import { Sorteo } from '../../types';

interface DrawSelectorProps {
  sorteos: Sorteo[];
  sorteoSeleccionado: string;
  onSelect: (sorteoId: string) => void;
  error?: string;
  disabled?: boolean;
}

export default function DrawSelector({
  sorteos,
  sorteoSeleccionado,
  onSelect,
  error,
  disabled,
}: DrawSelectorProps) {
  if (disabled) return null;

  const ahora = new Date();
  const sorteosDisponibles = sorteos.filter((sorteo) => {
    const [hora, minutos] = sorteo.hora.split(':').map(Number);
    const fechaCierre = new Date();
    fechaCierre.setHours(hora, minutos - sorteo.cierreAntesMinutos, 0, 0);
    return fechaCierre > ahora && sorteo.activo;
  });

  return (
    <div>
      <select
        value={sorteoSeleccionado}
        onChange={(e) => onSelect(e.target.value)}
        disabled={disabled}
        className={`input-field py-3 ${error ? 'border-red-500' : ''} ${disabled ? 'bg-gray-100' : ''}`}
      >
        <option value="">Sorteo</option>
        {sorteosDisponibles.map((sorteo) => (
          <option key={sorteo.id} value={sorteo.id}>
            {sorteo.nombre} ({sorteo.hora})
          </option>
        ))}
      </select>
      {error && <p className="text-red-600 text-sm mt-1">{error}</p>}
      {sorteosDisponibles.length === 0 && sorteos.length > 0 && (
        <p className="text-orange-600 text-sm mt-1">
          No hay sorteos disponibles en este momento
        </p>
      )}
    </div>
  );
}
