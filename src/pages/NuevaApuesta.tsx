import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import Layout from '../components/Layout';
import { TipoApuesta, Jugada, Lotería, Sorteo } from '../types';
import { leerLoteriasSorteos } from '../data/mockData';
import { useBetValidation } from '../hooks/useBetValidation';
import { horaEfectivaSorteo } from '../utils/sorteoHorario';

import BetHeader from '../components/bet/BetHeader';
import LotteryDrawSelector from '../components/bet/LotteryDrawSelector';
import BetInputForm from '../components/bet/BetInputForm';
import TemporaryTicketList from '../components/bet/TemporaryTicketList';
import BetSummary from '../components/bet/BetSummary';

export default function NuevaApuesta() {
  const { jugador } = useAuth();
  const { crearTicket, actualizarSaldo } = useData();
  const navigate = useNavigate();
  const { validarJugada, validarConfirmacion } = useBetValidation();

  const [loterias, setLoterias] = useState<Lotería[]>(() =>
    typeof window !== 'undefined' ? leerLoteriasSorteos().loterias : []
  );
  const [sorteos, setSorteos] = useState<Sorteo[]>(() =>
    typeof window !== 'undefined' ? leerLoteriasSorteos().sorteos : []
  );

  const recargarCatalogo = useCallback(() => {
    const { loterias: L, sorteos: S } = leerLoteriasSorteos();
    setLoterias(L);
    setSorteos(S);
  }, []);

  useEffect(() => {
    recargarCatalogo();
    const onUpd = () => recargarCatalogo();
    window.addEventListener('loteria-catalogo-actualizado', onUpd);
    return () => window.removeEventListener('loteria-catalogo-actualizado', onUpd);
  }, [recargarCatalogo]);

  const [loteriasSeleccionadas, setLoteriasSeleccionadas] = useState<string[]>([]);
  const [sorteosSeleccionados, setSorteosSeleccionados] = useState<string[]>([]);
  const [, setLoteriaId] = useState('');
  const [, setSorteoId] = useState('');
  const [numeros, setNumeros] = useState<string[]>(['', '', '']);
  const [monto, setMonto] = useState('');
  const [jugadas, setJugadas] = useState<Jugada[]>([]);
  const [jugadaEditando, setJugadaEditando] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<string, string | undefined>>({});
  const [isLoading, setIsLoading] = useState(false);

  const detectarTipoApuesta = (): TipoApuesta => {
    const numerosCompletos = numeros.filter((n) => n.length === 2).length;
    if (numerosCompletos === 1) return 'quiniela';
    if (numerosCompletos === 2) return 'pale';
    if (numerosCompletos === 3) return 'tripleta';
    return 'quiniela';
  };

  const tipoApuesta = detectarTipoApuesta();

  const loteriasSeleccionadasObjetos = useMemo(
    () => loterias.filter((l) => loteriasSeleccionadas.includes(l.id)),
    [loterias, loteriasSeleccionadas]
  );

  const sorteoSeleccionado = useMemo(() => sorteos.find((s) => s.id === sorteoId) || null, [sorteos, sorteoId]);

  const handleLoteriaToggle = (id: string) => {
    setLoteriasSeleccionadas((prev) => {
      const nuevaSeleccion = prev.includes(id) ? prev.filter((lid) => lid !== id) : [...prev, id];
      if (nuevaSeleccion.length > 0) setLoteriaId(nuevaSeleccion[0]);
      else setLoteriaId('');
      if (!nuevaSeleccion.includes(id)) {
        const ids = sorteos.filter((s) => s.loteriaId === id).map((s) => s.id);
        setSorteosSeleccionados((p) => p.filter((sid) => !ids.includes(sid)));
      }
      return nuevaSeleccion;
    });
    setErrores((prev) => ({ ...prev, loteria: undefined }));
  };

  const handleSorteoToggle = (id: string) => {
    setSorteosSeleccionados((prev) => {
      const nuevaSeleccion = prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id];
      if (nuevaSeleccion.length > 0) setSorteoId(nuevaSeleccion[0]);
      else setSorteoId('');
      return nuevaSeleccion;
    });
    setErrores((prev) => ({ ...prev, sorteo: undefined, sorteoCerrado: undefined }));
  };

  const handleNumerosChange = (nuevosNumeros: string[]) => {
    setNumeros(nuevosNumeros);
    setErrores((prev) => ({ ...prev, numeros: undefined }));
  };

  const handleMontoChange = (value: string) => {
    setMonto(value);
    setErrores((prev) => ({ ...prev, monto: undefined }));
  };

  const handleAgregarJugada = () => {
    if (loteriasSeleccionadas.length === 0) {
      setErrores({ loteria: 'Debes seleccionar al menos una lotería' });
      return;
    }
    if (sorteosSeleccionados.length === 0) {
      setErrores({ sorteo: 'Debes seleccionar al menos un sorteo' });
      return;
    }
    const primerSorteo = sorteos.find((s) => s.id === sorteosSeleccionados[0]);
    const horaEff = primerSorteo ? horaEfectivaSorteo(primerSorteo) : undefined;
    const validacion = validarJugada({
      loteriaId: loteriasSeleccionadas[0],
      sorteoId: sorteosSeleccionados[0],
      tipoApuesta,
      numeros,
      monto,
      sorteoHora: horaEff,
      sorteoCierreAntesMinutos: primerSorteo?.cierreAntesMinutos,
    });
    if (!validacion.valida) {
      setErrores({ ...validacion.errores } as Record<string, string | undefined>);
      return;
    }
    const numerosCompletos = numeros.filter((n) => n && n.length === 2);
    const nuevasJugadas: Jugada[] = [];
    loteriasSeleccionadas.forEach((lotId) => {
      sorteosSeleccionados.forEach((sortId) => {
        const sorteo = sorteos.find((s) => s.id === sortId);
        if (sorteo && sorteo.loteriaId === lotId) {
          nuevasJugadas.push({
            id: `${Date.now()}-${lotId}-${sortId}`,
            loteriaId: lotId,
            sorteoId: sortId,
            tipoApuesta,
            numeros: numerosCompletos,
            monto: parseFloat(monto),
          });
        }
      });
    });
    if (jugadaEditando) {
      setJugadas((j) => j.map((x) => (x.id === jugadaEditando ? nuevasJugadas[0] || x : x)));
      setJugadaEditando(null);
    } else {
      setJugadas([...jugadas, ...nuevasJugadas]);
    }
    setNumeros(['', '', '']);
    setMonto('');
    setErrores({});
  };

  const handleEditarJugada = (jugadaId: string) => {
    const jugada = jugadas.find((j) => j.id === jugadaId);
    if (!jugada) return;
    setJugadaEditando(jugadaId);
    setLoteriasSeleccionadas([jugada.loteriaId]);
    setSorteosSeleccionados([jugada.sorteoId]);
    setLoteriaId(jugada.loteriaId);
    setSorteoId(jugada.sorteoId);
    const numerosEditados = [...jugada.numeros];
    while (numerosEditados.length < 3) numerosEditados.push('');
    setNumeros(numerosEditados.slice(0, 3));
    setMonto(jugada.monto.toString());
    setErrores({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEliminarJugada = (jugadaId: string) => {
    setJugadas(jugadas.filter((j) => j.id !== jugadaId));
    if (jugadaEditando === jugadaId) {
      setJugadaEditando(null);
      setNumeros(['']);
      setMonto('');
    }
  };

  const handleConfirmarTicket = async () => {
    if (!jugador) return;
    const validacion = validarConfirmacion(jugadas, jugador.saldo);
    if (!validacion.valida) {
      alert(validacion.error);
      return;
    }
    setIsLoading(true);
    try {
      const montoTotal = jugadas.reduce((sum, j) => sum + j.monto, 0);
      const ticket = crearTicket(jugadas, montoTotal);
      actualizarSaldo(-montoTotal);
      navigate(`/tickets/${ticket.id}`);
    } catch {
      alert('Error al crear el ticket. Intenta nuevamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const montoTotal = jugadas.reduce((sum, j) => sum + j.monto, 0);

  return (
    <Layout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-4">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900">Nueva Apuesta</h2>
        </div>
        <BetHeader
          saldo={jugador?.saldo || 0}
          loteriaSeleccionada={loteriasSeleccionadasObjetos[0] || null}
          sorteoSeleccionado={sorteoSeleccionado}
        />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="card">
              <div className="space-y-4">
                <LotteryDrawSelector
                  loterias={loterias}
                  sorteos={sorteos}
                  loteriasSeleccionadas={loteriasSeleccionadas}
                  sorteosSeleccionados={sorteosSeleccionados}
                  onLoteriaToggle={handleLoteriaToggle}
                  onSorteoToggle={handleSorteoToggle}
                  error={errores.loteria || errores.sorteo || errores.sorteoCerrado}
                />
                {sorteosSeleccionados.length > 0 && (
                  <BetInputForm
                    numeros={numeros}
                    monto={monto}
                    onNumerosChange={handleNumerosChange}
                    onMontoChange={handleMontoChange}
                    errors={{ numeros: errores.numeros, monto: errores.monto }}
                    disabled={sorteosSeleccionados.length === 0}
                  />
                )}
                {sorteosSeleccionados.length > 0 && numeros.some((n) => n.length === 2) && monto && (
                  <button
                    type="button"
                    onClick={handleAgregarJugada}
                    className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 active:scale-95"
                  >
                    {jugadaEditando ? 'Actualizar' : 'Agregar'}
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="lg:col-span-1">
            {jugadas.length > 0 && (
              <div className="card mb-6">
                <TemporaryTicketList
                  jugadas={jugadas}
                  loterias={loterias}
                  sorteos={sorteos}
                  onEdit={handleEditarJugada}
                  onDelete={handleEliminarJugada}
                />
              </div>
            )}
            {jugadas.length > 0 && (
              <BetSummary
                total={montoTotal}
                saldo={jugador?.saldo || 0}
                cantidadJugadas={jugadas.length}
                onConfirm={handleConfirmarTicket}
                isLoading={isLoading}
              />
            )}
          </div>
        </div>
        {jugadas.length > 0 && (
          <div className="lg:hidden mt-6">
            <div className="card mb-6">
              <TemporaryTicketList
                jugadas={jugadas}
                loterias={loterias}
                sorteos={sorteos}
                onEdit={handleEditarJugada}
                onDelete={handleEliminarJugada}
              />
            </div>
            <BetSummary
              total={montoTotal}
              saldo={jugador?.saldo || 0}
              cantidadJugadas={jugadas.length}
              onConfirm={handleConfirmarTicket}
              isLoading={isLoading}
            />
          </div>
        )}
      </div>
    </Layout>
  );
}
