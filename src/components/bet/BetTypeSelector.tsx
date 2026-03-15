import { TipoApuesta } from '../../types';

interface BetTypeSelectorProps {
  tipoSeleccionado: TipoApuesta;
  onSelect: (tipo: TipoApuesta) => void;
  error?: string;
  disabled?: boolean;
}

const tiposApuesta = [
  { tipo: 'quiniela' as TipoApuesta, nombre: 'Quiniela', descripcion: '1 número' },
  { tipo: 'pale' as TipoApuesta, nombre: 'Palé', descripcion: '2 números' },
  { tipo: 'tripleta' as TipoApuesta, nombre: 'Tripleta', descripcion: '3 números' },
  { tipo: 'superpale' as TipoApuesta, nombre: 'Super Palé', descripcion: '2 números' },
];

export default function BetTypeSelector({
  tipoSeleccionado,
  onSelect,
  error,
  disabled,
}: BetTypeSelectorProps) {
  if (disabled) return null;

  return (
    <div>
      <div className="grid grid-cols-4 gap-2">
        {tiposApuesta.map((tipo) => (
          <button
            key={tipo.tipo}
            type="button"
            onClick={() => onSelect(tipo.tipo)}
            disabled={disabled}
            className={`px-2 py-2.5 rounded-lg border-2 transition-all text-sm font-medium ${
              tipoSeleccionado === tipo.tipo
                ? 'border-primary-600 bg-primary-600 text-white shadow-sm'
                : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {tipo.nombre}
          </button>
        ))}
      </div>
      {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
    </div>
  );
}
