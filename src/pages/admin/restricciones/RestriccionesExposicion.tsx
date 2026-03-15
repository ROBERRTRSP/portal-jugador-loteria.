import { useState, useMemo, useEffect } from 'react';
import { useAdminData } from '../../../context/AdminDataContext';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import {
  getRestriccionesConCalculo,
  crearRestriccion,
  guardarRestriccion,
  setBloqueadoManual,
  getHistorialRestriccion,
  TIPO_JUGADA_LABEL,
  ESTADO_RESTRICCION_LABEL,
  jugadaDisplay,
  normalizarJugada,
  getNivelAlerta,
} from '../../../utils/restriccionesExposicionStorage';
import {
  getExposicionGlobalBancaConfig,
  setExposicionGlobalBancaConfig,
  getExposicionGlobalBancaResumen,
  calcularExposicionGlobalActual,
  ESTADO_RIESGO_GLOBAL_LABEL,
  ACCION_AUTOMATICA_LIMITE_LABEL,
} from '../../../utils/exposicionGlobalBancaStorage';
import type {
  RestriccionExposicionConCalculo,
  TipoApuesta,
  AplicacionRestriccion,
  ExposicionGlobalBancaConfig,
  AccionAutomaticaLimite,
} from '../../../types';

const APLICACION_LABEL: Record<AplicacionRestriccion, string> = {
  global: 'Global',
  por_loteria: 'Por lotería',
  por_horario: 'Por horario',
  por_cajero: 'Por cajero',
};

function formatearPuntos(n: number): string {
  return n.toLocaleString('es-DO');
}

function formatearUsd(pts: number): string {
  return `$${(pts / 100).toFixed(2)}`;
}

export default function RestriccionesExposicion() {
  const { tickets, loterias, cajeros, auditLogs, agregarAuditLog } = useAdminData();
  const { admin, tienePermiso } = useAdminAuth();
  const [filtroTipo, setFiltroTipo] = useState<TipoApuesta | ''>('');
  const [filtroLoteriaId, setFiltroLoteriaId] = useState<string>('');
  const [modalCrear, setModalCrear] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [limitesId, setLimitesId] = useState<string | null>(null);
  const [historialId, setHistorialId] = useState<string | null>(null);
  const [auditoriaId, setAuditoriaId] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [modalExposicionGlobal, setModalExposicionGlobal] = useState(false);
  const [configExposicionGlobal, setConfigExposicionGlobal] = useState<ExposicionGlobalBancaConfig>(() =>
    getExposicionGlobalBancaConfig()
  );

  useEffect(() => {
    setConfigExposicionGlobal(getExposicionGlobalBancaConfig());
  }, [refresh]);

  const exposicionGlobalActual = useMemo(
    () => calcularExposicionGlobalActual(tickets),
    [tickets]
  );
  const resumenExposicionGlobal = useMemo(
    () => getExposicionGlobalBancaResumen(configExposicionGlobal, exposicionGlobalActual),
    [configExposicionGlobal, exposicionGlobalActual]
  );

  const list = useMemo(() => {
    const filtro: { tipoJugada?: TipoApuesta; loteriaId?: string | null } = {};
    if (filtroTipo) filtro.tipoJugada = filtroTipo as TipoApuesta;
    if (filtroLoteriaId) filtro.loteriaId = filtroLoteriaId;
    return getRestriccionesConCalculo(tickets, loterias || [], filtro);
  }, [tickets, loterias, filtroTipo, filtroLoteriaId, refresh]);

  const usuarioId = admin?.id ?? 'admin';
  const usuarioNombre = admin?.nombre ?? 'Administrador';

  const handleAudit = (log: {
    accion: string;
    entidadTipo: string;
    entidadId?: string;
    cambiosAnteriores?: unknown;
    cambiosNuevos?: unknown;
  }) => {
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

  const logsAuditoria = useMemo(() => {
    if (!auditoriaId) return [];
    return (auditLogs || []).filter(
      (l) => l.entidadId === auditoriaId && l.entidadTipo === 'restriccion_exposicion'
    );
  }, [auditLogs, auditoriaId]);

  if (!tienePermiso('configuracion.editar')) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <p className="text-red-600 font-medium">No tiene permisos para ver o editar restricciones y exposición</p>
        </div>
      </div>
    );
  }

  const estadoRiesgoStyles: Record<string, { bg: string; text: string }> = {
    normal: { bg: 'bg-green-100', text: 'text-green-800' },
    atencion: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
    riesgo_alto: { bg: 'bg-orange-100', text: 'text-orange-800' },
    riesgo_critico: { bg: 'bg-red-100', text: 'text-red-800' },
    bloqueado: { bg: 'bg-red-200', text: 'text-red-900' },
  };
  const estiloEstado = estadoRiesgoStyles[resumenExposicionGlobal.estadoRiesgo] ?? estadoRiesgoStyles.normal;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Restricciones y Exposición</h1>
        <p className="text-gray-600 mt-1">
          Restrinja números y combinaciones por tipo de jugada y controle el riesgo máximo de la banca.
        </p>
      </div>

      {/* Tarjeta superior: Resumen global de riesgo de la banca */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Exposición Global de la Banca</h2>
          <p className="text-sm text-gray-600">Resumen de riesgo global y capital disponible para aguantar premios.</p>
        </div>
        <div className="p-4">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 text-sm">
            <div>
              <div className="text-gray-500 font-medium">Capital disponible</div>
              <div className="font-semibold text-gray-900">{formatearUsd(resumenExposicionGlobal.capitalGlobalDisponible)}</div>
            </div>
            <div>
              <div className="text-gray-500 font-medium">Reserva mínima</div>
              <div className="font-semibold text-gray-900">{formatearUsd(resumenExposicionGlobal.reservaMinima)}</div>
            </div>
            <div>
              <div className="text-gray-500 font-medium">Exposición global actual</div>
              <div className="font-semibold text-amber-700">{formatearUsd(resumenExposicionGlobal.exposicionGlobalActual)}</div>
            </div>
            <div>
              <div className="text-gray-500 font-medium">Disponible restante</div>
              <div className="font-semibold text-gray-900">{formatearUsd(resumenExposicionGlobal.disponibleRestante)}</div>
            </div>
            <div>
              <div className="text-gray-500 font-medium">Porcentaje consumido</div>
              <div className="font-semibold text-gray-900">{resumenExposicionGlobal.porcentajeConsumido.toFixed(1)}%</div>
              <div className="mt-1 h-2 rounded-full bg-gray-200 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    resumenExposicionGlobal.porcentajeConsumido >= 100
                      ? 'bg-red-600'
                      : resumenExposicionGlobal.porcentajeConsumido >= 90
                        ? 'bg-orange-500'
                        : resumenExposicionGlobal.porcentajeConsumido >= 70
                          ? 'bg-yellow-500'
                          : 'bg-green-500'
                  }`}
                  style={{ width: `${Math.min(resumenExposicionGlobal.porcentajeConsumido, 100)}%` }}
                />
              </div>
            </div>
            <div>
              <div className="text-gray-500 font-medium">Estado de riesgo global</div>
              <span className={`inline-block mt-0.5 px-2 py-1 rounded-md text-xs font-medium ${estiloEstado.bg} ${estiloEstado.text}`}>
                {ESTADO_RIESGO_GLOBAL_LABEL[resumenExposicionGlobal.estadoRiesgo]}
              </span>
            </div>
          </div>
          {resumenExposicionGlobal.alertasActivas.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-2 items-center">
              <span className="text-sm font-medium text-gray-700">Alertas activas:</span>
              {resumenExposicionGlobal.alertasActivas.map((u) => (
                <span
                  key={u}
                  className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                    u === 100 ? 'bg-red-100 text-red-800' : u === 90 ? 'bg-orange-100 text-orange-800' : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  Exposición global al {u}%
                </span>
              ))}
            </div>
          )}
          <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
            <button
              type="button"
              onClick={() => setModalExposicionGlobal(true)}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700"
            >
              Configurar exposición global
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex gap-2 items-center">
          <label className="text-sm font-medium text-gray-700">Tipo:</label>
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value as TipoApuesta | '')}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
          >
            <option value="">Todos</option>
            {(['quiniela', 'pale', 'tripleta', 'superpale'] as TipoApuesta[]).map((t) => (
              <option key={t} value={t}>{TIPO_JUGADA_LABEL[t]}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2 items-center">
          <label className="text-sm font-medium text-gray-700">Lotería:</label>
          <select
            value={filtroLoteriaId}
            onChange={(e) => setFiltroLoteriaId(e.target.value)}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
          >
            <option value="">Todas</option>
            {(loterias || []).map((l) => (
              <option key={l.id} value={l.id}>{l.nombre}</option>
            ))}
          </select>
        </div>
        {tienePermiso('configuracion.editar') && (
          <button
            onClick={() => setModalCrear(true)}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700"
          >
            Crear restricción
          </button>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Tipo</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Jugada</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Lotería</th>
                <th className="px-3 py-2 text-right font-medium text-gray-600">Vendido actual</th>
                <th className="px-3 py-2 text-right font-medium text-gray-600">Límite venta</th>
                <th className="px-3 py-2 text-right font-medium text-gray-600">Pago potencial</th>
                <th className="px-3 py-2 text-right font-medium text-gray-600">Límite exposición</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Estado</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Riesgo</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {list.map((r) => {
                const nivel = getNivelAlerta(r.riesgoPorcentaje);
                const estadoLabel = ESTADO_RESTRICCION_LABEL[r.estado];
                return (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2">{TIPO_JUGADA_LABEL[r.tipoJugada]}</td>
                    <td className="px-3 py-2 font-medium">{jugadaDisplay(r.tipoJugada, r.jugada)}</td>
                    <td className="px-3 py-2">{r.loteriaNombre ?? '—'}</td>
                    <td className="px-3 py-2 text-right">{formatearPuntos(r.vendidoActual)}</td>
                    <td className="px-3 py-2 text-right">{formatearPuntos(r.limiteVenta)}</td>
                    <td className="px-3 py-2 text-right">{formatearPuntos(r.pagoPotencialActual)}</td>
                    <td className="px-3 py-2 text-right">{formatearPuntos(r.limiteExposicion)}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                          r.estado === 'disponible'
                            ? 'bg-green-100 text-green-800'
                            : r.estado === 'cerca_del_limite'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {estadoLabel}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <div className="h-2 rounded-full bg-gray-200 min-w-[60px] max-w-[80px] flex-1 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              nivel === '100' ? 'bg-red-500' : nivel === '90' ? 'bg-orange-500' : nivel === '70' ? 'bg-yellow-500' : 'bg-gray-400'
                            }`}
                            style={{ width: `${Math.min(r.riesgoPorcentaje, 100)}%` }}
                            title={`${r.riesgoPorcentaje.toFixed(0)}%`}
                          />
                        </div>
                        <span className="text-xs text-gray-600">{r.riesgoPorcentaje.toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1">
                        {tienePermiso('configuracion.editar') && (
                          <>
                            <button
                              onClick={() => setEditId(r.id)}
                              className="text-primary-600 hover:underline"
                            >
                              Editar
                            </button>
                            <button
                              onClick={() => setLimitesId(r.id)}
                              className="text-blue-600 hover:underline"
                            >
                              Cambiar límites
                            </button>
                            {r.bloqueadoManual ? (
                              <button
                                onClick={() => {
                                  setBloqueadoManual(r.id, false, usuarioId, usuarioNombre, handleAudit);
                                  setRefresh((x) => x + 1);
                                }}
                                className="text-green-600 hover:underline"
                              >
                                Desbloquear
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  setBloqueadoManual(r.id, true, usuarioId, usuarioNombre, handleAudit);
                                  setRefresh((x) => x + 1);
                                }}
                                className="text-amber-600 hover:underline"
                              >
                                Bloquear
                              </button>
                            )}
                          </>
                        )}
                        <button
                          onClick={() => setHistorialId(r.id)}
                          className="text-gray-600 hover:underline"
                        >
                          Ver historial
                        </button>
                        <button
                          onClick={() => setAuditoriaId(r.id)}
                          className="text-gray-600 hover:underline"
                        >
                          Ver auditoría
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {list.length === 0 && (
          <p className="text-gray-500 py-6 text-center">No hay restricciones que coincidan con el filtro.</p>
        )}
      </div>

      {/* Leyenda alertas */}
      <div className="flex flex-wrap gap-6 text-sm text-gray-600">
        <span className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-yellow-400" /> 70% del límite
        </span>
        <span className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-orange-500" /> 90% del límite
        </span>
        <span className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-red-500" /> 100% o bloqueado
        </span>
      </div>

      {/* Modal Configurar Exposición Global de la Banca */}
      {modalExposicionGlobal && (
        <ModalExposicionGlobalBanca
          config={configExposicionGlobal}
          onClose={() => setModalExposicionGlobal(false)}
          onSave={(nuevaConfig) => {
            setExposicionGlobalBancaConfig(nuevaConfig);
            setConfigExposicionGlobal(nuevaConfig);
            setModalExposicionGlobal(false);
            setRefresh((r) => r + 1);
          }}
          accionLabel={ACCION_AUTOMATICA_LIMITE_LABEL}
        />
      )}

      {/* Modal Crear */}
      {modalCrear && (
        <ModalCrearEditar
          loterias={loterias || []}
          cajeros={cajeros || []}
          onClose={() => setModalCrear(false)}
          onSave={(datos) => {
            crearRestriccion(datos, usuarioId, usuarioNombre, handleAudit);
            setModalCrear(false);
            setRefresh((x) => x + 1);
          }}
          normalizarJugada={normalizarJugada}
        />
      )}

      {/* Modal Editar */}
      {editId && (
        <ModalEditar
          restriccion={list.find((r) => r.id === editId)!}
          loterias={loterias || []}
          cajeros={cajeros || []}
          onClose={() => setEditId(null)}
          onSave={(datos) => {
            guardarRestriccion(editId, datos, usuarioId, usuarioNombre, handleAudit);
            setEditId(null);
            setRefresh((x) => x + 1);
          }}
        />
      )}

      {/* Modal Cambiar límites */}
      {limitesId && (
        <ModalLimites
          restriccion={list.find((r) => r.id === limitesId)!}
          onClose={() => setLimitesId(null)}
          onSave={(limiteVenta, limiteExposicion) => {
            guardarRestriccion(
              limitesId,
              { limiteVenta, limiteExposicion },
              usuarioId,
              usuarioNombre,
              handleAudit
            );
            setLimitesId(null);
            setRefresh((x) => x + 1);
          }}
        />
      )}

      {/* Modal Historial */}
      {historialId && (
        <ModalHistorial
          restriccionId={historialId}
          onClose={() => setHistorialId(null)}
          getHistorial={getHistorialRestriccion}
        />
      )}

      {/* Modal Auditoría */}
      {auditoriaId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b flex justify-between items-center">
              <h2 className="text-lg font-semibold">Auditoría - Restricción</h2>
              <button onClick={() => setAuditoriaId(null)} className="text-gray-500 hover:text-gray-700 text-xl">×</button>
            </div>
            <div className="p-4 overflow-y-auto">
              {logsAuditoria.length === 0 ? (
                <p className="text-gray-500">Sin registros de auditoría.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {logsAuditoria.map((l) => (
                    <li key={l.id} className="border-b pb-2">
                      <span className="font-medium">{l.accion}</span>
                      <span className="text-gray-500 ml-2">{l.fecha} {l.hora} - {l.usuarioId}</span>
                      {l.cambiosNuevos && (
                        <pre className="mt-1 text-xs bg-gray-50 p-2 rounded overflow-x-auto">
                          {JSON.stringify(l.cambiosNuevos, null, 2)}
                        </pre>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Modales ---

function ModalExposicionGlobalBanca({
  config,
  onClose,
  onSave,
  accionLabel,
}: {
  config: ExposicionGlobalBancaConfig;
  onClose: () => void;
  onSave: (c: ExposicionGlobalBancaConfig) => void;
  accionLabel: Record<AccionAutomaticaLimite, string>;
}) {
  const [capital, setCapital] = useState(String(Math.round(config.capitalGlobalDisponible / 100)));
  const [reserva, setReserva] = useState(String(Math.round(config.reservaMinima / 100)));
  const [exposicionMax, setExposicionMax] = useState(String(Math.round(config.exposicionMaximaUtilizable / 100)));
  const [u70, setU70] = useState(String(config.umbralAlerta70));
  const [u90, setU90] = useState(String(config.umbralAlerta90));
  const [u100, setU100] = useState(String(config.umbralBloqueo100));
  const [modoAccion, setModoAccion] = useState<AccionAutomaticaLimite>(config.modoAccionAutomatica);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cap = Math.round(parseFloat(capital) * 100);
    const res = Math.round(parseFloat(reserva) * 100);
    const expMax = Math.round(parseFloat(exposicionMax) * 100);
    const a70 = Math.min(100, Math.max(0, parseInt(u70, 10) || 70));
    const a90 = Math.min(100, Math.max(0, parseInt(u90, 10) || 90));
    const a100 = Math.min(100, Math.max(0, parseInt(u100, 10) || 100));
    if (Number.isNaN(cap) || cap < 0 || Number.isNaN(res) || res < 0 || Number.isNaN(expMax) || expMax < 0) return;
    onSave({
      capitalGlobalDisponible: cap,
      reservaMinima: res,
      exposicionMaximaUtilizable: expMax,
      umbralAlerta70: a70,
      umbralAlerta90: a90,
      umbralBloqueo100: a100,
      modoAccionAutomatica: modoAccion,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b flex justify-between items-center">
          <h2 className="text-lg font-semibold">Configurar Exposición Global de la Banca</h2>
          <button type="button" onClick={onClose} className="text-gray-500 hover:text-gray-700 text-xl">×</button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <p className="text-sm text-gray-600">
            Capital total disponible para aguantar el riesgo global. La exposición disponible será el mínimo entre (capital − reserva) y el techo máximo utilizable.
          </p>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Capital global disponible (USD)</label>
            <input
              type="number"
              min={0}
              step={0.01}
              value={capital}
              onChange={(e) => setCapital(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reserva mínima de seguridad (USD)</label>
            <input
              type="number"
              min={0}
              step={0.01}
              value={reserva}
              onChange={(e) => setReserva(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Exposición máxima utilizable (USD)</label>
            <input
              type="number"
              min={0}
              step={0.01}
              value={exposicionMax}
              onChange={(e) => setExposicionMax(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
              required
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Umbral alerta 70%</label>
              <input type="number" min={0} max={100} value={u70} onChange={(e) => setU70(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Umbral alerta 90%</label>
              <input type="number" min={0} max={100} value={u90} onChange={(e) => setU90(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Umbral bloqueo 100%</label>
              <input type="number" min={0} max={100} value={u100} onChange={(e) => setU100(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Modo de acción automática al llegar al límite</label>
            <select
              value={modoAccion}
              onChange={(e) => setModoAccion(e.target.value as AccionAutomaticaLimite)}
              className="w-full px-3 py-2 border rounded-lg"
            >
              {(Object.keys(accionLabel) as AccionAutomaticaLimite[]).map((k) => (
                <option key={k} value={k}>{accionLabel[k]}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50">Cancelar</button>
            <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ModalCrearEditarProps {
  loterias: { id: string; nombre: string }[];
  cajeros: { id: string; nombre: string }[];
  onClose: () => void;
  onSave: (datos: Parameters<typeof crearRestriccion>[0]) => void;
  normalizarJugada: (tipo: TipoApuesta, numeros: string[]) => string;
}

function ModalCrearEditar({ loterias, cajeros, onClose, onSave, normalizarJugada }: ModalCrearEditarProps) {
  const [tipoJugada, setTipoJugada] = useState<TipoApuesta>('quiniela');
  const [jugadaInput, setJugadaInput] = useState('');
  const [loteriaId, setLoteriaId] = useState<string | null>(null);
  const [limiteVenta, setLimiteVenta] = useState('');
  const [limiteExposicion, setLimiteExposicion] = useState('');
  const [aplicacion, setAplicacion] = useState<AplicacionRestriccion>('global');
  const [fechaInicio, setFechaInicio] = useState(() => new Date().toISOString().split('T')[0]);
  const [fechaFin, setFechaFin] = useState('');
  const [horarioDesde, setHorarioDesde] = useState('');
  const [horarioHasta, setHorarioHasta] = useState('');
  const [cajeroId, setCajeroId] = useState<string | null>(null);

  const jugadaClave = (() => {
    const parts = jugadaInput.split(/[\s,-]+/).filter(Boolean);
    return normalizarJugada(tipoJugada, parts);
  })();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const venta = parseInt(limiteVenta, 10);
    const exp = parseInt(limiteExposicion, 10);
    if (isNaN(venta) || venta < 0 || isNaN(exp) || exp < 0) return;
    if (!jugadaClave) return;
    onSave({
      tipoJugada,
      jugada: jugadaClave,
      loteriaId: aplicacion === 'por_loteria' ? (loteriaId || null) : null,
      limiteVenta: venta,
      limiteExposicion: exp,
      bloqueadoManual: false,
      fechaInicio,
      fechaFin: fechaFin || undefined,
      aplicacion,
      horarioDesde: aplicacion === 'por_horario' ? (horarioDesde || undefined) : undefined,
      horarioHasta: aplicacion === 'por_horario' ? (horarioHasta || undefined) : undefined,
      cajeroId: aplicacion === 'por_cajero' ? (cajeroId || undefined) : undefined,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b flex justify-between items-center">
          <h2 className="text-lg font-semibold">Crear restricción</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-xl">×</button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de jugada</label>
            <select
              value={tipoJugada}
              onChange={(e) => setTipoJugada(e.target.value as TipoApuesta)}
              className="w-full px-3 py-2 border rounded-lg"
              required
            >
              {(['quiniela', 'pale', 'tripleta', 'superpale'] as TipoApuesta[]).map((t) => (
                <option key={t} value={t}>{TIPO_JUGADA_LABEL[t]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Jugada / combinación (ej. 45 para quiniela; 12 34 para palé)
            </label>
            <input
              type="text"
              value={jugadaInput}
              onChange={(e) => setJugadaInput(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder={tipoJugada === 'quiniela' ? 'Ej: 45' : tipoJugada === 'pale' ? 'Ej: 12 34' : 'Ej: 1 2 3'}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Aplicación</label>
            <select
              value={aplicacion}
              onChange={(e) => setAplicacion(e.target.value as AplicacionRestriccion)}
              className="w-full px-3 py-2 border rounded-lg"
            >
              {Object.entries(APLICACION_LABEL).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          {aplicacion === 'por_loteria' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Lotería</label>
              <select
                value={loteriaId ?? ''}
                onChange={(e) => setLoteriaId(e.target.value || null)}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="">Seleccione</option>
                {loterias.map((l) => (
                  <option key={l.id} value={l.id}>{l.nombre}</option>
                ))}
              </select>
            </div>
          )}
          {aplicacion === 'por_horario' && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Desde (HH:mm)</label>
                <input
                  type="time"
                  value={horarioDesde}
                  onChange={(e) => setHorarioDesde(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hasta (HH:mm)</label>
                <input
                  type="time"
                  value={horarioHasta}
                  onChange={(e) => setHorarioHasta(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
            </div>
          )}
          {aplicacion === 'por_cajero' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cajero</label>
              <select
                value={cajeroId ?? ''}
                onChange={(e) => setCajeroId(e.target.value || null)}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="">Seleccione</option>
                {cajeros.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Límite de venta (pts)</label>
              <input
                type="number"
                min={0}
                value={limiteVenta}
                onChange={(e) => setLimiteVenta(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Límite de exposición (pts)</label>
              <input
                type="number"
                min={0}
                value={limiteExposicion}
                onChange={(e) => setLimiteExposicion(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha inicio</label>
              <input
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha fin (opcional)</label>
              <input
                type="date"
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50">
              Cancelar
            </button>
            <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">
              Crear
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ModalEditar({
  restriccion,
  loterias,
  cajeros,
  onClose,
  onSave,
}: {
  restriccion: RestriccionExposicionConCalculo;
  loterias: { id: string; nombre: string }[];
  cajeros: { id: string; nombre: string }[];
  onClose: () => void;
  onSave: (datos: Parameters<typeof guardarRestriccion>[1]) => void;
}) {
  const [limiteVenta, setLimiteVenta] = useState(String(restriccion.limiteVenta));
  const [limiteExposicion, setLimiteExposicion] = useState(String(restriccion.limiteExposicion));
  const [fechaInicio, setFechaInicio] = useState(restriccion.fechaInicio);
  const [fechaFin, setFechaFin] = useState(restriccion.fechaFin ?? '');
  const [aplicacion, setAplicacion] = useState(restriccion.aplicacion);
  const [horarioDesde, setHorarioDesde] = useState(restriccion.horarioDesde ?? '');
  const [horarioHasta, setHorarioHasta] = useState(restriccion.horarioHasta ?? '');
  const [cajeroId, setCajeroId] = useState(restriccion.cajeroId ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const venta = parseInt(limiteVenta, 10);
    const exp = parseInt(limiteExposicion, 10);
    if (isNaN(venta) || venta < 0 || isNaN(exp) || exp < 0) return;
    onSave({
      limiteVenta: venta,
      limiteExposicion: exp,
      fechaInicio,
      fechaFin: fechaFin || undefined,
      aplicacion,
      horarioDesde: aplicacion === 'por_horario' ? (horarioDesde || undefined) : undefined,
      horarioHasta: aplicacion === 'por_horario' ? (horarioHasta || undefined) : undefined,
      cajeroId: aplicacion === 'por_cajero' ? (cajeroId || undefined) : undefined,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b flex justify-between items-center">
          <h2 className="text-lg font-semibold">Editar restricción - {jugadaDisplay(restriccion.tipoJugada, restriccion.jugada)}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-xl">×</button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Límite de venta (pts)</label>
              <input
                type="number"
                min={0}
                value={limiteVenta}
                onChange={(e) => setLimiteVenta(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Límite de exposición (pts)</label>
              <input
                type="number"
                min={0}
                value={limiteExposicion}
                onChange={(e) => setLimiteExposicion(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha inicio</label>
              <input
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha fin (opcional)</label>
              <input
                type="date"
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Aplicación</label>
            <select
              value={aplicacion}
              onChange={(e) => setAplicacion(e.target.value as AplicacionRestriccion)}
              className="w-full px-3 py-2 border rounded-lg"
            >
              {Object.entries(APLICACION_LABEL).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          {aplicacion === 'por_horario' && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Desde (HH:mm)</label>
                <input type="time" value={horarioDesde} onChange={(e) => setHorarioDesde(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hasta (HH:mm)</label>
                <input type="time" value={horarioHasta} onChange={(e) => setHorarioHasta(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
              </div>
            </div>
          )}
          {aplicacion === 'por_cajero' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cajero</label>
              <select value={cajeroId} onChange={(e) => setCajeroId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
                <option value="">Seleccione</option>
                {cajeros.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50">Cancelar</button>
            <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ModalLimites({
  restriccion,
  onClose,
  onSave,
}: {
  restriccion: RestriccionExposicionConCalculo;
  onClose: () => void;
  onSave: (limiteVenta: number, limiteExposicion: number) => void;
}) {
  const [limiteVenta, setLimiteVenta] = useState(String(restriccion.limiteVenta));
  const [limiteExposicion, setLimiteExposicion] = useState(String(restriccion.limiteExposicion));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = parseInt(limiteVenta, 10);
    const e_ = parseInt(limiteExposicion, 10);
    if (isNaN(v) || v < 0 || isNaN(e_) || e_ < 0) return;
    onSave(v, e_);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-sm w-full p-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Cambiar límites - {jugadaDisplay(restriccion.tipoJugada, restriccion.jugada)}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-xl">×</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Límite de venta (pts)</label>
            <input type="number" min={0} value={limiteVenta} onChange={(e) => setLimiteVenta(e.target.value)} className="w-full px-3 py-2 border rounded-lg" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Límite de exposición (pts)</label>
            <input type="number" min={0} value={limiteExposicion} onChange={(e) => setLimiteExposicion(e.target.value)} className="w-full px-3 py-2 border rounded-lg" required />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50">Cancelar</button>
            <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ModalHistorial({
  restriccionId,
  onClose,
  getHistorial,
}: {
  restriccionId: string;
  onClose: () => void;
  getHistorial: (id: string) => { campo: string; valorAnterior: unknown; valorNuevo: unknown; fecha: string; hora: string; usuarioNombre: string }[];
}) {
  const items = getHistorial(restriccionId);
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
        <div className="p-4 border-b flex justify-between items-center">
          <h2 className="text-lg font-semibold">Historial de cambios</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-xl">×</button>
        </div>
        <div className="p-4 overflow-y-auto">
          {items.length === 0 ? (
            <p className="text-gray-500">Sin historial.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {items.map((h, i) => (
                <li key={i} className="border-b pb-2">
                  <span className="font-medium">{h.campo}</span>: {String(h.valorAnterior)} → {String(h.valorNuevo)}
                  <span className="text-gray-500 ml-2">{h.fecha} {h.hora} por {h.usuarioNombre}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
