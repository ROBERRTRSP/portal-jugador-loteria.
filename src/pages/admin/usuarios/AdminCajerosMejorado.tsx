/**
 * Gestión de Cajeros — Panel operativo banca / lotería
 * Solo cajeros comisionables muestran comisión pendiente y pago.
 * Vista alternativa: todos los usuarios operativos (rol).
 */
import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminData } from '../../../context/AdminDataContext';
import { useAdminAuth } from '../../../context/AdminAuthContext';
import { Cajero } from '../../../types';
import { calcularMetricasCajero, MetricasCajero } from '../../../utils/finanzasCajero';
import { nombreDia, proximoCierre } from '../../../utils/liquidacionSemanalUtils';

const pts = (n: number) => `$${(n / 100).toFixed(2)}`;

/** Admin no es comisionable por reglas de negocio; cajero/supervisor con % > 0 sí */
export function esComisionable(c: Cajero): boolean {
  return c.rol !== 'admin' && (c.porcentajeComision || 0) > 0;
}

export function esCajeroOperativo(c: Cajero): boolean {
  return c.rol === 'cajero';
}

type VistaLista = 'solo_cajeros' | 'todos_operativos';

export default function AdminCajerosMejorado() {
  const navigate = useNavigate();
  const {
    obtenerCajeros,
    obtenerTickets,
    obtenerJugadores,
    movimientos,
    liquidaciones,
    sincronizarLiquidacionesSemanales,
    crearCajero,
    actualizarCajero,
    pagarComisionCajero,
  } = useAdminData();
  const { tienePermiso } = useAdminAuth();

  const [vistaLista, setVistaLista] = useState<VistaLista>('solo_cajeros');
  const [qNombre, setQNombre] = useState('');
  const [qUsuario, setQUsuario] = useState('');
  const [qTelefono, setQTelefono] = useState('');
  const [filtroRol, setFiltroRol] = useState<'todos' | Cajero['rol']>('todos');
  const [filtroEstado, setFiltroEstado] = useState<'todos' | 'activo' | 'inactivo'>('todos');
  const [filtroPctMin, setFiltroPctMin] = useState('');
  const [filtroDiaCierre, setFiltroDiaCierre] = useState<string>('');
  const [orden, setOrden] = useState<
    'nombre' | 'comision_desc' | 'balance_desc' | 'jugado_desc'
  >('nombre');
  const [soloAlertas, setSoloAlertas] = useState(false);

  const [mostrarModalCajero, setMostrarModalCajero] = useState(false);
  const [mostrarModalPago, setMostrarModalPago] = useState(false);
  const [cajeroEditando, setCajeroEditando] = useState<Cajero | null>(null);
  const [cajeroPagando, setCajeroPagando] = useState<Cajero | null>(null);
  const [metricasPagando, setMetricasPagando] = useState<MetricasCajero | null>(null);
  const [montoPago, setMontoPago] = useState('');
  const [metodoPago, setMetodoPago] = useState<'efectivo' | 'transferencia' | 'cheque' | 'otro'>('efectivo');
  const [notaPago, setNotaPago] = useState('');
  const [accionesAbiertas, setAccionesAbiertas] = useState<string | null>(null);
  const [formCajero, setFormCajero] = useState({
    nombre: '',
    usuario: '',
    telefono: '',
    email: '',
    contraseña: '',
    confirmarContraseña: '',
    rol: 'cajero' as Cajero['rol'],
    porcentajeComision: '5',
    estado: 'activo' as 'activo' | 'inactivo',
    diaCierreSemanal: 0,
    horaCorteLiquidacion: '18:00',
  });

  const cajeros = obtenerCajeros();
  const tickets = obtenerTickets();
  const jugadores = obtenerJugadores();
  const auditLogs = useAdminData().auditLogs;

  useEffect(() => {
    sincronizarLiquidacionesSemanales();
  }, []);

  const metricasPorCajero = useMemo(() => {
    return cajeros.map((c) => calcularMetricasCajero(c, jugadores, movimientos, tickets, auditLogs));
  }, [cajeros, jugadores, movimientos, tickets, auditLogs]);

  const mapMetricas = useMemo(() => {
    const m = new Map<string, MetricasCajero>();
    metricasPorCajero.forEach((x) => m.set(x.cajero.id, x));
    return m;
  }, [metricasPorCajero]);

  const hoy = new Date().toISOString().split('T')[0];
  const ventasHoyPts = useMemo(() => {
    const setAll = new Set(jugadores.map((j) => j.id));
    return tickets
      .filter((t) => t.fecha === hoy && t.estado !== 'cancelado' && setAll.has(t.jugadorId))
      .reduce((s, t) => s + t.montoTotal, 0);
  }, [tickets, jugadores, hoy]);

  const kpis = useMemo(() => {
    const operativos = vistaLista === 'solo_cajeros' ? cajeros.filter(esCajeroOperativo) : cajeros;
    const activos = operativos.filter((c) => c.estado === 'activo').length;
    const inactivos = operativos.length - activos;
    let comisionPendienteTotal = 0;
    let balanceTotal = 0;
    let alertas = 0;
    operativos.forEach((c) => {
      const met = mapMetricas.get(c.id);
      if (!met || !esComisionable(c)) return;
      comisionPendienteTotal += met.comisionPendiente;
      balanceTotal += met.balancePorEntregar;
      if (met.semaforos.some((s) => s === 'alerta' || s === 'comision_alta' || s === 'balance_alto'))
        alertas += 1;
    });
    const liqPend = liquidaciones.filter((l) => l.estado === 'pendiente' || l.estado === 'borrador').length;
    const liqVenc = liquidaciones.filter((l) => l.estado === 'vencida').length;
    return {
      total: operativos.length,
      activos,
      inactivos,
      ventasHoyPts,
      comisionPendienteTotal,
      balanceTotal,
      alertas,
      liqPend,
      liqVenc,
    };
  }, [cajeros, vistaLista, mapMetricas, liquidaciones, ventasHoyPts]);

  const filtrados = useMemo(() => {
    let list =
      vistaLista === 'solo_cajeros' ? cajeros.filter(esCajeroOperativo) : [...cajeros];
    const n = qNombre.trim().toLowerCase();
    const u = qUsuario.trim().toLowerCase();
    const tel = qTelefono.trim();
    if (n) list = list.filter((c) => c.nombre.toLowerCase().includes(n));
    if (u) list = list.filter((c) => c.usuario.toLowerCase().includes(u));
    if (tel) list = list.filter((c) => (c.telefono || '').includes(tel));
    if (filtroRol !== 'todos') list = list.filter((c) => c.rol === filtroRol);
    if (filtroEstado !== 'todos') list = list.filter((c) => c.estado === filtroEstado);
    if (filtroPctMin) {
      const p = parseFloat(filtroPctMin);
      if (!Number.isNaN(p)) list = list.filter((c) => (c.porcentajeComision || 0) >= p);
    }
    if (filtroDiaCierre !== '') {
      const d = parseInt(filtroDiaCierre, 10);
      list = list.filter((c) => (c.diaCierreSemanal ?? 0) === d);
    }
    if (soloAlertas) {
      list = list.filter((c) => {
        const met = mapMetricas.get(c.id);
        return met && met.semaforos.some((s) => s !== 'al_dia');
      });
    }
    if (orden === 'comision_desc')
      list.sort(
        (a, b) =>
          (mapMetricas.get(b.id)?.comisionPendiente || 0) - (mapMetricas.get(a.id)?.comisionPendiente || 0)
      );
    else if (orden === 'balance_desc')
      list.sort(
        (a, b) =>
          (mapMetricas.get(b.id)?.balancePorEntregar || 0) - (mapMetricas.get(a.id)?.balancePorEntregar || 0)
      );
    else if (orden === 'jugado_desc')
      list.sort(
        (a, b) => (mapMetricas.get(b.id)?.totalJugado || 0) - (mapMetricas.get(a.id)?.totalJugado || 0)
      );
    else list.sort((a, b) => a.nombre.localeCompare(b.nombre));
    return list;
  }, [
    cajeros,
    vistaLista,
    qNombre,
    qUsuario,
    qTelefono,
    filtroRol,
    filtroEstado,
    filtroPctMin,
    filtroDiaCierre,
    soloAlertas,
    orden,
    mapMetricas,
  ]);

  const handlePagarComision = (c: Cajero) => {
    if (!esComisionable(c)) return;
    const met = mapMetricas.get(c.id);
    const maxPts = met?.comisionPendiente ?? 0;
    if (maxPts <= 0) {
      alert('Sin comisión pendiente calculada (jugado × % − pagado).');
      return;
    }
    const maxUsd = cajeros.find((x) => x.id === c.id);
    const adeudadaPts = (maxUsd?.comisionAcumulada || 0) - (maxUsd?.comisionPagada || 0);
    const cap = Math.min(maxPts, Math.max(adeudadaPts, maxPts));
    setCajeroPagando(c);
    setMetricasPagando(met || null);
    setMontoPago((cap / 100).toFixed(2));
    setMostrarModalPago(true);
  };

  const handleConfirmarPago = async () => {
    if (!cajeroPagando || !esComisionable(cajeroPagando)) return;
    const usd = parseFloat(montoPago);
    if (Number.isNaN(usd) || usd <= 0) return;
    const ptsPay = Math.round(usd * 100);
    const met = mapMetricas.get(cajeroPagando.id);
    const maxMet = met?.comisionPendiente ?? 0;
    const acum = cajeroPagando.comisionAcumulada || 0;
    const pag = cajeroPagando.comisionPagada || 0;
    const maxLegacy = Math.max(0, acum - pag);
    if (ptsPay > maxMet && ptsPay > maxLegacy) {
      alert('Monto superior a comisión pendiente.');
      return;
    }
    try {
      await pagarComisionCajero(cajeroPagando.id, usd, metodoPago, notaPago);
      setMostrarModalPago(false);
      setCajeroPagando(null);
      setMetricasPagando(null);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Error');
    }
  };

  const handleCrearOGuardar = async () => {
    const esNuevo = !cajeroEditando;
    const nombre = formCajero.nombre.trim();
    const usuario = formCajero.usuario.trim();

    if (!nombre) {
      alert('El nombre es obligatorio.');
      return;
    }
    if (!usuario) {
      alert('El usuario es obligatorio.');
      return;
    }
    if (esNuevo) {
      if (cajeros.some((c) => c.usuario.toLowerCase() === usuario.toLowerCase())) {
        alert('Ya existe un cajero con ese usuario. Elija otro.');
        return;
      }
      if (!formCajero.contraseña.trim()) {
        alert('La contraseña es obligatoria para un cajero nuevo.');
        return;
      }
      if (formCajero.contraseña.length < 6) {
        alert('La contraseña debe tener al menos 6 caracteres.');
        return;
      }
      if (formCajero.contraseña !== formCajero.confirmarContraseña) {
        alert('Las contraseñas no coinciden.');
        return;
      }
    } else if (formCajero.contraseña || formCajero.confirmarContraseña) {
      if (formCajero.contraseña.length < 6) {
        alert('La contraseña debe tener al menos 6 caracteres.');
        return;
      }
      if (formCajero.contraseña !== formCajero.confirmarContraseña) {
        alert('Las contraseñas no coinciden.');
        return;
      }
    }

    const base = {
      nombre,
      usuario,
      telefono: formCajero.telefono?.trim() || undefined,
      email: formCajero.email?.trim() || undefined,
      estado: formCajero.estado,
      rol: formCajero.rol,
      porcentajeComision: parseFloat(formCajero.porcentajeComision) || 0,
      diaCierreSemanal: formCajero.diaCierreSemanal,
      horaCorteLiquidacion: formCajero.horaCorteLiquidacion,
      tipoLiquidacion: 'semanal' as const,
      estadoLiquidacionConfig: 'activa' as const,
    };

    try {
      if (cajeroEditando) {
        await actualizarCajero(cajeroEditando.id, base);
        if (formCajero.contraseña.trim()) {
          const credencialesExistentes = localStorage.getItem('credenciales_cajeros');
          const credenciales = credencialesExistentes ? JSON.parse(credencialesExistentes) : {};
          credenciales[usuario] = {
            cajeroId: cajeroEditando.id,
            contraseñaHash: btoa(formCajero.contraseña),
          };
          localStorage.setItem('credenciales_cajeros', JSON.stringify(credenciales));
        }
      } else {
        const nuevoCajero = await crearCajero(base);
        const credencialesExistentes = localStorage.getItem('credenciales_cajeros');
        const credenciales = credencialesExistentes ? JSON.parse(credencialesExistentes) : {};
        credenciales[usuario] = {
          cajeroId: nuevoCajero.id,
          contraseñaHash: btoa(formCajero.contraseña),
        };
        localStorage.setItem('credenciales_cajeros', JSON.stringify(credenciales));
      }
      setMostrarModalCajero(false);
      setCajeroEditando(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error al guardar el cajero.';
      alert(msg);
    }
  };

  const semaforoVisual = (met: MetricasCajero | undefined, c: Cajero) => {
    if (!esComisionable(c)) return <span className="text-slate-400 text-xs">N/A</span>;
    if (!met) return null;
    const liqVenc = liquidaciones.some(
      (l) => l.cajeroId === c.id && l.estado === 'vencida'
    );
    const order = ['alerta', 'balance_alto', 'comision_alta', 'poca_actividad', 'al_dia'];
    const pri = order.find((o) => met.semaforos.includes(o as never)) || 'al_dia';
    const cfg: Record<string, { bg: string; label: string }> = {
      alerta: { bg: 'bg-red-500', label: 'Crítico' },
      balance_alto: { bg: 'bg-orange-500', label: 'Balance alto' },
      comision_alta: { bg: 'bg-amber-400', label: 'Com. pend.' },
      poca_actividad: { bg: 'bg-slate-400', label: 'Baja act.' },
      al_dia: { bg: 'bg-emerald-500', label: 'Al día' },
    };
    if (liqVenc) return <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-600" />Liq. venc.</span>;
    const x = cfg[pri];
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
        <span className={`w-2.5 h-2.5 rounded-full ${x.bg} ring-2 ring-white shadow-sm`} />
        {x.label}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50/80">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Header premium */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 border-b border-slate-200/80 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-1">
              Operaciones · Banca
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Gestión de Cajeros
            </h1>
            <p className="text-slate-600 mt-2 text-sm max-w-2xl">
              Cajeros operativos con comisión sobre jugadas. Admin/supervisor sin comisión no muestran pago.
              Use &quot;Usuarios operativos&quot; para ver todos los roles.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg bg-white border border-slate-200 p-0.5 shadow-sm">
              <button
                type="button"
                onClick={() => setVistaLista('solo_cajeros')}
                className={`px-3 py-2 text-xs font-semibold rounded-md transition ${
                  vistaLista === 'solo_cajeros'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                Solo cajeros
              </button>
              <button
                type="button"
                onClick={() => setVistaLista('todos_operativos')}
                className={`px-3 py-2 text-xs font-semibold rounded-md transition ${
                  vistaLista === 'todos_operativos'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                Usuarios operativos
              </button>
            </div>
            {tienePermiso('usuarios.crear') && (
              <button
                type="button"
                onClick={() => {
                  setCajeroEditando(null);
                  setFormCajero({
                    nombre: '',
                    usuario: '',
                    telefono: '',
                    email: '',
                    contraseña: '',
                    confirmarContraseña: '',
                    rol: 'cajero',
                    porcentajeComision: '5',
                    estado: 'activo',
                    diaCierreSemanal: 0,
                    horaCorteLiquidacion: '18:00',
                  });
                  setMostrarModalCajero(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 text-white px-4 py-2.5 text-sm font-semibold shadow hover:bg-slate-800"
              >
                + Nuevo cajero
              </button>
            )}
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-3">
          {[
            ['Total', String(kpis.total), 'slate'],
            ['Activos', String(kpis.activos), 'emerald'],
            ['Inactivos', String(kpis.inactivos), 'slate'],
            ['Ventas hoy', pts(kpis.ventasHoyPts), 'violet'],
            ['Com. pend.', pts(kpis.comisionPendienteTotal), 'amber'],
            ['Balance entreg.', pts(kpis.balanceTotal), 'blue'],
            ['Alertas', String(kpis.alertas), 'orange'],
            ['Liq. pend.', String(kpis.liqPend), 'cyan'],
            ['Liq. venc.', String(kpis.liqVenc), 'red'],
          ].map(([label, val, tone]) => (
            <div
              key={label}
              className={`rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm hover:shadow transition`}
            >
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</div>
              <div
                className={`text-lg font-bold mt-1 tabular-nums ${
                  tone === 'red'
                    ? 'text-red-700'
                    : tone === 'emerald'
                      ? 'text-emerald-700'
                      : 'text-slate-900'
                }`}
              >
                {val}
              </div>
            </div>
          ))}
        </div>

        {/* Filtros */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-bold uppercase text-slate-500 mb-3">Filtros avanzados</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Nombre"
              value={qNombre}
              onChange={(e) => setQNombre(e.target.value)}
            />
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Usuario"
              value={qUsuario}
              onChange={(e) => setQUsuario(e.target.value)}
            />
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Teléfono"
              value={qTelefono}
              onChange={(e) => setQTelefono(e.target.value)}
            />
            <select
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={filtroRol}
              onChange={(e) => setFiltroRol(e.target.value as typeof filtroRol)}
            >
              <option value="todos">Rol: todos</option>
              <option value="cajero">Cajero</option>
              <option value="supervisor">Supervisor</option>
              <option value="admin">Admin</option>
            </select>
            <select
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value as typeof filtroEstado)}
            >
              <option value="todos">Estado</option>
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
            </select>
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="% comisión mín."
              value={filtroPctMin}
              onChange={(e) => setFiltroPctMin(e.target.value)}
            />
            <select
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={filtroDiaCierre}
              onChange={(e) => setFiltroDiaCierre(e.target.value)}
            >
              <option value="">Día cierre</option>
              {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                <option key={d} value={String(d)}>
                  {nombreDia(d)}
                </option>
              ))}
            </select>
            <select
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm md:col-span-2"
              value={orden}
              onChange={(e) => setOrden(e.target.value as typeof orden)}
            >
              <option value="nombre">Orden: nombre</option>
              <option value="comision_desc">Mayor comisión pendiente</option>
              <option value="balance_desc">Mayor balance por entregar</option>
              <option value="jugado_desc">Mayor volumen jugado</option>
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-700 md:col-span-2">
              <input type="checkbox" checked={soloAlertas} onChange={(e) => setSoloAlertas(e.target.checked)} />
              Solo con alertas
            </label>
          </div>
        </div>

        {/* Tabla profesional: clic en fila abre perfil */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          {filtrados.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">Sin resultados.</div>
          ) : (
            <div className="overflow-x-auto max-h-[70vh]">
              <table className="w-full border-collapse text-xs min-w-[1200px]">
                <thead className="sticky top-0 z-10 bg-slate-800 text-slate-100 shadow-sm">
                  <tr>
                    <th className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Nombre</th>
                    <th className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Usuario</th>
                    <th className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Teléfono</th>
                    <th className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Rol</th>
                    <th className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Estado</th>
                    <th className="px-3 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider">% com.</th>
                    <th className="px-3 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Recargado</th>
                    <th className="px-3 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Jugado</th>
                    <th className="px-3 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Premios</th>
                    <th className="px-3 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Com. gen.</th>
                    <th className="px-3 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Com. pag.</th>
                    <th className="px-3 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Com. pend.</th>
                    <th className="px-3 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Balance</th>
                    <th className="px-3 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider">Tickets</th>
                    <th className="px-3 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider">Jug.</th>
                    <th className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Cierre</th>
                    <th className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Próx. liq.</th>
                    <th className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Alertas</th>
                    <th className="px-3 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider sticky right-0 bg-slate-800">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filtrados.map((c) => {
                    const met = mapMetricas.get(c.id);
                    const com = esComisionable(c);
                    const dia = c.diaCierreSemanal ?? 0;
                    const hora = c.horaCorteLiquidacion ?? '18:00';
                    const prox = proximoCierre(dia, hora);
                    return (
                      <tr
                        key={c.id}
                        onClick={() => navigate(`/admin/usuarios/cajeros/${c.id}`)}
                        className="hover:bg-slate-50/95 cursor-pointer align-top transition-colors"
                      >
                        <td className="px-3 py-2 font-semibold text-slate-900 whitespace-nowrap">{c.nombre}</td>
                        <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{c.usuario}</td>
                        <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{c.telefono ?? '—'}</td>
                        <td className="px-3 py-2">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                            {c.rol}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              c.estado === 'activo'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {c.estado}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-800">{c.porcentajeComision}%</td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-800">
                          {com ? pts(met?.totalRecargado || 0) : '—'}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-800">{com ? pts(met?.totalJugado || 0) : '—'}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-violet-700">
                          {com ? pts(met?.premiosPagados || 0) : '—'}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-amber-800">
                          {com ? pts(met?.comisionGenerada || 0) : '—'}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-emerald-700">
                          {com ? pts(met?.comisionPagada || 0) : '—'}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums font-semibold text-orange-700">
                          {com ? pts(met?.comisionPendiente || 0) : '—'}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium text-slate-800">
                          {com ? pts(met?.balancePorEntregar || 0) : '—'}
                        </td>
                        <td className="px-3 py-2 text-center tabular-nums text-slate-700">{com ? met?.ticketsVendidos ?? 0 : '—'}</td>
                        <td className="px-3 py-2 text-center tabular-nums text-slate-700">{com ? met?.jugadoresAsociados ?? 0 : '—'}</td>
                        <td className="px-3 py-2 whitespace-nowrap text-slate-600 text-[11px]">
                          {nombreDia(dia)} {hora}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-slate-600 text-[10px]">
                          {prox.toLocaleString('es-DO', { dateStyle: 'short', timeStyle: 'short' })}
                        </td>
                        <td className="px-3 py-2">{semaforoVisual(met, c)}</td>
                        <td className="px-2 py-2 sticky right-0 bg-white hover:bg-slate-50/95 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.08)]" onClick={(e) => e.stopPropagation()}>
                          <div className="relative flex justify-end">
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setAccionesAbiertas(accionesAbiertas === c.id ? null : c.id); }}
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 hover:border-slate-300 transition-colors"
                              aria-label="Abrir menú"
                            >
                              <span className="font-bold text-slate-500">⋮</span>
                            </button>
                            {accionesAbiertas === c.id && (
                              <div className="absolute right-0 top-full z-20 mt-1 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl">
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-none"
                                  onClick={(e) => { e.stopPropagation(); navigate(`/admin/usuarios/cajeros/${c.id}`); setAccionesAbiertas(null); }}
                                >
                                  Ver perfil
                                </button>
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCajeroEditando(c);
                                    setFormCajero({
                                      nombre: c.nombre,
                                      usuario: c.usuario,
                                      telefono: c.telefono || '',
                                      email: c.email || '',
                                      contraseña: '',
                                      confirmarContraseña: '',
                                      rol: c.rol,
                                      porcentajeComision: String(c.porcentajeComision),
                                      estado: c.estado,
                                      diaCierreSemanal: c.diaCierreSemanal ?? 0,
                                      horaCorteLiquidacion: c.horaCorteLiquidacion ?? '18:00',
                                    });
                                    setMostrarModalCajero(true);
                                    setAccionesAbiertas(null);
                                  }}
                                >
                                  Editar
                                </button>
                                {com &&
                                  (met?.comisionPendiente || 0) > 0 &&
                                  tienePermiso('financiero.conciliar') && (
                                    <button
                                      type="button"
                                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handlePagarComision(c);
                                        setAccionesAbiertas(null);
                                      }}
                                    >
                                      Pagar comisión
                                    </button>
                                  )}
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                                  onClick={(e) => { e.stopPropagation(); navigate(`/admin/usuarios/jugadores?cajero=${encodeURIComponent(c.id)}`); setAccionesAbiertas(null); }}
                                >
                                  Ver jugadores
                                </button>
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                                  onClick={(e) => { e.stopPropagation(); navigate(`/admin/tickets?cajero=${c.id}`); setAccionesAbiertas(null); }}
                                >
                                  Ver tickets
                                </button>
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                                  onClick={(e) => { e.stopPropagation(); navigate(`/admin/financiero`); setAccionesAbiertas(null); }}
                                >
                                  Liquidaciones
                                </button>
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                                  onClick={(e) => { e.stopPropagation(); navigate(`/admin/auditoria`); setAccionesAbiertas(null); }}
                                >
                                  Auditoría
                                </button>
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 border-t border-slate-100 mt-1 pt-2"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    actualizarCajero(c.id, {
                                      estado: c.estado === 'activo' ? 'inactivo' : 'activo',
                                    });
                                    setAccionesAbiertas(null);
                                  }}
                                >
                                  {c.estado === 'activo' ? 'Suspender' : 'Activar'}
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal pago */}
      {mostrarModalPago && cajeroPagando && esComisionable(cajeroPagando) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <h2 className="text-lg font-bold text-slate-900">Pagar comisión</h2>
            <p className="text-sm text-slate-600 mt-1">{cajeroPagando.nombre}</p>
            <p className="text-xs text-slate-500 mt-2">
              Comisión pendiente (jugado × % − pagado):{' '}
              <strong>{pts(metricasPagando?.comisionPendiente || 0)}</strong>
            </p>
            <div className="mt-4 space-y-3">
              <input
                type="number"
                step="0.01"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
                value={montoPago}
                onChange={(e) => setMontoPago(e.target.value)}
              />
              <select
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value as typeof metodoPago)}
              >
                <option value="efectivo">Efectivo</option>
                <option value="transferencia">Transferencia</option>
                <option value="cheque">Cheque</option>
                <option value="otro">Otro</option>
              </select>
              <textarea
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="Nota (auditoría)"
                value={notaPago}
                onChange={(e) => setNotaPago(e.target.value)}
                rows={2}
              />
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                className="flex-1 rounded-lg border border-slate-200 py-2 text-sm font-semibold"
                onClick={() => setMostrarModalPago(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="flex-1 rounded-lg bg-slate-900 py-2 text-sm font-semibold text-white"
                onClick={handleConfirmarPago}
              >
                Registrar pago
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal crear/editar */}
      {mostrarModalCajero && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl my-8">
            <h2 className="text-lg font-bold">{cajeroEditando ? 'Editar' : 'Nuevo'} cajero</h2>
            <div className="mt-4 grid gap-3 text-sm">
              <input
                className="rounded-lg border px-3 py-2"
                placeholder="Nombre"
                value={formCajero.nombre}
                onChange={(e) => setFormCajero({ ...formCajero, nombre: e.target.value })}
              />
              <input
                className="rounded-lg border px-3 py-2"
                placeholder="Usuario"
                value={formCajero.usuario}
                onChange={(e) => setFormCajero({ ...formCajero, usuario: e.target.value })}
                disabled={!!cajeroEditando}
              />
              <input
                className="rounded-lg border px-3 py-2"
                placeholder="Teléfono"
                value={formCajero.telefono}
                onChange={(e) => setFormCajero({ ...formCajero, telefono: e.target.value })}
              />
              {!cajeroEditando ? (
                <>
                  <input
                    type="password"
                    className="rounded-lg border px-3 py-2"
                    placeholder="Contraseña *"
                    value={formCajero.contraseña}
                    onChange={(e) => setFormCajero({ ...formCajero, contraseña: e.target.value })}
                    minLength={6}
                  />
                  <input
                    type="password"
                    className="rounded-lg border px-3 py-2"
                    placeholder="Confirmar contraseña *"
                    value={formCajero.confirmarContraseña}
                    onChange={(e) => setFormCajero({ ...formCajero, confirmarContraseña: e.target.value })}
                    minLength={6}
                  />
                </>
              ) : (
                <>
                  <input
                    type="password"
                    className="rounded-lg border px-3 py-2"
                    placeholder="Nueva contraseña (opcional)"
                    value={formCajero.contraseña}
                    onChange={(e) => setFormCajero({ ...formCajero, contraseña: e.target.value })}
                    minLength={6}
                  />
                  <input
                    type="password"
                    className="rounded-lg border px-3 py-2"
                    placeholder="Confirmar nueva contraseña"
                    value={formCajero.confirmarContraseña}
                    onChange={(e) => setFormCajero({ ...formCajero, confirmarContraseña: e.target.value })}
                    minLength={6}
                  />
                </>
              )}
              <select
                className="rounded-lg border px-3 py-2"
                value={formCajero.rol}
                onChange={(e) => setFormCajero({ ...formCajero, rol: e.target.value as Cajero['rol'] })}
              >
                <option value="cajero">Cajero</option>
                <option value="supervisor">Supervisor</option>
                <option value="admin">Admin (sin comisión operativa)</option>
              </select>
              <input
                type="number"
                className="rounded-lg border px-3 py-2"
                placeholder="% comisión"
                value={formCajero.porcentajeComision}
                onChange={(e) => setFormCajero({ ...formCajero, porcentajeComision: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="rounded-lg border px-3 py-2"
                  value={formCajero.diaCierreSemanal}
                  onChange={(e) =>
                    setFormCajero({ ...formCajero, diaCierreSemanal: parseInt(e.target.value, 10) })
                  }
                >
                  {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                    <option key={d} value={d}>
                      Cierre: {nombreDia(d)}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  className="rounded-lg border px-3 py-2"
                  value={formCajero.horaCorteLiquidacion}
                  onChange={(e) => setFormCajero({ ...formCajero, horaCorteLiquidacion: e.target.value })}
                />
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formCajero.estado === 'activo'}
                  onChange={(e) =>
                    setFormCajero({ ...formCajero, estado: e.target.checked ? 'activo' : 'inactivo' })
                  }
                />
                Activo
              </label>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                className="flex-1 rounded-lg border py-2"
                onClick={() => setMostrarModalCajero(false)}
              >
                Cancelar
              </button>
              <button type="button" className="flex-1 rounded-lg bg-slate-900 py-2 text-white" onClick={handleCrearOGuardar}>
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
