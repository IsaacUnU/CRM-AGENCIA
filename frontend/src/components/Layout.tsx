import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';

const navItems = [
  { to: '/',             label: 'Dashboard',    icon: '◆' },
  { to: '/clientes',     label: 'Clientes',     icon: '◉' },
  { to: '/presupuestos', label: 'Presupuestos', icon: '☷' },
  { to: '/plantillas',   label: 'Plantillas',   icon: '⌘' },
  { to: '/proyectos',    label: 'Proyectos',    icon: '▤' },
  { to: '/facturas',     label: 'Facturas',     icon: '€' },
  { to: '/tareas',       label: 'Tareas',       icon: '✓' },
];

const adminItems = [
  { to: '/admin', label: 'Administración', icon: '⚙' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const nav = useNavigate();

  return (
    <div className="min-h-screen flex">
      <aside className="w-60 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
        <div className="px-5 py-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white font-bold">A</div>
            <div>
              <div className="font-semibold leading-tight">Agencia CRM</div>
              <div className="text-xs text-slate-500">v1.0</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-2 py-3 space-y-0.5 text-sm">
          {navItems.map((it) => (
            <NavLink key={it.to} to={it.to} end={it.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg transition ${
                  isActive
                    ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 font-medium'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}>
              <span className="w-5 text-center text-slate-400">{it.icon}</span>
              <span>{it.label}</span>
            </NavLink>
          ))}
          {user?.rol === 'admin' && (
            <>
              <div className="px-3 pt-4 pb-1 text-xs uppercase text-slate-400">Admin</div>
              {adminItems.map((it) => (
                <NavLink key={it.to} to={it.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg transition ${
                      isActive
                        ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 font-medium'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}>
                  <span className="w-5 text-center text-slate-400">{it.icon}</span>
                  <span>{it.label}</span>
                </NavLink>
              ))}
            </>
          )}
        </nav>
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
          <div className="font-medium text-slate-700 dark:text-slate-300">{user?.nombre}</div>
          <div className="capitalize">{user?.rol}</div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur sticky top-0 z-10 flex items-center justify-end gap-2 px-5">
          <button onClick={toggle} className="btn-secondary !py-1.5" title="Tema">
            {theme === 'dark' ? '☀' : '☾'}
          </button>
          <button onClick={logout} className="btn-secondary !py-1.5">Salir</button>
        </header>
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
