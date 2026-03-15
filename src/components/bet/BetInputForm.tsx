import { useRef, useEffect } from 'react';
import { TipoApuesta } from '../../types';

interface BetInputFormProps {
  numeros: string[];
  monto: string;
  onNumerosChange: (numeros: string[]) => void;
  onMontoChange: (value: string) => void;
  errors: {
    numeros?: string;
    monto?: string;
  };
  disabled?: boolean;
}

// Detectar tipo de apuesta basado en cuántos números están completos
const detectarTipoApuesta = (numeros: string[]): TipoApuesta => {
  const numerosCompletos = numeros.filter((n) => n.length === 2).length;
  if (numerosCompletos === 1) return 'quiniela';
  if (numerosCompletos === 2) return 'pale';
  if (numerosCompletos === 3) return 'tripleta';
  return 'quiniela'; // Por defecto
};

const tiposNombres: Record<TipoApuesta, string> = {
  quiniela: 'Quiniela',
  pale: 'Palé',
  tripleta: 'Tripleta',
  superpale: 'Super Palé',
};

export default function BetInputForm({
  numeros,
  monto,
  onNumerosChange,
  onMontoChange,
  errors,
  disabled,
}: BetInputFormProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const montoRef = useRef<HTMLInputElement | null>(null);

  if (disabled) return null;

  const tipoDetectado = detectarTipoApuesta(numeros);
  const tipoNombre = tiposNombres[tipoDetectado];

  const handleNumeroChange = (index: number, value: string) => {
    // Solo números, máximo 2 dígitos
    const numericValue = value.replace(/\D/g, '').slice(0, 2);
    const nuevosNumeros = [...numeros];
    nuevosNumeros[index] = numericValue;
    onNumerosChange(nuevosNumeros);

    // Si se completaron 2 dígitos, pasar al siguiente campo
    if (numericValue.length === 2 && index < numeros.length - 1) {
      // Enfocar el siguiente input después de un pequeño delay para asegurar que el estado se actualizó
      setTimeout(() => {
        inputRefs.current[index + 1]?.focus();
      }, 0);
    } else if (numericValue.length === 2 && index === numeros.length - 1) {
      // Si es el último campo y está completo, enfocar el campo de monto si está visible
      setTimeout(() => {
        if (nuevosNumeros.some((n) => n.length === 2)) {
          montoRef.current?.focus();
        }
      }, 0);
    }
  };

  return (
    <div className="space-y-4">
      {/* Entrada de números - Siempre muestra 3 campos */}
      <div>
        <div className="grid grid-cols-3 gap-3">
          {numeros.map((numero, index) => (
            <input
              key={index}
              ref={(el) => (inputRefs.current[index] = el)}
              type="tel"
              inputMode="numeric"
              value={numero}
              onChange={(e) => handleNumeroChange(index, e.target.value)}
              className="w-full px-4 py-4 border-2 border-gray-300 rounded-xl text-center text-3xl font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              placeholder="00"
              maxLength={2}
              disabled={disabled}
            />
          ))}
        </div>

        {/* Indicador del tipo detectado */}
        {numeros.some((n) => n.length === 2) && (
          <p className="text-xs text-gray-500 mt-2 text-center">
            {tipoNombre}
          </p>
        )}

        {errors.numeros && (
          <p className="text-red-600 text-sm mt-2 text-center">{errors.numeros}</p>
        )}
      </div>

      {/* Entrada de monto - Aparece cuando hay al menos 1 número completo */}
      {numeros.some((n) => n.length === 2) && (
        <div>
          <div className="relative max-w-xs mx-auto">
            <input
              ref={montoRef}
              type="tel"
              inputMode="numeric"
              value={monto}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '');
                onMontoChange(value);
              }}
              className="w-full px-4 py-4 pr-20 border-2 border-gray-300 rounded-xl text-xl font-semibold focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              placeholder="Monto"
              disabled={disabled}
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">
              pts
            </span>
          </div>
          {errors.monto && <p className="text-red-600 text-sm mt-1 text-center">{errors.monto}</p>}
        </div>
      )}
    </div>
  );
}
