import { Lotería, Sorteo, TipoApuestaConfig } from '../types';

const hoy = () => new Date().toISOString().split('T')[0];

/** Catálogo por defecto: loterías que se venden en la app */
export const mockLoterias: Lotería[] = [
  { id: 'lot-primera', nombre: 'La Primera', color: '#0D9488', activa: true },
  { id: 'lot-suerte', nombre: 'La Suerte Dominicana', color: '#CA8A04', activa: true },
  { id: 'lot-real', nombre: 'Lotería Real', color: '#2563EB', activa: true },
  { id: 'lot-lotedom', nombre: 'LoteDom', color: '#7C3AED', activa: true },
  { id: 'lot-nacional', nombre: 'Lotería Nacional', color: '#DC2626', activa: true },
  { id: 'lot-loteka', nombre: 'Loteka', color: '#EA580C', activa: true },
  { id: 'lot-leidsa', nombre: 'Leidsa', color: '#059669', activa: true },
  { id: 'lot-anguila', nombre: 'Anguila Lottery', color: '#0891B2', activa: true },
  { id: 'lot-king', nombre: 'King Lottery', color: '#BE185D', activa: true },
  { id: 'lot-florida', nombre: 'Florida', color: '#E11D48', activa: true },
  { id: 'lot-ny', nombre: 'New York', color: '#4F46E5', activa: true },
];

/** Sorteos por lotería (horarios que pediste). diasActivo: 0=dom … 6=sáb */
export const mockSorteos: Sorteo[] = [
  // La Primera — 12:00 pm, 8:00 pm
  { id: 's-prim-1', loteriaId: 'lot-primera', nombre: '12:00 pm', hora: '12:00', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  { id: 's-prim-2', loteriaId: 'lot-primera', nombre: '8:00 pm', hora: '20:00', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  // La Suerte — 12:30 pm, 6:00 pm
  { id: 's-sue-1', loteriaId: 'lot-suerte', nombre: '12:30 pm', hora: '12:30', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  { id: 's-sue-2', loteriaId: 'lot-suerte', nombre: '6:00 pm', hora: '18:00', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  // Lotería Real — 12:55 pm
  { id: 's-real-1', loteriaId: 'lot-real', nombre: '12:55 pm', hora: '12:55', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  // LoteDom — 1:55 pm
  { id: 's-ldom-1', loteriaId: 'lot-lotedom', nombre: '1:55 pm', hora: '13:55', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  // Nacional — 2:30 pm siempre; 9:00 pm (lun–sáb); 6:00 pm domingo (en lugar del nocturno)
  { id: 's-nac-1', loteriaId: 'lot-nacional', nombre: '2:30 pm', hora: '14:30', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  { id: 's-nac-2', loteriaId: 'lot-nacional', nombre: '9:00 pm', hora: '21:00', fecha: hoy(), activo: true, cierreAntesMinutos: 10, diasActivo: [1, 2, 3, 4, 5, 6] },
  { id: 's-nac-3', loteriaId: 'lot-nacional', nombre: '6:00 pm (domingo)', hora: '18:00', fecha: hoy(), activo: true, cierreAntesMinutos: 10, diasActivo: [0] },
  // Loteka — 7:55 pm
  { id: 's-ltk-1', loteriaId: 'lot-loteka', nombre: '7:55 pm', hora: '19:55', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  // Leidsa — 8:55 pm; domingo 3:55 pm
  {
    id: 's-lei-1',
    loteriaId: 'lot-leidsa',
    nombre: '8:55 pm (dom. 3:55 pm)',
    hora: '20:55',
    horaDomingo: '15:55',
    fecha: hoy(),
    activo: true,
    cierreAntesMinutos: 10,
  },
  // Anguila — 10 am, 1 pm, 6 pm, 9 pm
  { id: 's-ang-1', loteriaId: 'lot-anguila', nombre: '10:00 am', hora: '10:00', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  { id: 's-ang-2', loteriaId: 'lot-anguila', nombre: '1:00 pm', hora: '13:00', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  { id: 's-ang-3', loteriaId: 'lot-anguila', nombre: '6:00 pm', hora: '18:00', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  { id: 's-ang-4', loteriaId: 'lot-anguila', nombre: '9:00 pm', hora: '21:00', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  // King — 12:30 am (madrugada), 7:30 pm
  { id: 's-king-1', loteriaId: 'lot-king', nombre: '12:30 am', hora: '00:30', fecha: hoy(), activo: true, cierreAntesMinutos: 15 },
  { id: 's-king-2', loteriaId: 'lot-king', nombre: '7:30 pm', hora: '19:30', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  // Florida — 1:30 pm, 9:50 pm
  { id: 's-fl-1', loteriaId: 'lot-florida', nombre: '1:30 pm', hora: '13:30', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  { id: 's-fl-2', loteriaId: 'lot-florida', nombre: '9:50 pm', hora: '21:50', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  // New York — 2:30 pm, 10:30 pm
  { id: 's-ny-1', loteriaId: 'lot-ny', nombre: '2:30 pm', hora: '14:30', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
  { id: 's-ny-2', loteriaId: 'lot-ny', nombre: '10:30 pm', hora: '22:30', fecha: hoy(), activo: true, cierreAntesMinutos: 10 },
];

export const CATALOGO_LOTERIAS_VERSION = '2';

const LS_LOTERIAS = 'admin_loterias';
const LS_SORTEOS = 'admin_sorteos';
const LS_VERSION = 'admin_loterias_catalogo_version';

export function leerLoteriasSorteos(): { loterias: Lotería[]; sorteos: Sorteo[] } {
  try {
    const v = localStorage.getItem(LS_VERSION);
    const lj = localStorage.getItem(LS_LOTERIAS);
    const sj = localStorage.getItem(LS_SORTEOS);
    if (v === CATALOGO_LOTERIAS_VERSION && lj && sj) {
      const loterias = JSON.parse(lj) as Lotería[];
      const sorteos = JSON.parse(sj) as Sorteo[];
      if (Array.isArray(loterias) && Array.isArray(sorteos) && loterias.length) {
        return { loterias, sorteos };
      }
    }
  } catch {
    /* usar default */
  }
  guardarLoteriasSorteos(mockLoterias, mockSorteos);
  return { loterias: mockLoterias, sorteos: mockSorteos };
}

export function guardarLoteriasSorteos(loterias: Lotería[], sorteos: Sorteo[]) {
  localStorage.setItem(LS_VERSION, CATALOGO_LOTERIAS_VERSION);
  localStorage.setItem(LS_LOTERIAS, JSON.stringify(loterias));
  localStorage.setItem(LS_SORTEOS, JSON.stringify(sorteos));
  window.dispatchEvent(new Event('loteria-catalogo-actualizado'));
}

export const tiposApuestaConfig: TipoApuestaConfig[] = [
  {
    tipo: 'quiniela',
    nombre: 'Quiniela',
    cantidadNumeros: 1,
    largoNumero: 2,
    montoMinimo: 10,
    montoMaximo: 10000,
  },
  {
    tipo: 'pale',
    nombre: 'Palé',
    cantidadNumeros: 2,
    largoNumero: 2,
    montoMinimo: 10,
    montoMaximo: 10000,
  },
  {
    tipo: 'tripleta',
    nombre: 'Tripleta',
    cantidadNumeros: 3,
    largoNumero: 2,
    montoMinimo: 10,
    montoMaximo: 10000,
  },
  {
    tipo: 'superpale',
    nombre: 'Super Palé',
    cantidadNumeros: 2,
    largoNumero: 2,
    montoMinimo: 10,
    montoMaximo: 10000,
  },
];
