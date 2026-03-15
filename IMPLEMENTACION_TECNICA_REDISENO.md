# IMPLEMENTACIÓN TÉCNICA: Rediseño Panel Admin
## Código y Especificaciones Detalladas

---

## 1. CONFIGURACIÓN INICIAL

### 1.1 Stack Tecnológico

```json
{
  "dependencies": {
    "next": "^14.0.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "typescript": "^5.2.0",
    "tailwindcss": "^3.3.0",
    "@tanstack/react-table": "^8.10.0",
    "recharts": "^2.10.0",
    "zustand": "^4.4.0",
    "react-hook-form": "^7.48.0",
    "zod": "^3.22.0",
    "date-fns": "^2.30.0",
    "clsx": "^2.0.0",
    "tailwind-merge": "^2.0.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/react": "^18.2.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0"
  }
}
```

### 1.2 Configuración de Tailwind

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        success: {
          DEFAULT: 'hsl(142, 76%, 36%)',
          foreground: 'hsl(142, 76%, 96%)',
        },
        warning: {
          DEFAULT: 'hsl(38, 92%, 50%)',
          foreground: 'hsl(38, 92%, 96%)',
        },
        danger: {
          DEFAULT: 'hsl(0, 84%, 60%)',
          foreground: 'hsl(0, 84%, 96%)',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [],
}
export default config
```

---

## 2. TIPOS Y INTERFACES

### 2.1 Tipos Base

```typescript
// src/lib/types/cajero.ts
export interface Cajero {
  id: string
  nombre: string
  usuario: string
  telefono?: string
  email?: string
  rol: 'cajero' | 'supervisor' | 'admin'
  estado: 'activo' | 'inactivo' | 'suspendido' | 'bloqueado'
  porcentajeComision: number
  comisionAcumulada: number // en puntos (centavos)
  comisionPagada: number
  fechaCreacion: string
  ultimoAcceso?: string
  bancaId?: string
}

export interface EstadisticasCajero {
  cajero: Cajero
  jugadoresAsociados: number
  ticketsHoy: number
  ticketsSemana: number
  ticketsMes: number
  vendidoHoy: number
  vendidoSemana: number
  vendidoMes: number
  premiosPagados: number
  comisionPendiente: number
  balanceEntregar: number
  alertas: AlertaCajero[]
}

export interface AlertaCajero {
  id: string
  tipo: 'balance_alto' | 'comision_pendiente' | 'sin_actividad' | 'riesgo'
  severidad: 'baja' | 'media' | 'alta'
  mensaje: string
  fecha: string
}

export interface PagoComision {
  id: string
  cajeroId: string
  monto: number
  metodoPago: 'efectivo' | 'transferencia' | 'cheque' | 'otro'
  fecha: string
  referencia?: string
  observacion?: string
  usuarioAutoriza: string
  estado: 'pendiente' | 'completado' | 'cancelado'
}
```

### 2.2 Tipos de Auditoría

```typescript
// src/lib/types/auditoria.ts
export type ModuloAuditoria = 
  | 'jugadores' 
  | 'cajeros' 
  | 'tickets' 
  | 'financiero' 
  | 'configuracion'
  | 'autenticacion'

export type AccionAuditoria =
  | 'crear' 
  | 'editar' 
  | 'eliminar' 
  | 'bloquear' 
  | 'desbloquear'
  | 'pagar' 
  | 'anular' 
  | 'validar' 
  | 'ajustar'
  | 'configurar'

export interface EventoAuditoria {
  id: string
  timestamp: string
  usuarioId: string
  usuarioNombre: string
  usuarioRol: string
  modulo: ModuloAuditoria
  accion: AccionAuditoria
  entidadTipo: string
  entidadId: string
  entidadNombre?: string
  detalles?: Record<string, any>
  antes?: Record<string, any>
  despues?: Record<string, any>
  monto?: number
  ipAddress?: string
  userAgent?: string
  resultado: 'exitoso' | 'fallido'
  mensajeError?: string
  observacion?: string
}
```

---

## 3. COMPONENTES REUTILIZABLES

### 3.1 KPICard Component

```typescript
// src/components/admin/KPICard.tsx
import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown } from 'lucide-react'

interface KPICardProps {
  titulo: string
  valor: string | number
  cambio?: {
    porcentaje: number
    tendencia: 'up' | 'down'
    comparacion: string
  }
  icono?: React.ReactNode
  color?: 'green' | 'blue' | 'purple' | 'orange' | 'red'
  onClick?: () => void
}

export function KPICard({
  titulo,
  valor,
  cambio,
  icono,
  color = 'blue',
  onClick,
}: KPICardProps) {
  const colorClasses = {
    green: 'bg-green-50 border-green-200 text-green-900',
    blue: 'bg-blue-50 border-blue-200 text-blue-900',
    purple: 'bg-purple-50 border-purple-200 text-purple-900',
    orange: 'bg-orange-50 border-orange-200 text-orange-900',
    red: 'bg-red-50 border-red-200 text-red-900',
  }

  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-lg border p-4 transition-all',
        colorClasses[color],
        onClick && 'cursor-pointer hover:shadow-md'
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium opacity-80">{titulo}</p>
          <p className="mt-1 text-2xl font-bold">{valor}</p>
          {cambio && (
            <div className="mt-2 flex items-center gap-1 text-xs">
              {cambio.tendencia === 'up' ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              <span
                className={cn(
                  cambio.tendencia === 'up' ? 'text-green-700' : 'text-red-700'
                )}
              >
                {Math.abs(cambio.porcentaje)}%
              </span>
              <span className="opacity-60">vs {cambio.comparacion}</span>
            </div>
          )}
        </div>
        {icono && <div className="ml-4 opacity-60">{icono}</div>}
      </div>
    </div>
  )
}
```

### 3.2 StatusBadge Component

```typescript
// src/components/admin/StatusBadge.tsx
import { cn } from '@/lib/utils'

interface StatusBadgeProps {
  estado: string
  variante?: 'default' | 'outline' | 'solid'
  size?: 'sm' | 'md' | 'lg'
}

const estadoConfig: Record<string, { color: string; label: string }> = {
  activo: { color: 'bg-green-100 text-green-800', label: 'Activo' },
  inactivo: { color: 'bg-gray-100 text-gray-800', label: 'Inactivo' },
  suspendido: { color: 'bg-yellow-100 text-yellow-800', label: 'Suspendido' },
  bloqueado: { color: 'bg-red-100 text-red-800', label: 'Bloqueado' },
  pendiente: { color: 'bg-blue-100 text-blue-800', label: 'Pendiente' },
  ganador: { color: 'bg-green-100 text-green-800', label: 'Ganador' },
  perdedor: { color: 'bg-gray-100 text-gray-800', label: 'Perdedor' },
  cancelado: { color: 'bg-red-100 text-red-800', label: 'Cancelado' },
}

export function StatusBadge({
  estado,
  variante = 'default',
  size = 'sm',
}: StatusBadgeProps) {
  const config = estadoConfig[estado.toLowerCase()] || {
    color: 'bg-gray-100 text-gray-800',
    label: estado,
  }

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-sm',
    lg: 'px-3 py-1.5 text-base',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium',
        config.color,
        sizeClasses[size]
      )}
    >
      {config.label}
    </span>
  )
}
```

### 3.3 DataTable Component (Usando TanStack Table)

```typescript
// src/components/admin/DataTable.tsx
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  ColumnDef,
} from '@tanstack/react-table'

interface DataTableProps<TData> {
  data: TData[]
  columns: ColumnDef<TData>[]
  frozenColumns?: number
}

export function DataTable<TData>({
  data,
  columns,
  frozenColumns = 0,
}: DataTableProps<TData>) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  })

  return (
    <div className="rounded-md border">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b bg-muted/50">
                {headerGroup.headers.map((header, index) => {
                  const isFrozen = index < frozenColumns
                  return (
                    <th
                      key={header.id}
                      className={cn(
                        'h-12 px-4 text-left align-middle font-medium text-muted-foreground',
                        isFrozen && 'sticky left-0 z-10 bg-muted/50'
                      )}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b transition-colors hover:bg-muted/50"
                >
                  {row.getVisibleCells().map((cell, index) => {
                    const isFrozen = index < frozenColumns
                    return (
                      <td
                        key={cell.id}
                        className={cn(
                          'p-4 align-middle',
                          isFrozen && 'sticky left-0 z-10 bg-background'
                        )}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  No hay resultados
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {/* Paginación */}
      <div className="flex items-center justify-end space-x-2 border-t p-4">
        <button
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
          className="rounded border px-2 py-1"
        >
          Anterior
        </button>
        <span className="text-sm text-muted-foreground">
          Página {table.getState().pagination.pageIndex + 1} de{' '}
          {table.getPageCount()}
        </span>
        <button
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
          className="rounded border px-2 py-1"
        >
          Siguiente
        </button>
      </div>
    </div>
  )
}
```

---

## 4. PÁGINA: CAJEROS REDISEÑADA

### 4.1 Estructura de la Página

```typescript
// src/app/(admin)/cajeros/page.tsx
'use client'

import { useState, useMemo } from 'react'
import { useCajeros } from '@/lib/hooks/useCajeros'
import { KPICard } from '@/components/admin/KPICard'
import { DataTable } from '@/components/admin/DataTable'
import { columnsCajeros } from './columns'
import { FiltrosCajeros } from './FiltrosCajeros'
import { PagarComisionModal } from './PagarComisionModal'

export default function CajerosPage() {
  const { cajeros, estadisticas, isLoading } = useCajeros()
  const [filtros, setFiltros] = useState<FiltrosCajeros>({
    estado: 'todos',
    rol: 'todos',
    busqueda: '',
  })
  const [cajeroSeleccionado, setCajeroSeleccionado] = useState<string | null>(null)

  const cajerosFiltrados = useMemo(() => {
    return cajeros.filter((cajero) => {
      if (filtros.estado !== 'todos' && cajero.estado !== filtros.estado) {
        return false
      }
      if (filtros.rol !== 'todos' && cajero.rol !== filtros.rol) {
        return false
      }
      if (
        filtros.busqueda &&
        !cajero.nombre.toLowerCase().includes(filtros.busqueda.toLowerCase()) &&
        !cajero.usuario.toLowerCase().includes(filtros.busqueda.toLowerCase())
      ) {
        return false
      }
      return true
    })
  }, [cajeros, filtros])

  if (isLoading) {
    return <div>Cargando...</div>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Gestión de Cajeros</h1>
          <p className="text-muted-foreground">
            Administra cajeros, comisiones y balances
          </p>
        </div>
        <button className="btn-primary">Crear Cajero</button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
        <KPICard
          titulo="Total Cajeros"
          valor={estadisticas.total}
          color="blue"
        />
        <KPICard
          titulo="Cajeros Activos"
          valor={estadisticas.activos}
          color="green"
        />
        <KPICard
          titulo="Ventas Hoy"
          valor={`$${(estadisticas.ventasHoy / 100).toFixed(2)}`}
          cambio={{
            porcentaje: 12.5,
            tendencia: 'up',
            comparacion: 'ayer',
          }}
          color="purple"
        />
        <KPICard
          titulo="Comisiones Pendientes"
          valor={`$${(estadisticas.comisionesPendientes / 100).toFixed(2)}`}
          color="orange"
        />
        <KPICard
          titulo="Cajeros con Alertas"
          valor={estadisticas.conAlertas}
          color="red"
        />
        <KPICard
          titulo="Top Cajero"
          valor={estadisticas.topCajero?.nombre || 'N/A'}
          color="blue"
        />
      </div>

      {/* Filtros */}
      <FiltrosCajeros filtros={filtros} onChange={setFiltros} />

      {/* Tabla */}
      <DataTable
        data={cajerosFiltrados}
        columns={columnsCajeros}
        frozenColumns={2}
      />

      {/* Modal de Pago */}
      {cajeroSeleccionado && (
        <PagarComisionModal
          cajeroId={cajeroSeleccionado}
          onClose={() => setCajeroSeleccionado(null)}
        />
      )}
    </div>
  )
}
```

### 4.2 Columnas de la Tabla

```typescript
// src/app/(admin)/cajeros/columns.tsx
import { ColumnDef } from '@tanstack/react-table'
import { Cajero } from '@/lib/types/cajero'
import { StatusBadge } from '@/components/admin/StatusBadge'
import { RiskIndicator } from '@/components/admin/RiskIndicator'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu'

export const columnsCajeros: ColumnDef<Cajero>[] = [
  {
    accessorKey: 'estado',
    header: 'Estado',
    cell: ({ row }) => <StatusBadge estado={row.original.estado} />,
  },
  {
    accessorKey: 'nombre',
    header: 'Nombre',
    cell: ({ row }) => (
      <div>
        <div className="font-medium">{row.original.nombre}</div>
        {row.original.telefono && (
          <div className="text-sm text-muted-foreground">
            {row.original.telefono}
          </div>
        )}
      </div>
    ),
  },
  {
    accessorKey: 'usuario',
    header: 'Usuario',
  },
  {
    accessorKey: 'rol',
    header: 'Rol',
    cell: ({ row }) => (
      <span className="capitalize">{row.original.rol}</span>
    ),
  },
  {
    accessorKey: 'porcentajeComision',
    header: 'Comisión %',
    cell: ({ row }) => `${row.original.porcentajeComision}%`,
  },
  {
    id: 'comisionPendiente',
    header: 'Comisión Pendiente',
    cell: ({ row }) => {
      const pendiente =
        row.original.comisionAcumulada - row.original.comisionPagada
      return `$${(pendiente / 100).toFixed(2)}`
    },
  },
  {
    id: 'acciones',
    header: 'Acciones',
    cell: ({ row }) => (
      <DropdownMenu>
        <DropdownMenuContent>
          <DropdownMenuItem>Ver Perfil</DropdownMenuItem>
          <DropdownMenuItem>Editar</DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              // Abrir modal de pago
            }}
          >
            Pagar Comisión
          </DropdownMenuItem>
          <DropdownMenuItem>Ver Auditoría</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
]
```

---

## 5. MODAL: PAGAR COMISIÓN

```typescript
// src/app/(admin)/cajeros/PagarComisionModal.tsx
'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'

const schemaPago = z.object({
  monto: z.number().min(0.01).max(1000000),
  metodoPago: z.enum(['efectivo', 'transferencia', 'cheque', 'otro']),
  fecha: z.string(),
  referencia: z.string().optional(),
  observacion: z.string().optional(),
})

export function PagarComisionModal({
  cajeroId,
  onClose,
}: {
  cajeroId: string
  onClose: () => void
}) {
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    resolver: zodResolver(schemaPago),
    defaultValues: {
      fecha: new Date().toISOString().split('T')[0],
      metodoPago: 'efectivo',
    },
  })

  const monto = watch('monto')
  const comisionPendiente = 635000 // Obtener del contexto

  const onSubmit = async (data: z.infer<typeof schemaPago>) => {
    if (data.monto * 100 > comisionPendiente) {
      alert('El monto excede la comisión pendiente')
      return
    }

    // Llamar a API para procesar pago
    // Registrar en auditoría
    // Actualizar estado
    onClose()
  }

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Pagar Comisión</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Resumen */}
          <div className="rounded-lg border p-4 bg-muted/50">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Comisión Acumulada:</span>
                <span className="font-medium">
                  ${(comisionPendiente / 100).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Comisión Pagada:</span>
                <span className="font-medium">$2,100.00</span>
              </div>
              <div className="flex justify-between border-t pt-2 font-semibold">
                <span>Comisión Pendiente:</span>
                <span>${(comisionPendiente / 100).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Formulario */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="text-sm font-medium">Monto a Pagar (USD)</label>
              <div className="mt-1 flex gap-2">
                <Input
                  type="number"
                  step="0.01"
                  {...register('monto', { valueAsNumber: true })}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    // Establecer monto completo
                  }}
                >
                  Pagar Todo
                </Button>
              </div>
              {errors.monto && (
                <p className="text-sm text-red-500">{errors.monto.message}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium">Método de Pago</label>
              <Select {...register('metodoPago')}>
                <option value="efectivo">Efectivo</option>
                <option value="transferencia">Transferencia</option>
                <option value="cheque">Cheque</option>
                <option value="otro">Otro</option>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Fecha de Pago</label>
              <Input type="date" {...register('fecha')} />
            </div>

            <div>
              <label className="text-sm font-medium">
                Referencia / Comprobante
              </label>
              <Input {...register('referencia')} placeholder="Opcional" />
            </div>

            <div>
              <label className="text-sm font-medium">Observación</label>
              <textarea
                {...register('observacion')}
                className="w-full rounded border p-2"
                rows={3}
                placeholder="Opcional"
              />
            </div>

            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit">Confirmar Pago</Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
```

---

## 6. HOOK: useCajeros

```typescript
// src/lib/hooks/useCajeros.ts
import { useState, useEffect } from 'react'
import { Cajero, EstadisticasCajero } from '@/lib/types/cajero'

export function useCajeros() {
  const [cajeros, setCajeros] = useState<Cajero[]>([])
  const [estadisticas, setEstadisticas] = useState({
    total: 0,
    activos: 0,
    ventasHoy: 0,
    comisionesPendientes: 0,
    conAlertas: 0,
    topCajero: null as { nombre: string; ventas: number } | null,
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Cargar cajeros desde API o contexto
    const cargarCajeros = async () => {
      setIsLoading(true)
      try {
        // Lógica de carga
        // Calcular estadísticas
        setEstadisticas({
          total: cajeros.length,
          activos: cajeros.filter((c) => c.estado === 'activo').length,
          ventasHoy: 4523000, // Calcular desde tickets
          comisionesPendientes: 635000, // Calcular
          conAlertas: 3, // Calcular
          topCajero: { nombre: 'Luis Pérez', ventas: 523000 },
        })
      } finally {
        setIsLoading(false)
      }
    }

    cargarCajeros()
  }, [])

  return {
    cajeros,
    estadisticas,
    isLoading,
  }
}
```

---

## 7. UTILIDADES

```typescript
// src/lib/utils.ts
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'USD',
  }).format(amount / 100)
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('es-DO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(date))
}

export function formatDateTime(date: string): string {
  return new Intl.DateTimeFormat('es-DO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

export function calculateComisionPendiente(
  acumulada: number,
  pagada: number
): number {
  return Math.max(0, acumulada - pagada)
}
```

---

**CONTINUARÁ CON MÁS MÓDULOS...**
