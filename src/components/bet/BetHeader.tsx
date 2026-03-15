import { Lotería, Sorteo } from '../../types';

interface BetHeaderProps {
  saldo: number;
  loteriaSeleccionada: Lotería | null;
  sorteoSeleccionado: Sorteo | null;
}

export default function BetHeader({ saldo, loteriaSeleccionada, sorteoSeleccionado }: BetHeaderProps) {
  const calcularHoraCierre = (sorteo: Sorteo | null): string => {
    if (!sorteo) return '-';
    const [hora, minutos] = sorteo.hora.split(':').map(Number);
    const fechaCierre = new Date();
    fechaCierre.setHours(hora, minutos - sorteo.cierreAntesMinutos, 0, 0);
    return fechaCierre.toTimeString().slice(0, 5);
  };

  return (
    <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl p-4 mb-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="text-primary-100 text-xs mb-0.5">Saldo</p>
          <p className="text-2xl font-bold">{saldo.toLocaleString()} pts</p>
        </div>
        {loteriaSeleccionada && sorteoSeleccionado && (
          <div className="text-right">
            <p className="text-primary-100 text-xs mb-0.5">Cierre</p>
            <p className="text-sm font-semibold">{calcularHoraCierre(sorteoSeleccionado)}</p>
          </div>
        )}
      </div>
    </div>
  );
}
