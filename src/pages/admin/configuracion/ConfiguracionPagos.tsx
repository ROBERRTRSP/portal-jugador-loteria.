import { useState, useMemo, useRef, useEffect } from 'react';
import { useAdminData } from '../../../context/AdminDataContext';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import {
  getConfigPagos,
  getConfigPagoById,
  getHistorialConfigPago,
  guardarConfigPago,
  aplicarGlobal,
  aplicarPorLotería,
  aplicarPorCajero,
  toggleActivoConfigPago,
  TIPO_JUGADA_LABEL,
} from '../../../utils/configPagosStorage';
import type { ConfigPago, TipoJugadaPago } from '../../../types';

const TIPOS_ORDEN: TipoJugadaPago[] = ['quiniela', 'pale', 'tripleta', 'superpale'];

/** Etiqueta corta de variante (sin repetir el tipo) */
function varianteCorta(variante: string): string {
  const map: Record<string, string> = {
    '1er_premio': '1er premio',
    '2do_premio': '2do premio',
    '3er_premio': '3er premio',
    '1ro_2do': '1ro-2do',
    '1ro_3ro': '1ro-3ro',
    '2do_3ro': '2do-3ro',
    exacta: 'Exacta',
    '2_de_3': '2 de 3',
    superpale: 'Super Palé',
  };
  return map[variante] ?? variante;
}

export default function ConfiguracionPagos() {
  const { loterias, cajeros, agregarAuditLog } = useAdminData();
  const { admin, tienePermiso } = useAdminAuth();
  const [filtroGlobal, setFiltroGlobal] = useState<'todos' | 'global' | 'loteria' | 'cajero'>('todos');
  const [filtroLoteriaId, setFiltroLoteriaId] = useState<string>('');
  const [filtroCajeroId, setFiltroCajeroId] = useState<string>('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{ pagoPorPeso: string; vigenciaDesde: string; vigenciaHasta: string }>({ pagoPorPeso: '', vigenciaDesde: '', vigenciaHasta: '' });
  const [historialId, setHistorialId] = useState<string | null>(null);
  const [aplicarLoteriaId, setAplicarLoteriaId] = useState<string | null>(null);
  const [aplicarCajeroId, setAplicarCajeroId] = useState<string | null>(null);
  const [menuAbiertoId, setMenuAbiertoId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [refresh, setRefresh] = useState(0);

  const list = useMemo(() => {
    let items = getConfigPagos();
    if (filtroGlobal === 'global') items = items.filter((c) => !c.loteriaId && !c.cajeroId);
    if (filtroGlobal === 'loteria' && filtroLoteriaId) items = items.filter((c) => c.loteriaId === filtroLoteriaId && !c.cajeroId);
    if (filtroGlobal === 'cajero' && filtroCajeroId) items = items.filter((c) => c.cajeroId === filtroCajeroId);
    return items;
  }, [filtroGlobal, filtroLoteriaId, filtroCajeroId, refresh]);

  const porTipo = useMemo(() => {
    const map = new Map<TipoJugadaPago, ConfigPago[]>();
    for (const t of TIPOS_ORDEN) map.set(t, []);
    for (const c of list) {
      if (TIPOS_ORDEN.includes(c.tipoJugada as TipoJugadaPago)) {
        map.get(c.tipoJugada as TipoJugadaPago)!.push(c);
      }
    }
    return map;
  }, [list]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuAbiertoId(null);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const usuarioId = admin?.id ?? 'admin';
  const usuarioNombre = admin?.nombre ?? 'Administrador';

  const handleAudit = (log: { accion: string; entidadTipo: string; entidadId?: string; cambiosAnteriores?: any; cambiosNuevos?: any }) => {
    agregarAuditLog({
      usuarioId,
      usuarioTipo: 'admin',
      accion: log.accion,
      entidadTipo: log.entidadTipo,
      entidadId: log.entidadId,
      cambiosAnteriores: log.cambiosAnteriores,
      cambiosNuevos: log.cambiosNuevos,
    });
  };

  const openEdit = (c: ConfigPago) => {
    setMenuAbiertoId(null);
    setEditId(c.id);
    setEditForm({
      pagoPorPeso: String(c.pagoPorPeso),
      vigenciaDesde: c.vigenciaDesde || '',
      vigenciaHasta: c.vigenciaHasta || '',
    });
  };

  const saveEdit = () => {
    if (!editId) return;
    const pago = parseInt(editForm.pagoPorPeso, 10);
    if (isNaN(pago) || pago < 0) return;
    guardarConfigPago(
      editId,
      {
        pagoPorPeso: pago,
        vigenciaDesde: editForm.vigenciaDesde || undefined,
        vigenciaHasta: editForm.vigenciaHasta || undefined,
      },
      usuarioId,
      usuarioNombre,
      handleAudit
    );
    setEditId(null);
    setRefresh((r) => r + 1);
  };

  const handleAplicarGlobal = (id: string) => {
    setMenuAbiertoId(null);
    const cfg = getConfigPagoById(id);
    if (!cfg || cfg.loteriaId) return;
    const ids = (loterias || []).map((l) => l.id).filter(Boolean);
    aplicarGlobal(id, ids, usuarioId, usuarioNombre, handleAudit);
    setRefresh((r) => r + 1);
  };

  const handleAplicarPorLotería = (configId: string, loteriaId: string) => {
    aplicarPorLotería(configId, loteriaId, usuarioId, usuarioNombre, handleAudit);
    setAplicarLoteriaId(null);
    setMenuAbiertoId(null);
    setRefresh((r) => r + 1);
  };

  const handleAplicarPorCajero = (configId: string, cajeroId: string) => {
    aplicarPorCajero(configId, cajeroId, usuarioId, usuarioNombre, handleAudit);
    setAplicarCajeroId(null);
    setMenuAbiertoId(null);
    setRefresh((r) => r + 1);
  };

  const handleToggleActivo = (id: string) => {
    setMenuAbiertoId(null);
    toggleActivoConfigPago(id, usuarioId, usuarioNombre, handleAudit);
    setRefresh((r) => r + 1);
  };

  if (!tienePermiso('configuracion.editar')) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <p className="text-red-600 font-medium">No tiene permisos para ver o editar la configuración de pagos</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Configuración de Pagos</h1>
        <p className="text-gray-600 mt-1">Multiplicador de pago por cada peso apostado (global o por lotería).</p>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <span className="text-sm font-medium text-gray-700">Ver:</span>
        <div className="flex gap-1 p-1 bg-gray-100 rounded-lg">
          <button
            onClick={() => setFiltroGlobal('todos')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium ${filtroGlobal === 'todos' ? 'bg-white text-gray-900 shadow' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Todos
          </button>
          <button
            onClick={() => setFiltroGlobal('global')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium ${filtroGlobal === 'global' ? 'bg-white text-gray-900 shadow' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Global
          </button>
          <button
            onClick={() => setFiltroGlobal('loteria')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium ${filtroGlobal === 'loteria' ? 'bg-white text-gray-900 shadow' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Por lotería
          </button>
          <button
            onClick={() => setFiltroGlobal('cajero')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium ${filtroGlobal === 'cajero' ? 'bg-white text-gray-900 shadow' : 'text-gray-600 hover:text-gray-900'}`}
          >
            Por cajero
          </button>
        </div>
        {filtroGlobal === 'loteria' && (
          <select
            value={filtroLoteriaId}
            onChange={(e) => setFiltroLoteriaId(e.target.value)}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
          >
            <option value="">Seleccione lotería</option>
            {(loterias || []).map((l) => (
              <option key={l.id} value={l.id}>{l.nombre}</option>
            ))}
          </select>
        )}
        {filtroGlobal === 'cajero' && (
          <select
            value={filtroCajeroId}
            onChange={(e) => setFiltroCajeroId(e.target.value)}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
          >
            <option value="">Seleccione cajero</option>
            {(cajeros || []).map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {TIPOS_ORDEN.map((tipo) => {
          const items = porTipo.get(tipo) ?? [];
          if (items.length === 0) return null;
          return (
            <div key={tipo} className="card overflow-hidden min-w-0">
              <div className="px-3 py-2 bg-gray-50 border-b border-gray-200">
                <h2 className="text-sm font-semibold text-gray-900">{TIPO_JUGADA_LABEL[tipo]}</h2>
              </div>
              <div className="min-w-0">
                <table className="w-full text-sm table-fixed">
                  <thead>
                    <tr className="text-left text-gray-500 font-medium">
                      <th className="px-2 py-1.5 w-[32%]">Variante</th>
                      <th className="px-2 py-1.5 text-right w-[18%]">Pago (×)</th>
                      <th className="px-2 py-1.5 w-[22%] truncate" title="Ámbito">Ámbito</th>
                      <th className="px-2 py-1.5 w-[18%]">Estado</th>
                      <th className="px-2 py-1.5 w-[10%]"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {items.map((c) => (
                      <tr key={c.id} className="hover:bg-gray-50/80">
                        <td className="px-2 py-2 text-gray-900 truncate" title={varianteCorta(c.variante)}>{varianteCorta(c.variante)}</td>
                        <td className="px-2 py-2 text-right">
                          {editId === c.id ? (
                            <input
                              type="number"
                              value={editForm.pagoPorPeso}
                              onChange={(e) => setEditForm((f) => ({ ...f, pagoPorPeso: e.target.value }))}
                              className="w-14 px-1.5 py-0.5 border border-gray-300 rounded text-right text-sm"
                              min={0}
                              autoFocus
                            />
                          ) : (
                            <span className="font-semibold tabular-nums">{c.pagoPorPeso}×</span>
                          )}
                        </td>
                        <td className="px-2 py-2 text-gray-600 truncate" title={c.cajeroId ? `Cajero: ${cajeros?.find((x) => x.id === c.cajeroId)?.nombre ?? c.cajeroId}${c.loteriaId ? ` · ${loterias?.find((l) => l.id === c.loteriaId)?.nombre ?? c.loteriaId}` : ''}` : c.loteriaId ? (loterias?.find((l) => l.id === c.loteriaId)?.nombre ?? c.loteriaId) : 'Global'}>
                          {c.cajeroId
                            ? `Cajero: ${cajeros?.find((x) => x.id === c.cajeroId)?.nombre ?? c.cajeroId}${c.loteriaId ? ` · ${loterias?.find((l) => l.id === c.loteriaId)?.nombre ?? c.loteriaId}` : ''}`
                            : c.loteriaId
                            ? (loterias?.find((l) => l.id === c.loteriaId)?.nombre ?? c.loteriaId)
                            : 'Global'}
                        </td>
                        <td className="px-2 py-2">
                          <span className={`inline-flex px-1.5 py-0.5 rounded-full text-xs font-medium ${c.estado === 'activo' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'}`}>
                            {c.estado === 'activo' ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="px-2 py-2 text-right">
                          {editId === c.id ? (
                            <div className="flex gap-2 justify-end">
                              <button onClick={saveEdit} className="text-emerald-600 hover:text-emerald-700 font-medium text-sm">Guardar</button>
                              <button onClick={() => setEditId(null)} className="text-gray-500 hover:text-gray-700 text-sm">Cancelar</button>
                            </div>
                          ) : (
                            <div className="relative inline-block" ref={menuAbiertoId === c.id ? menuRef : undefined}>
                              <button
                                type="button"
                                onClick={() => setMenuAbiertoId(menuAbiertoId === c.id ? null : c.id)}
                                className="p-1.5 rounded hover:bg-gray-200 text-gray-500 hover:text-gray-700"
                                aria-label="Acciones"
                              >
                                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                                </svg>
                              </button>
                              {menuAbiertoId === c.id && (
                                <div className="absolute right-0 top-full mt-1 py-1 w-44 min-w-0 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                                  {tienePermiso('configuracion.editar') && (
                                    <button onClick={() => openEdit(c)} className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                      Editar pago y vigencia
                                    </button>
                                  )}
                                  <button onClick={() => { setHistorialId(c.id); setMenuAbiertoId(null); }} className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                    Ver historial
                                  </button>
                                  {tienePermiso('configuracion.editar') && (
                                    <button onClick={() => handleToggleActivo(c.id)} className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                      {c.estado === 'activo' ? 'Desactivar' : 'Activar'}
                                    </button>
                                  )}
                                  {!c.loteriaId && !c.cajeroId && tienePermiso('configuracion.editar') && (
                                    <button onClick={() => handleAplicarGlobal(c.id)} className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                      Copiar a todas las loterías
                                    </button>
                                  )}
                                  {tienePermiso('configuracion.editar') && (
                                    <button onClick={() => setAplicarLoteriaId(c.id)} className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                      Copiar a otra lotería…
                                    </button>
                                  )}
                                  {tienePermiso('configuracion.editar') && (
                                    <button onClick={() => setAplicarCajeroId(c.id)} className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                      Copiar a cajero…
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>

      {list.length === 0 && (
        <p className="text-gray-500 py-8 text-center bg-gray-50 rounded-lg">No hay configuraciones que coincidan con el filtro.</p>
      )}

      {/* Modal Historial */}
      {historialId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col shadow-xl">
            <div className="p-4 border-b flex justify-between items-center">
              <h2 className="text-lg font-semibold">Historial de cambios</h2>
              <button onClick={() => setHistorialId(null)} className="p-1 rounded hover:bg-gray-100 text-gray-500">×</button>
            </div>
            <div className="p-4 overflow-y-auto">
              {getHistorialConfigPago(historialId).length === 0 ? (
                <p className="text-gray-500">Sin historial.</p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {getHistorialConfigPago(historialId).map((h) => (
                    <li key={h.id} className="flex flex-wrap items-baseline gap-2 py-2 border-b border-gray-100 last:border-0">
                      <span className="font-medium text-gray-800">{h.campo}</span>
                      <span className="text-gray-500">{String(h.valorAnterior)} → {String(h.valorNuevo)}</span>
                      <span className="text-gray-400 text-xs">{h.fecha} {h.hora} · {h.usuarioNombre}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Aplicar por lotería */}
      {aplicarLoteriaId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">Copiar a otra lotería</h2>
            <p className="text-sm text-gray-600 mb-4">Se creará una copia de esta configuración para la lotería que elija.</p>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              value=""
              onChange={(e) => {
                const lid = e.target.value;
                if (lid) handleAplicarPorLotería(aplicarLoteriaId, lid);
              }}
            >
              <option value="">Seleccione lotería</option>
              {(loterias || []).map((l) => (
                <option key={l.id} value={l.id}>{l.nombre}</option>
              ))}
            </select>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setAplicarLoteriaId(null)} className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Aplicar por cajero */}
      {aplicarCajeroId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">Copiar a cajero</h2>
            <p className="text-sm text-gray-600 mb-4">Se creará una copia de esta configuración para que el cajero pueda tener su propio multiplicador de pago (editable después).</p>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              value=""
              onChange={(e) => {
                const cid = e.target.value;
                if (cid) handleAplicarPorCajero(aplicarCajeroId, cid);
              }}
            >
              <option value="">Seleccione cajero</option>
              {(cajeros || []).map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setAplicarCajeroId(null)} className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
