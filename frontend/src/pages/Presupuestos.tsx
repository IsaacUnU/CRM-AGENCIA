import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiPdfUrl } from '../lib/api';
import PageHeader from '../components/PageHeader';
import EstadoBadge from '../components/EstadoBadge';
import { eur, fmtDate } from '../lib/format';

interface Row {
  id: string;
  numero: number;
  cliente_nombre: string;
  fecha: string;
  estado: string;
  total: string;
  beneficio: string;
}

export default function Presupuestos() {
  const [items, setItems] = useState<Row[]>([]);

  async function load() {
    setItems(await api<Row[]>('/api/presupuestos'));
  }
  useEffect(() => { load(); }, []);

  async function remove(r: Row) {
    if (!confirm(`¿Eliminar presupuesto #${r.numero}?`)) return;
    await api(`/api/presupuestos/${r.id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div>
      <PageHeader
        title="Presupuestos"
        subtitle={`${items.length} total`}
        right={<Link to="/presupuestos/nuevo" className="btn-primary">+ Nuevo presupuesto</Link>}
      />

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800">
              <th className="th">Nº</th>
              <th className="th">Cliente</th>
              <th className="th">Fecha</th>
              <th className="th">Estado</th>
              <th className="th text-right">Total</th>
              <th className="th text-right">Beneficio</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                <td className="td font-mono">#{String(r.numero).padStart(5, '0')}</td>
                <td className="td">{r.cliente_nombre}</td>
                <td className="td">{fmtDate(r.fecha)}</td>
                <td className="td"><EstadoBadge value={r.estado} /></td>
                <td className="td text-right font-medium">{eur(r.total)}</td>
                <td className="td text-right text-emerald-600 dark:text-emerald-400">{eur(r.beneficio)}</td>
                <td className="td text-right whitespace-nowrap">
                  <Link to={`/presupuestos/${r.id}`} className="text-brand-600 hover:underline text-sm mr-3">Editar</Link>
                  <a href={apiPdfUrl(`/api/presupuestos/${r.id}/pdf`)} target="_blank" rel="noreferrer" className="text-slate-600 hover:underline text-sm mr-3">PDF</a>
                  <button className="text-rose-600 hover:underline text-sm" onClick={() => remove(r)}>Eliminar</button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={7} className="td text-center text-slate-500 py-8">Sin presupuestos</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
