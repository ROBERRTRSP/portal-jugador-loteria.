import { useState } from 'react';

interface Columna {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: any, row: any) => React.ReactNode;
}

interface Accion {
  label: string;
  onClick: (row: any) => void;
  requierePermiso?: string;
  condicion?: (row: any) => boolean;
  className?: string;
}

interface AdminTableProps {
  columnas: Columna[];
  datos: any[];
  onRowClick?: (row: any) => void;
  acciones?: Accion[];
  paginacion?: boolean;
  itemsPorPagina?: number;
  tienePermiso?: (permiso: string) => boolean;
}

export default function AdminTable({
  columnas,
  datos,
  onRowClick,
  acciones = [],
  paginacion = true,
  itemsPorPagina = 10,
  tienePermiso,
}: AdminTableProps) {
  const [paginaActual, setPaginaActual] = useState(1);
  const [ordenamiento, setOrdenamiento] = useState<{
    columna: string;
    direccion: 'asc' | 'desc';
  } | null>(null);

  // Ordenamiento
  const datosOrdenados = ordenamiento
    ? [...datos].sort((a, b) => {
        const aVal = a[ordenamiento.columna];
        const bVal = b[ordenamiento.columna];
        const comparacion = aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
        return ordenamiento.direccion === 'asc' ? comparacion : -comparacion;
      })
    : datos;

  // Paginación
  const inicio = (paginaActual - 1) * itemsPorPagina;
  const fin = inicio + itemsPorPagina;
  const datosPagina = paginacion ? datosOrdenados.slice(inicio, fin) : datosOrdenados;
  const totalPaginas = Math.ceil(datosOrdenados.length / itemsPorPagina);

  const handleSort = (columna: string) => {
    const columnaObj = columnas.find((c) => c.key === columna);
    if (!columnaObj?.sortable) return;

    setOrdenamiento((prev) => {
      if (prev?.columna === columna) {
        return {
          columna,
          direccion: prev.direccion === 'asc' ? 'desc' : 'asc',
        };
      }
      return { columna, direccion: 'asc' };
    });
  };

  const renderCell = (columna: Columna, row: any) => {
    if (columna.render) {
      return columna.render(row[columna.key], row);
    }
    return row[columna.key];
  };

  const accionesFiltradas = acciones.filter((accion) => {
    if (accion.requierePermiso && tienePermiso && !tienePermiso(accion.requierePermiso)) {
      return false;
    }
    if (accion.condicion) {
      return accion.condicion(datosPagina.find((r) => r === row) || {});
    }
    return true;
  });

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              {columnas.map((columna) => (
                <th
                  key={columna.key}
                  onClick={() => columna.sortable && handleSort(columna.key)}
                  className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
                    columna.sortable ? 'cursor-pointer hover:bg-gray-100' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {columna.label}
                    {columna.sortable && ordenamiento?.columna === columna.key && (
                      <span>{ordenamiento.direccion === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </div>
                </th>
              ))}
              {acciones.length > 0 && (
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acciones
                </th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {datosPagina.length === 0 ? (
              <tr>
                <td colSpan={columnas.length + (acciones.length > 0 ? 1 : 0)} className="px-6 py-8 text-center text-gray-500">
                  No hay datos disponibles
                </td>
              </tr>
            ) : (
              datosPagina.map((row, index) => {
                const rowAcciones = acciones.filter((accion) => {
                  if (accion.requierePermiso && tienePermiso && !tienePermiso(accion.requierePermiso)) {
                    return false;
                  }
                  if (accion.condicion) {
                    return accion.condicion(row);
                  }
                  return true;
                });

                return (
                  <tr
                    key={row.id || index}
                    onClick={() => onRowClick?.(row)}
                    className={onRowClick ? 'cursor-pointer hover:bg-gray-50' : ''}
                  >
                    {columnas.map((columna) => (
                      <td key={columna.key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {renderCell(columna, row)}
                      </td>
                    ))}
                    {acciones.length > 0 && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex items-center gap-2">
                          {rowAcciones.map((accion, idx) => (
                            <button
                              key={idx}
                              onClick={(e) => {
                                e.stopPropagation();
                                accion.onClick(row);
                              }}
                              className={`text-primary-600 hover:text-primary-800 font-medium ${
                                accion.className || ''
                              }`}
                            >
                              {accion.label}
                            </button>
                          ))}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {paginacion && totalPaginas > 1 && (
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Mostrando {inicio + 1} a {Math.min(fin, datosOrdenados.length)} de {datosOrdenados.length} resultados
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPaginaActual((p) => Math.max(1, p - 1))}
              disabled={paginaActual === 1}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Anterior
            </button>
            <span className="px-4 py-2 text-sm text-gray-700 flex items-center">
              Página {paginaActual} de {totalPaginas}
            </span>
            <button
              onClick={() => setPaginaActual((p) => Math.min(totalPaginas, p + 1))}
              disabled={paginaActual === totalPaginas}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
