import { ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { jugador, logout } = useAuth();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen bg-gray-50 pb-14 md:pb-0">
      {/* Barra superior */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">L</span>
              </div>
              <div className="hidden md:block">
                <h1 className="text-lg font-bold text-gray-900">Portal del Jugador</h1>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {/* Saldo */}
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <div className="text-xs text-gray-500 hidden sm:block">Saldo</div>
                  <div className="text-lg font-bold text-primary-600">
                    {jugador?.saldo.toLocaleString() || 0} pts
                  </div>
                </div>
                <div className="hidden md:block text-sm text-gray-500">
                  (${(jugador?.saldo || 0).toFixed(2)})
                </div>
              </div>

              {/* Menú móvil */}
              <button
                onClick={logout}
                className="md:hidden p-2 text-gray-600 hover:text-gray-900"
                aria-label="Cerrar sesión"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>

              {/* Menú desktop */}
              <div className="hidden md:flex items-center gap-4">
                <span className="text-sm text-gray-600">{jugador?.nombre}</span>
                <button
                  onClick={logout}
                  className="text-sm text-gray-600 hover:text-gray-900"
                >
                  Salir
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {children}
      </main>

      {/* Navegación inferior (móvil) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 md:hidden z-50 shadow-lg">
        <div className="flex items-center justify-around px-1 py-1.5">
          <button
            onClick={() => navigate('/dashboard')}
            className={`flex flex-col items-center justify-center flex-1 py-1 ${
              isActive('/dashboard') ? 'text-primary-600' : 'text-gray-500'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            <span className="text-[9px] mt-0.5 leading-none">Inicio</span>
          </button>

          <button
            onClick={() => navigate('/apostar')}
            className={`flex flex-col items-center justify-center flex-1 py-1 ${
              isActive('/apostar') ? 'text-primary-600' : 'text-gray-500'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-[9px] mt-0.5 leading-none">Apostar</span>
          </button>

          <button
            onClick={() => navigate('/tickets')}
            className={`flex flex-col items-center justify-center flex-1 py-1 ${
              isActive('/tickets') || location.pathname.startsWith('/tickets/') ? 'text-primary-600' : 'text-gray-500'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="text-[9px] mt-0.5 leading-none">Tickets</span>
          </button>

          <button
            onClick={() => navigate('/resultados')}
            className={`flex flex-col items-center justify-center flex-1 py-1 ${
              isActive('/resultados') ? 'text-primary-600' : 'text-gray-500'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span className="text-[9px] mt-0.5 leading-none">Resultados</span>
          </button>

          <button
            onClick={() => navigate('/movimientos')}
            className={`flex flex-col items-center justify-center flex-1 py-1 ${
              isActive('/movimientos') ? 'text-primary-600' : 'text-gray-500'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <span className="text-[9px] mt-0.5 leading-none">Movimientos</span>
          </button>

          <button
            onClick={() => navigate('/perfil')}
            className={`flex flex-col items-center justify-center flex-1 py-1 ${
              isActive('/perfil') ? 'text-primary-600' : 'text-gray-500'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span className="text-[9px] mt-0.5 leading-none">Perfil</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
