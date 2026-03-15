import { useAdminAuth } from '../../context/AdminAuthContext';

interface AdminHeaderProps {
  onLogout: () => void;
  onMenuClick: () => void;
}

export default function AdminHeader({ onLogout, onMenuClick }: AdminHeaderProps) {
  const { admin } = useAdminAuth();

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-30">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors lg:hidden"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h2 className="text-xl font-semibold text-gray-900">Panel de Administración</h2>
        </div>

        <div className="flex items-center gap-4">
          {admin && (
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{admin.nombre}</p>
                <p className="text-xs text-gray-500 capitalize">{admin.rol.replace('_', ' ')}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center text-white font-semibold">
                {admin.nombre.charAt(0).toUpperCase()}
              </div>
            </div>
          )}
          <button
            onClick={onLogout}
            className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cerrar Sesión
          </button>
        </div>
      </div>
    </header>
  );
}
