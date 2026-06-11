import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { api } from '../lib/api';
import PageHeader from '../components/PageHeader';
import { eur } from '../lib/format';

interface Servicio { id: string; categoria: string; nombre: string; coste: string; precio: string }
interface Plantilla {
  id: string; nombre: string;
  servicios: { servicio_id: string; cantidad: number; nombre: string; coste: string; precio: string }[];
}
interface Cliente { id: string; nombre_negocio: string }

interface Linea {
  servicio_id?: string | null;
  nombre: string;
  cantidad: number;
  coste_unit: number;
  precio_unit: number;
}

export default function PresupuestoEdit() {
  const { id } = useParams();
  const nav = useNavigate();
  const editing = !!id;

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [plantillas, setPlantillas] = useState<Plantilla[]>([]);

  const [cliente_id, setClienteId] = useState('');
  const [estado, setEstado] = useState<'borrador'|'enviado'|'aceptado'|'rechazado'>('borrador');
  const [iva_pct, setIva] = useState(21);
  const [notas, setNotas] = useState('');
  const [lineas, setLineas] = useState<Linea[]>([]);

  useEffect(() => {
    Promise.all([
      api<Cliente[]>('/api/clientes'),
      api<Servicio[]>('/api/servicios'),
      api<Plantilla[]>('/api/plantillas'),
      api<{ iva?: string }>('/api/config'),
    ]).then(([cli, srv, plt, cfg]) => {
      setClientes(cli);
      setServicios(srv);
      setPlantillas(plt);
      if (!editing && cfg.iva) setIva(Number(cfg.iva));
    });
  }, []);

  useEffect(() => {
    if (!editing) return;
    api<any>(`/api/presupuestos/${id}`).then((p) => {
      setClienteId(p.cliente_id);
      setEstado(p.estado);
      setIva(Number(p.iva_pct));
      setNotas(p.notas ?? '');
      setLineas(p.lineas.map((l: any) => ({
        servicio_id: l.servicio_id,
        nombre: l.nombre,
        cantidad: l.cantidad,
        coste_unit: Number(l.coste_unit),
        precio_unit: Number(l.precio_unit),
      })));
    });
  }, [id]);

  const totals = useMemo(() => {
    const subtotal = lineas.reduce((a, l) => a + l.cantidad * l.precio_unit, 0);
    const coste    = lineas.reduce((a, l) => a + l.cantidad * l.coste_unit, 0);
    const iva      = subtotal * (iva_pct / 100);
    return {
      subtotal,
      coste,
      iva,
      total: subtotal + iva,
      beneficio: subtotal - coste,
    };
  }, [lineas, iva_pct]);

  function addServicio(s: Servicio) {
    setLineas((ls) => [...ls, {
      servicio_id: s.id, nombre: s.nombre, cantidad: 1,
      coste_unit: Number(s.coste), precio_unit: Number(s.precio),
    }]);
  }

  function loadPlantilla(pId: string) {
    const p = plantillas.find((x) => x.id === pId);
    if (!p) return;
    const nuevas: Linea[] = p.servicios.map((s) => ({
      servicio_id: s.servicio_id,
      nombre: s.nombre,
      cantidad: s.cantidad,
      coste_unit: Number(s.coste),
      precio_unit: Number(s.precio),
    }));
    setLineas((ls) => [...ls, ...nuevas]);
  }

  function addLineaManual() {
    setLineas((ls) => [...ls, { nombre: '', cantidad: 1, coste_unit: 0, precio_unit: 0 }]);
  }

  function updateLinea(i: number, patch: Partial<Linea>) {
    setLineas((ls) => ls.map((l, idx) => idx === i ? { ...l, ...patch } : l));
  }

  function removeLinea(i: number) {
    setLineas((ls) => ls.filter((_, idx) => idx !== i));
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!cliente_id || lineas.length === 0) {
      alert('Selecciona cliente y añade al menos una línea');
      return;
    }
    const body = { cliente_id, estado, iva_pct, notas, lineas };
    if (editing) {
      await api(`/api/presupuestos/${id}`, { method: 'PUT', json: body });
    } else {
      await api(`/api/presupuestos`, { method: 'POST', json: body });
    }
    nav('/presupuestos');
  }

  const serviciosPorCategoria = useMemo(() => {
    const map = new Map<string, Servicio[]>();
    for (const s of servicios) {
      const arr = map.get(s.categoria) ?? [];
      arr.push(s);
      map.set(s.categoria, arr);
    }
    return [...map.entries()];
  }, [servicios]);

  return (
    <div>
      <PageHeader
        title={editing ? 'Editar presupuesto' : 'Nuevo presupuesto'}
        right={<>
          <Link to="/presupuestos" className="btn-secondary">Cancelar</Link>
          <button form="form-pres" className="btn-primary">Guardar</button>
        </>}
      />

      <form id="form-pres" onSubmit={save} className="grid lg:grid-cols-3 gap-4">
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
                <option value="borrador">Borrador</option>
                <option value="enviado">Enviado</option>
                <option value="aceptado">Aceptado</option>
                <option value="rechazado">Rechazado</option>
              </select>
            </div>
            <div>
              <label className="label">IVA (%)</label>
              <input className="input" type="number" min={0} max={100} step="0.01" value={iva_pct} onChange={(e) => setIva(Number(e.target.value))} />
            </div>
            <div>
              <label className="label">Plantilla rápida</label>
              <select className="input" defaultValue="" onChange={(e) => { if (e.target.value) { loadPlantilla(e.target.value); e.currentTarget.value = ''; } }}>
                <option value="">— Cargar plantilla —</option>
                {plantillas.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Notas</label>
              <textarea className="input" rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} />
            </div>
          </div>

          <div className="card overflow-x-auto">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-semibold">Líneas</h3>
              <button type="button" className="btn-secondary text-xs" onClick={addLineaManual}>+ Línea manual</button>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="th">Servicio</th>
                  <th className="th w-20">Cant.</th>
                  <th className="th w-28 text-right">Coste</th>
                  <th className="th w-28 text-right">Precio</th>
                  <th className="th w-28 text-right">Subtotal</th>
                  <th className="th w-8"></th>
                </tr>
              </thead>
              <tbody>
                {lineas.map((l, i) => (
                  <tr key={i} className="border-b border-slate-100 dark:border-slate-800/50">
                    <td className="td"><input className="input" value={l.nombre} onChange={(e) => updateLinea(i, { nombre: e.target.value })} /></td>
                    <td className="td"><input className="input" type="number" min={1} value={l.cantidad} onChange={(e) => updateLinea(i, { cantidad: Number(e.target.value) })} /></td>
                    <td className="td"><input className="input text-right" type="number" step="0.01" min={0} value={l.coste_unit} onChange={(e) => updateLinea(i, { coste_unit: Number(e.target.value) })} /></td>
                    <td className="td"><input className="input text-right" type="number" step="0.01" min={0} value={l.precio_unit} onChange={(e) => updateLinea(i, { precio_unit: Number(e.target.value) })} /></td>
                    <td className="td text-right font-medium">{eur(l.cantidad * l.precio_unit)}</td>
                    <td className="td"><button type="button" className="text-rose-500" onClick={() => removeLinea(i)}>✕</button></td>
                  </tr>
                ))}
                {lineas.length === 0 && (
                  <tr><td colSpan={6} className="td text-center text-slate-500 py-6">Añade servicios del panel lateral →</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-4">
            <h3 className="font-semibold mb-3">Totales</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span className="font-medium">{eur(totals.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">IVA ({iva_pct}%)</span><span className="font-medium">{eur(totals.iva)}</span></div>
              <div className="flex justify-between text-lg pt-2 border-t border-slate-200 dark:border-slate-800"><span className="font-semibold">Total</span><span className="font-bold text-brand-600 dark:text-brand-400">{eur(totals.total)}</span></div>
              <div className="flex justify-between pt-3 border-t border-dashed border-slate-200 dark:border-slate-800"><span className="text-slate-500">Coste interno</span><span>{eur(totals.coste)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Beneficio neto</span><span className="font-semibold text-emerald-600 dark:text-emerald-400">{eur(totals.beneficio)}</span></div>
            </div>
          </div>

          <div className="card p-4">
            <h3 className="font-semibold mb-3">Servicios disponibles</h3>
            <div className="space-y-3 max-h-[500px] overflow-auto pr-1">
              {serviciosPorCategoria.map(([cat, list]) => (
                <div key={cat}>
                  <div className="text-xs uppercase tracking-wider text-slate-500 mb-1">{cat}</div>
                  <div className="space-y-1">
                    {list.map((s) => (
                      <button type="button" key={s.id}
                        className="w-full text-left text-sm px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between items-center"
                        onClick={() => addServicio(s)}>
                        <span>{s.nombre}</span>
                        <span className="text-xs text-slate-500">{eur(s.precio)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
