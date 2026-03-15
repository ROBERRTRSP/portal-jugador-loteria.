import { useState } from 'react';
import Layout from '../components/Layout';
import { useAdminData } from '../context/AdminDataContext';

export default function Resultados() {
  const { loterias: mockLoterias } = useAdminData();
  const [loteriaSeleccionada, setLoteriaSeleccionada] = useState<string>('todas');
  const [fechaSeleccionada, setFechaSeleccionada] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  // Resultados mock
  const resultadosMock = [
    {
      id: '1',
      loteriaId: 'lot-primera',
      loteriaNombre: 'La Primera',
      fecha: new Date().toISOString().split('T')[0],
      hora: '14:30',
      numeros: ['25', '34', '12', '45', '67'],
      premio: 'Quiniela: 25',
    },
    {
      id: '2',
      loteriaId: 'lot-suerte',
      loteriaNombre: 'La Suerte Dominicana',
      fecha: new Date().toISOString().split('T')[0],
      hora: '15:00',
      numeros: ['12', '34'],
      premio: 'Palé: 12-34',
    },
  ];

  let resultadosFiltrados = resultadosMock;

  if (loteriaSeleccionada !== 'todas') {
    resultadosFiltrados = resultadosFiltrados.filter((r) => r.loteriaId === loteriaSeleccionada);
  }

  resultadosFiltrados = resultadosFiltrados.filter((r) => r.fecha === fechaSeleccionada);

  return (
    <Layout>
      <div className="max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Resultados de Sorteos</h2>

        {/* Filtros */}
        <div className="card mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Lotería</label>
              <select
                value={loteriaSeleccionada}
                onChange={(e) => setLoteriaSeleccionada(e.target.value)}
                className="input-field"
              >
                <option value="todas">Todas las loterías</option>
                {mockLoterias.map((loteria) => (
                  <option key={loteria.id} value={loteria.id}>
                    {loteria.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Fecha</label>
              <input
                type="date"
                value={fechaSeleccionada}
                onChange={(e) => setFechaSeleccionada(e.target.value)}
                className="input-field"
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
        </div>

        {/* Lista de resultados */}
        {resultadosFiltrados.length > 0 ? (
          <div className="space-y-4">
            {resultadosFiltrados.map((resultado) => {
              const loteria = mockLoterias.find((l) => l.id === resultado.loteriaId);
              return (
                <div key={resultado.id} className="card">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: loteria?.color }}
                      />
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">
                          {resultado.loteriaNombre}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {resultado.fecha} {resultado.hora}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-2">Números ganadores</p>
                    <div className="flex flex-wrap gap-2">
                      {resultado.numeros.map((numero, i) => (
                        <span
                          key={i}
                          className="px-4 py-2 bg-primary-100 text-primary-700 rounded-lg font-mono font-bold text-lg"
                        >
                          {numero}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-200">
                    <p className="text-sm text-gray-600 mb-1">Premio principal</p>
                    <p className="font-semibold text-gray-900">{resultado.premio}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card text-center py-12">
            <svg
              className="w-16 h-16 mx-auto text-gray-400 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            <p className="text-gray-600">No hay resultados disponibles para esta fecha</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
