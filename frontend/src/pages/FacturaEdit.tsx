import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import PageHeader from '../components/PageHeader';
import { eur, fmtDate } from '../lib/format';

interface Cliente { id: string; nombre_negocio: string }
interface Linea { nombre: string; cantidad: number; precio_unit: number }
interface Pago  { id: string; fecha: string; importe: string; metodo: string | null; notas: string | null }

export default function FacturaEdit() {
  const { id } = useParams();
  const nav = useNavigate();
  const editing = !!id;

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [cliente_id, setClienteId] = useState('');
  const [estado, setEstado] = useState<'pendiente'|'pagada'|'vencida'|'anulada'>('pendiente');
  const [iva_pct, setIva] = useState(21);
  const [notas, setNotas] = useState('');
  const [lineas, setLineas] = useState<Linea[]>([{ nombre: '', cantidad: 1, precio_unit: 0 }]);
  const [pagos, setPagos] = useState<Pago[]>([]);
  const [nuevoPago, setNuevoPago] = useState({ importe: '', fecha: '', metodo: '', notas: '' });

  useEffect(() => {
    Promise.all([
      api<Cliente[]>('/api/clientes'),
      api<{ iva?: string }>('/api/config'),
    ]).then(([c, cfg]) => {
      setClientes(c);
      if (!editing && cfg.iva) setIva(Number(cfg.iva));
    });
  }, []);

  useEffect(() => {
    if (!editing) return;
    api<any>(`/api/facturas/${id}`).then((f) => {
      setClienteId(f.cliente_id);
      setEstado(f.estado);
      setIva(Number(f.iva_pct));
      setNotas(f.notas ?? '');
      setLineas(f.lineas.map((l: any) => ({ nombre: l.nombre, cantidad: l.cantidad, precio_unit: Number(l.precio_unit) })));
      setPagos(f.pagos ?? []);
    });
  }, [id]);

  const totals = useMemo(() => {
    const subtotal = lineas.reduce((a, l) => a + l.cantidad * l.precio_unit, 0);
    const iva = subtotal * (iva_pct / 100);
    return { subtotal, iva, total: subtotal + iva };
  }, [lineas, iva_pct]);

  function addLinea()   { setLineas((ls) => [...ls, { nombre: '', cantidad: 1, precio_unit: 0 }]); }
  function setLinea(i: number, patch: Partial<Linea>) { setLineas((ls) => ls.map((l, idx) => idx === i ? { ...l, ...patch } : l)); }
  function removeLinea(i: number) { setLineas((ls) => ls.filter((_, idx) => idx !== i)); }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!cliente_id) { alert('Selecciona cliente'); return; }
    const body = { cliente_id, estado, iva_pct, notas, lineas };
    if (editing) await api(`/api/facturas/${id}`, { method: 'PUT', json: body });
    else         await api(`/api/facturas`, { method: 'POST', json: body });
    nav('/facturas');
  }

  async function addPago() {
    if (!nuevoPago.importe) return;
    const p = await api<Pago>(`/api/facturas/${id}/pagos`, { method: 'POST', json: nuevoPago });
    setPagos((ps) => [...ps, p]);
    setNuevoPago({ importe: '', fecha: '', metodo: '', notas: '' });
  }

  return (
    <div>
      <PageHeader title={editing ? 'Editar factura' : 'Nueva factura'}
        right={<>
          <Link to="/facturas" className="btn-secondary">Cancelar</Link>
          <button form="form-fac" className="btn-primary">Guardar</button>
        </>}
      />
      <form id="form-fac" onSubmit={save} className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <div className="card p-4 grid grid-cols-2 gap-3">
            <div>
              <label className="label">Cliente *</label>
              <select className="input" required value={cliente_id} onChange={(e) => setClienteId(e.target.value)}>
                <option value="">— Selecciona —</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre_negocio}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Estado</label>
              <select className="input" value={estado} onChange={(e) => setEstado(e.target.value as any)}>
                <option value="pendiente">Pendiente</option>
                <option value="pagada">Pagada</option>
                <option value="vencida">Vencida</option>
                <option value="anulada">Anulada</option>
              </select>
            </div>
            <div>
              <label className="label">IVA (%)</label>
              <input className="input" type="number" min={0} max={100} step="0.01" value={iva_pct} onChange={(e) => setIva(Number(e.target.value))} />
            </div>
            <div className="col-span-2">
              <label className="label">Notas</label>
              <textarea className="input" rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} />
            </div>
          </div>

          <div className="card overflow-x-auto">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex justify-between">
              <h3 className="font-semibold">Líneas</h3>
              <button type="button" className="btn-secondary text-xs" onClick={addLinea}>+ Línea</button>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="th">Concepto</th>
                  <th className="th w-20">Cant.</th>
                  <th className="th w-28 text-right">Precio</th>
                  <th className="th w-28 text-right">Subtotal</th>
                  <th className="th w-8"></th>
                </tr>
              </thead>
              <tbody>
                {lineas.map((l, i) => (
                  <tr key={i} className="border-b border-slate-100 dark:border-slate-800/50">
                    <td className="td"><input className="input" value={l.nombre} onChange={(e) => setLinea(i, { nombre: e.target.value })} /></td>
                    <td className="td"><input className="input" type="number" min={1} value={l.cantidad} onChange={(e) => setLinea(i, { cantidad: Number(e.target.value) })} /></td>
                    <td className="td"><input className="input text-right" type="number" step="0.01" min={0} value={l.precio_unit} onChange={(e) => setLinea(i, { precio_unit: Number(e.target.value) })} /></td>
                    <td className="td text-right font-medium">{eur(l.cantidad * l.precio_unit)}</td>
                    <td className="td"><button type="button" className="text-rose-500" onClick={() => removeLinea(i)}>✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {editing && (
            <div className="card p-4">
              <h3 className="font-semibold mb-3">Pagos</h3>
              <table className="w-full mb-3">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="th">Fecha</th>
                    <th className="th">Método</th>
                    <th className="th text-right">Importe</th>
                  </tr>
                </thead>
                <tbody>
                  {pagos.map((p) => (
                    <tr key={p.id} className="border-b border-slate-100 dark:border-slate-800/50">
                      <td className="td">{fmtDate(p.fecha)}</td>
                      <td className="td">{p.metodo ?? '—'}</td>
                      <td className="td text-right">{eur(p.importe)}</td>
                    </tr>
                  ))}
                  {pagos.length === 0 && <tr><td colSpan={3} className="td text-slate-500 text-center py-4">Sin pagos</td></tr>}
                </tbody>
              </table>
              <div className="grid grid-cols-4 gap-2">
                <input className="input" type="number" step="0.01" placeholder="Importe" value={nuevoPago.importe} onChange={(e) => setNuevoPago({ ...nuevoPago, importe: e.target.value })} />
                <input className="input" type="date" value={nuevoPago.fecha} onChange={(e) => setNuevoPago({ ...nuevoPago, fecha: e.target.value })} />
                <input className="input" placeholder="Método" value={nuevoPago.metodo} onChange={(e) => setNuevoPago({ ...nuevoPago, metodo: e.target.value })} />
                <button type="button" className="btn-secondary" onClick={addPago}>+ Registrar pago</button>
              </div>
            </div>
          )}
        </div>

        <div className="card p-4 h-fit">
          <h3 className="font-semibold mb-3">Totales</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>{eur(totals.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">IVA ({iva_pct}%)</span><span>{eur(totals.iva)}</span></div>
            <div className="flex justify-between text-lg pt-2 border-t border-slate-200 dark:border-slate-800"><span className="font-semibold">Total</span><span className="font-bold text-brand-600 dark:text-brand-400">{eur(totals.total)}</span></div>
          </div>
        </div>
      </form>
    </div>
  );
}
