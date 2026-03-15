import { useState } from 'react';
import { useAdminData } from '../../../context/AdminDataContext';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { Lotería, Sorteo } from '../../../types';

const DIAS = [
  { v: 0, l: 'Dom' },
  { v: 1, l: 'Lun' },
  { v: 2, l: 'Mar' },
  { v: 3, l: 'Mié' },
  { v: 4, l: 'Jue' },
  { v: 5, l: 'Vie' },
  { v: 6, l: 'Sáb' },
];

/** Convierte "HH:mm" (24h) a "h:mm am/pm" para mostrar en la UI */
function formatHoraDisplay(hora: string): string {
  if (!hora) return '';
  const [h, m] = hora.split(':').map(Number);
  const h12 = h % 12 || 12;
  const ampm = h < 12 ? 'am' : 'pm';
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

/** Ordena sorteos por hora (usa hora normal o horaDomingo para comparar) */
function sortSorteosByHora(lista: Sorteo[]): Sorteo[] {
  return [...lista].sort((a, b) => {
    const toMin = (h: string) => {
      const [hh, mm] = h.split(':').map(Number);
      return hh * 60 + mm;
    };
    return toMin(a.hora) - toMin(b.hora);
  });
}

/** Texto corto para días del sorteo (ej. "Lun–Sáb", "Dom", "Todos") */
function diasCorto(s: Sorteo): string {
  if (!s.diasActivo?.length) return '';
  if (s.diasActivo.length === 7) return '';
  if (s.diasActivo.length === 1) return DIAS[s.diasActivo[0]].l;
  const min = Math.min(...s.diasActivo);
  const max = Math.max(...s.diasActivo);
  if (max - min + 1 === s.diasActivo.length) return `${DIAS[min].l}–${DIAS[max].l}`;
  return s.diasActivo.map((d) => DIAS[d].l).join(',');
}

export default function AdminLoteriasMejorado() {
  const { loterias, sorteos, crearLoteria, actualizarLoteria, crearSorteo, actualizarSorteo } = useAdminData();
  const { tienePermiso } = useAdminAuth();
  const [mostrarModalLoteria, setMostrarModalLoteria] = useState(false);
  const [mostrarModalSorteo, setMostrarModalSorteo] = useState(false);
  const [loteriaEditando, setLoteriaEditando] = useState<Lotería | null>(null);
  const [sorteoEditando, setSorteoEditando] = useState<Sorteo | null>(null);
  const [formLoteria, setFormLoteria] = useState({
    nombre: '',
    color: '#3B82F6',
    activa: true,
  });
  const [diasSorteo, setDiasSorteo] = useState<number[]>([]);
  const [formSorteo, setFormSorteo] = useState({
    loteriaId: '',
    nombre: '',
    hora: '',
    horaDomingo: '',
    fecha: new Date().toISOString().split('T')[0],
    activo: true,
    cierreAntesMinutos: 10,
  });

  const resetModalSorteo = () => {
    setSorteoEditando(null);
    setDiasSorteo([]);
    setFormSorteo({
      loteriaId: '',
      nombre: '',
      hora: '',
      horaDomingo: '',
      fecha: new Date().toISOString().split('T')[0],
      activo: true,
      cierreAntesMinutos: 10,
    });
  };

  const abrirNuevoSorteo = () => {
    resetModalSorteo();
    setMostrarModalSorteo(true);
  };

  const abrirEditarSorteo = (s: Sorteo) => {
    setSorteoEditando(s);
    setDiasSorteo(s.diasActivo ?? []);
    setFormSorteo({
      loteriaId: s.loteriaId,
      nombre: s.nombre,
      hora: s.hora,
      horaDomingo: s.horaDomingo ?? '',
      fecha: s.fecha,
      activo: s.activo,
      cierreAntesMinutos: s.cierreAntesMinutos,
    });
    setMostrarModalSorteo(true);
  };

  const handleCrearLoteria = async () => {
    if (!formLoteria.nombre.trim()) {
      alert('Debe ingresar un nombre');
      return;
    }
    try {
      await crearLoteria(formLoteria);
      setMostrarModalLoteria(false);
      setLoteriaEditando(null);
      setFormLoteria({ nombre: '', color: '#3B82F6', activa: true });
      alert('Lotería creada. Puedes agregar sorteos con "Crear sorteo".');
    } catch {
      alert('Error al crear la lotería');
    }
  };

  const handleEditarLoteria = (loteria: Lotería) => {
    setLoteriaEditando(loteria);
    setFormLoteria({
      nombre: loteria.nombre,
      color: loteria.color,
      activa: loteria.activa,
    });
    setMostrarModalLoteria(true);
  };

  const handleGuardarLoteria = async () => {
    if (!loteriaEditando) return;
    try {
      await actualizarLoteria(loteriaEditando.id, formLoteria);
      setMostrarModalLoteria(false);
      setLoteriaEditando(null);
      setFormLoteria({ nombre: '', color: '#3B82F6', activa: true });
      alert('Lotería actualizada');
    } catch {
      alert('Error al actualizar');
    }
  };

  const construirPayloadSorteo = (): Omit<Sorteo, 'id'> => ({
    loteriaId: formSorteo.loteriaId,
    nombre: formSorteo.nombre.trim(),
    hora: formSorteo.hora,
    fecha: formSorteo.fecha,
    activo: formSorteo.activo,
    cierreAntesMinutos: formSorteo.cierreAntesMinutos,
    ...(diasSorteo.length > 0 ? { diasActivo: [...diasSorteo].sort() } : {}),
    ...(formSorteo.horaDomingo.trim() ? { horaDomingo: formSorteo.horaDomingo.trim() } : {}),
  });

  const handleGuardarSorteo = async () => {
    if (!formSorteo.loteriaId || !formSorteo.nombre || !formSorteo.hora) {
      alert('Lotería, nombre y hora son obligatorios');
      return;
    }
    try {
      const payload = construirPayloadSorteo();
      if (sorteoEditando) {
        await actualizarSorteo(sorteoEditando.id, payload);
        alert('Sorteo actualizado');
      } else {
        await crearSorteo(payload);
        alert('Sorteo creado');
      }
      setMostrarModalSorteo(false);
      resetModalSorteo();
    } catch {
      alert('Error al guardar sorteo');
    }
  };

  const toggleDia = (d: number) => {
    setDiasSorteo((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));
  };

  const sorteosPorLoteria = (loteriaId: string) => sorteos.filter((s) => s.loteriaId === loteriaId);
  const totalSorteos = sorteos.length;
  // Por defecto todas colapsadas para que la lista quepa en una sola pantalla
  const [colapsadas, setColapsadas] = useState<Record<string, boolean>>({});
  const toggleColapsar = (id: string) => {
    setColapsadas((prev) => ({ ...prev, [id]: !prev[id] }));
  };
  // Expandido = valor true; colapsado = undefined o false
  const estaExpandida = (id: string) => colapsadas[id] === true;

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-1.5 shrink-0 mb-1.5">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Loterías y sorteos</h1>
          <p className="text-gray-700 text-sm font-bold">
            {loterias.length} lotería{loterias.length !== 1 ? 's' : ''} · {totalSorteos} sorteo{totalSorteos !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-0.5">
          {tienePermiso('loterias.crear') && (
            <button type="button" onClick={() => { setLoteriaEditando(null); setFormLoteria({ nombre: '', color: '#3B82F6', activa: true }); setMostrarModalLoteria(true); }} className="btn-primary text-sm font-bold py-1 px-2.5">
              + Lotería
            </button>
          )}
          {tienePermiso('sorteos.crear') && (
            <button type="button" onClick={abrirNuevoSorteo} className="btn-secondary text-sm font-bold py-1 px-2.5">
              + Sorteo
            </button>
          )}
        </div>
      </div>

      {/* Lista en grid */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
        {loterias.map((loteria) => {
          const lista = sortSorteosByHora(sorteosPorLoteria(loteria.id));
          const expandida = estaExpandida(loteria.id);
          const sorteosResumen = lista.length > 0 ? lista.map((s) => formatHoraDisplay(s.hora)).join(', ') : '';
          return (
            <div key={loteria.id} className="rounded border border-gray-200 bg-white overflow-hidden min-w-0">
              <div
                className="p-3 cursor-pointer hover:bg-gray-50/80 min-w-0"
                onClick={() => toggleColapsar(loteria.id)}
                onKeyDown={(e) => e.key === 'Enter' && toggleColapsar(loteria.id)}
                role="button"
                tabIndex={0}
                aria-expanded={expandida}
              >
                <div className="flex items-center gap-1.5 mb-1.5">
                  <div className="w-1.5 h-6 rounded-full shrink-0" style={{ backgroundColor: loteria.color }} aria-hidden />
                  <span className="font-bold text-gray-900 text-lg truncate flex-1 min-w-0">{loteria.nombre}</span>
                  <span className={`shrink-0 px-1.5 py-0.5 rounded text-sm font-bold ${loteria.activa ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                    {loteria.activa ? 'Activa' : 'Inactiva'}
                  </span>
                </div>
                <p className="text-sm font-bold text-gray-600 truncate mb-1.5">
                  {lista.length} sorteo{lista.length !== 1 ? 's' : ''}{sorteosResumen ? ` · ${sorteosResumen}` : ''}
                </p>
                <div className="flex items-center justify-between gap-0.5" onClick={(e) => e.stopPropagation()}>
                  <div className="flex gap-0.5">
                    {tienePermiso('loterias.editar') && (
                      <button type="button" onClick={() => handleEditarLoteria(loteria)} className="text-primary-600 hover:text-primary-700 text-sm font-bold py-0.5 px-1.5 rounded">
                        Editar
                      </button>
                    )}
                    {tienePermiso('sorteos.crear') && (
                      <button
                        type="button"
                        onClick={() => { resetModalSorteo(); setFormSorteo((f) => ({ ...f, loteriaId: loteria.id })); setMostrarModalSorteo(true); }}
                        className="text-gray-600 hover:text-gray-900 text-sm font-bold py-0.5 px-1.5 rounded"
                      >
                        + Sorteo
                      </button>
                    )}
                  </div>
                  <span className="text-gray-500 text-base font-bold" aria-hidden>{expandida ? '▼' : '▶'}</span>
                </div>
              </div>

              {expandida && (
                <div className="border-t border-gray-100 bg-gray-50/40 px-3 py-1.5">
                  {lista.length === 0 ? (
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-sm font-bold text-gray-600">Sin sorteos</span>
                      {tienePermiso('sorteos.crear') && (
                        <button type="button" onClick={() => { resetModalSorteo(); setFormSorteo((f) => ({ ...f, loteriaId: loteria.id })); setMostrarModalSorteo(true); }} className="text-primary-600 hover:text-primary-700 text-sm font-bold">
                          + Agregar
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-0.5">
                      {lista.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => tienePermiso('sorteos.editar') && abrirEditarSorteo(s)}
                          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-sm font-bold transition-colors border-gray-200 bg-white ${tienePermiso('sorteos.editar') ? 'hover:border-primary-300 hover:bg-primary-50/50 cursor-pointer' : 'cursor-default'}`}
                        >
                          <span className="font-bold text-gray-800">{formatHoraDisplay(s.hora)}</span>
                          {(s.horaDomingo || diasCorto(s)) && (
                            <span className="text-xs font-bold text-gray-600">
                              {s.horaDomingo ? `Dom ${formatHoraDisplay(s.horaDomingo)}` : ''}
                              {s.horaDomingo && diasCorto(s) ? ' · ' : ''}
                              {diasCorto(s) ? `Días: ${diasCorto(s)}` : ''}
                            </span>
                          )}
                          {tienePermiso('sorteos.editar') && <span className="text-primary-600 font-bold">Editar</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
        </div>
      </div>

      {mostrarModalLoteria && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
            <h2 className="text-lg font-bold mb-4">{loteriaEditando ? 'Editar lotería' : 'Nueva lotería'}</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700">Nombre</label>
                <input
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                  value={formLoteria.nombre}
                  onChange={(e) => setFormLoteria({ ...formLoteria, nombre: e.target.value })}
                  placeholder="Ej. Nueva lotería"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Color</label>
                <input type="color" value={formLoteria.color} onChange={(e) => setFormLoteria({ ...formLoteria, color: e.target.value })} className="h-10 w-full max-w-[120px]" />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={formLoteria.activa} onChange={(e) => setFormLoteria({ ...formLoteria, activa: e.target.checked })} />
                Activa
              </label>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button type="button" className="btn-secondary" onClick={() => { setMostrarModalLoteria(false); setLoteriaEditando(null); }}>
                Cancelar
              </button>
              <button type="button" className="btn-primary" onClick={loteriaEditando ? handleGuardarLoteria : handleCrearLoteria}>
                {loteriaEditando ? 'Guardar' : 'Crear'}
              </button>
            </div>
          </div>
        </div>
      )}

      {mostrarModalSorteo && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg p-6 max-w-lg w-full shadow-xl my-8">
            <h2 className="text-lg font-bold mb-4">{sorteoEditando ? 'Editar sorteo' : 'Nuevo sorteo'}</h2>
            <div className="space-y-3 text-sm">
              <div>
                <label className="block font-medium text-gray-700">Lotería</label>
                <select
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                  value={formSorteo.loteriaId}
                  onChange={(e) => setFormSorteo({ ...formSorteo, loteriaId: e.target.value })}
                >
                  <option value="">Seleccionar…</option>
                  {loterias.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-gray-700">Nombre del sorteo (ej. 8:00 pm)</label>
                <input
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                  value={formSorteo.nombre}
                  onChange={(e) => setFormSorteo({ ...formSorteo, nombre: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-gray-700">Hora sorteo</label>
                  <input type="time" className="w-full mt-1 px-3 py-2 border rounded-lg" value={formSorteo.hora} onChange={(e) => setFormSorteo({ ...formSorteo, hora: e.target.value })} />
                </div>
                <div>
                  <label className="block font-medium text-gray-700">Hora domingo (opcional)</label>
                  <input
                    type="time"
                    className="w-full mt-1 px-3 py-2 border rounded-lg"
                    value={formSorteo.horaDomingo}
                    onChange={(e) => setFormSorteo({ ...formSorteo, horaDomingo: e.target.value })}
                  />
                  <p className="text-[10px] text-gray-500 mt-0.5">Solo si el domingo cambia la hora (ej. Leidsa).</p>
                </div>
              </div>
              <div>
                <label className="block font-medium text-gray-700 mb-1">Días (vacío = todos los días)</label>
                <div className="flex flex-wrap gap-1">
                  {DIAS.map(({ v, l }) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => toggleDia(v)}
                      className={`px-2 py-1 rounded text-xs border ${diasSorteo.includes(v) ? 'bg-primary-100 border-primary-500' : 'bg-gray-50'}`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-gray-500 mt-1">Ej. solo lun–sáb para sorteo nocturno Nacional; solo dom para 6 pm.</p>
              </div>
              <div>
                <label className="block font-medium text-gray-700">Cierre venta (min antes)</label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                  value={formSorteo.cierreAntesMinutos}
                  onChange={(e) => setFormSorteo({ ...formSorteo, cierreAntesMinutos: parseInt(e.target.value, 10) || 10 })}
                />
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={formSorteo.activo} onChange={(e) => setFormSorteo({ ...formSorteo, activo: e.target.checked })} />
                Sorteo activo
              </label>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button type="button" className="btn-secondary" onClick={() => { setMostrarModalSorteo(false); resetModalSorteo(); }}>
                Cancelar
              </button>
              <button type="button" className="btn-primary" onClick={handleGuardarSorteo}>
                {sorteoEditando ? 'Guardar' : 'Crear'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
