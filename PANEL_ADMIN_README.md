# Panel de Administración - Guía Rápida

## 🚀 Acceso al Panel

1. Navega a `/admin/login`
2. Usa las credenciales de ejemplo:
   - **Super Admin:** usuario: `superadmin` / contraseña: `admin123`
   - **Admin:** usuario: `admin` / contraseña: `admin123`
   - **Supervisor:** usuario: `supervisor` / contraseña: `admin123`
   - **Auditor:** usuario: `auditor` / contraseña: `admin123`

## 📋 Funcionalidades Implementadas

### ✅ Completadas

1. **Autenticación**
   - Login de administradores
   - Sistema de roles (Super Admin, Admin, Supervisor, Auditor)
   - Sistema de permisos granular
   - Rutas protegidas

2. **Dashboard**
   - Métricas principales (jugadores, tickets, ventas)
   - Gráfico de ventas últimos 7 días
   - Acciones rápidas

3. **Gestión de Jugadores**
   - Lista de todos los jugadores
   - Filtros por estado y búsqueda
   - Bloquear/Desbloquear jugadores
   - Ver detalles (navegación preparada)

4. **Gestión de Cajeros**
   - Lista de todos los cajeros
   - Ver información y comisiones
   - Navegación a detalles

5. **Gestión de Loterías**
   - Lista de todas las loterías
   - Ver estado y colores
   - Navegación a edición

6. **Gestión de Tickets**
   - Lista de todos los tickets del sistema
   - Filtros por estado
   - Cancelar tickets
   - Validar tickets ganadores
   - Búsqueda por número

7. **Reportes**
   - Dashboard de reportes
   - Estadísticas generales
   - Gráficos de ventas

8. **Auditoría**
   - Logs de todas las acciones
   - Historial completo
   - Filtros y paginación

## 🎨 Componentes Reutilizables

- `AdminLayout`: Layout principal con sidebar y header
- `AdminSidebar`: Navegación lateral colapsable
- `AdminHeader`: Encabezado con usuario y logout
- `AdminStatsCard`: Tarjetas de estadísticas
- `AdminTable`: Tabla reutilizable con ordenamiento y paginación

## 🔐 Sistema de Permisos

Cada acción verifica permisos antes de ejecutarse. Los permisos están definidos en `AdminAuthContext.tsx` y se asignan según el rol del usuario.

### Roles y Permisos

- **Super Admin:** Acceso total
- **Admin:** Gestión completa excepto crear otros admins
- **Supervisor:** Gestión de jugadores y validación de tickets
- **Auditor:** Solo lectura (reportes y auditoría)

## 📁 Estructura de Archivos

```
src/
├── pages/admin/
│   ├── AdminLogin.tsx
│   ├── AdminDashboard.tsx
│   ├── AdminTickets.tsx
│   ├── AdminReportes.tsx
│   ├── AdminAuditoria.tsx
│   ├── usuarios/
│   │   ├── AdminJugadores.tsx
│   │   └── AdminCajeros.tsx
│   └── loterias/
│       └── AdminLoterias.tsx
├── components/admin/
│   ├── AdminLayout.tsx
│   ├── AdminSidebar.tsx
│   ├── AdminHeader.tsx
│   ├── AdminStatsCard.tsx
│   └── AdminTable.tsx
└── context/
    ├── AdminAuthContext.tsx
    └── AdminDataContext.tsx
```

## 🔄 Sincronización de Datos

El panel admin carga automáticamente:
- Todos los tickets de todos los jugadores
- Todos los movimientos de todos los jugadores
- Lista de jugadores y cajeros
- Loterías y sorteos

Los datos se sincronizan desde localStorage y se guardan en `admin_tickets` y `admin_movimientos` para acceso rápido.

## 🚧 Próximas Mejoras Sugeridas

1. **Páginas de Detalle:**
   - Detalle de jugador (con historial completo)
   - Detalle de ticket (con todas las jugadas)
   - Detalle de cajero (con estadísticas)

2. **Formularios:**
   - Crear/Editar jugador
   - Crear/Editar cajero
   - Crear/Editar lotería
   - Crear/Editar sorteo

3. **Funcionalidades Adicionales:**
   - Ajuste de saldo de jugadores
   - Exportar reportes a Excel/PDF
   - Filtros avanzados en todas las tablas
   - Búsqueda global

4. **Integración Backend:**
   - Reemplazar localStorage con llamadas API
   - Autenticación real con JWT
   - Sincronización en tiempo real

## 📝 Notas Técnicas

- Los datos se persisten en localStorage
- El sistema de permisos funciona completamente en frontend
- Las rutas están protegidas con `AdminPrivateRoute`
- Los componentes son completamente responsivos
- Usa Tailwind CSS para estilos

## 🐛 Solución de Problemas

**No puedo iniciar sesión:**
- Verifica que estés usando las credenciales correctas
- Revisa la consola del navegador para errores

**No veo datos:**
- Los datos se cargan desde localStorage
- Si no hay datos, el sistema crea datos de ejemplo
- Verifica que haya jugadores y tickets creados en el portal de jugadores

**Permisos no funcionan:**
- Verifica que el rol del admin tenga los permisos necesarios
- Revisa `AdminAuthContext.tsx` para la matriz de permisos

## 📞 Soporte

Para más información, consulta el documento `ESTUDIO_PANEL_ADMINISTRACION.md` que contiene el estudio completo del panel.
