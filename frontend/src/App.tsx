import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { useAuth } from './lib/auth';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clientes from './pages/Clientes';
import Presupuestos from './pages/Presupuestos';
import PresupuestoEdit from './pages/PresupuestoEdit';
import Plantillas from './pages/Plantillas';
import Proyectos from './pages/Proyectos';
import Facturas from './pages/Facturas';
import FacturaEdit from './pages/FacturaEdit';
import Tareas from './pages/Tareas';
import Admin from './pages/Admin';

function Private({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-sm text-slate-500">Cargando…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AdminOnly({ children }: { children: JSX.Element }) {
  const { user } = useAuth();
  if (user?.rol !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Private><Layout /></Private>}>
        <Route index element={<Dashboard />} />
        <Route path="clientes" element={<Clientes />} />
        <Route path="presupuestos" element={<Presupuestos />} />
        <Route path="presupuestos/nuevo" element={<PresupuestoEdit />} />
        <Route path="presupuestos/:id" element={<PresupuestoEdit />} />
        <Route path="plantillas" element={<Plantillas />} />
        <Route path="proyectos" element={<Proyectos />} />
        <Route path="facturas" element={<Facturas />} />
        <Route path="facturas/nueva" element={<FacturaEdit />} />
        <Route path="facturas/:id" element={<FacturaEdit />} />
        <Route path="tareas" element={<Tareas />} />
        <Route path="admin" element={<AdminOnly><Admin /></AdminOnly>} />
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
