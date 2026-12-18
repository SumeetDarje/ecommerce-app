import { Link, NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Store , Package, Tags } from 'lucide-react';
import useAuth from '../hooks/useAuth.js';

const adminLinks = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
];

export default function AdminLayout() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="bg-slate-900 text-slate-200 md:w-60 md:shrink-0">
        <div className="flex items-center gap-2 px-5 py-4 text-lg font-bold text-white">
          <Store className="h-5 w-5 text-brand-500" aria-hidden="true" /> Admin
        </div>
        <nav className="flex gap-1 px-3 pb-3 md:flex-col md:pb-0" aria-label="Admin">
          {adminLinks.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-brand-600 text-white' : 'hover:bg-slate-800'
                }`
              }
            >
              <Icon className="h-4 w-4" /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
          <p className="text-sm text-slate-600">
            Signed in as <span className="font-semibold text-slate-900">{user?.name}</span>
          </p>
          <Link to="/" className="text-sm font-medium text-brand-600 hover:underline">
            View store
          </Link>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}