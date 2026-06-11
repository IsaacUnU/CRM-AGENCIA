import { FormEvent, useEffect, useState } from 'react';
import { api } from '../lib/api';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';
import EstadoBadge from '../components/EstadoBadge';
import { fmtDate } from '../lib/format';

const ESTADOS = ['pendiente','diseno','desarrollo','revision','entregado'] as const;
type Estado = typeof ESTADOS[number];

interface Proyecto {
  id: string;
  cliente_id: string;
  cliente_nombre: string;
  presupuesto_id: string | null;
  nombre: string;
  estado: Estado;
  fecha_inicio: string | null;
  fecha_entrega: string | null;
  notas: string | null;
}

interface Cliente { id: string; nombre_negocio: string }

const empty: Partial<Proyecto> = { estado: 'pendiente' };

export default function Proyectos() {
  const [items, setItems] = useState<Proyecto[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Partial<Proyecto>>(empty);

  async function load() {
    const [p, c] = await Promise.all([
      api<Proyecto[]>('/api/proyectos'),
      api<Cliente[]>('/api/clientes'),
    ]);
    setItems(p);
    setClientes(c);
  }
  useEffect(() => { load(); }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    const body = {
      cliente_id: edit.cliente_id,
      presupuesto_id: edit.presupuesto_id || null,
      nombre: edit.nombre,
      estado: edit.estado,
      fecha_inicio: edit.fecha_inicio || null,
      fecha_entrega: edit.fecha_entrega || null,
      notas: edit.notas,
    };
    if (edit.id) await api(`/api/proyectos/${edit.id}`, { method: 'PUT', json: body });
    else         await api(`/api/proyectos`, { method: 'POST', json: body });
    setOpen(false); setEdit(empty); load();
  }

  async function remove(p: Proyecto) {
    if (!confirm(`¿Eliminar proyecto "${p.nombre}"?`)) return;
    await api(`/api/proyectos/${p.id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div>
      <PageHeader title="Proyectos" subtitle={`${items.length} en total`}
        right={<button className="btn-primary" onClick={() => { setEdit(empty); setOpen(true); }}>+ Nuevo proyecto</button>}
      />

      <div className="grid lg:grid-cols-5 gap-3">
        {ESTADOS.map((est) => (
          <div key={est} className="card p-3">
            <div className="flex items-center justify-between mb-3">
              <EstadoBadge value={est} />
              <span className="text-xs text-slate-500">{items.filter((x) => x.estado === est).length}</span>
            </div>
            <div className="space-y-2">
              {items.filter((x) => x.estado === est).map((p) => (
                <div key={p.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 cursor-pointer hover:border-brand-400"
                  onClick={() => { setEdit(p); setOpen(true); }}>
                  <div className="text-sm font-medium">{p.nombre}</div>
                  <div className="text-xs text-slate-500">{p.cliente_nombre}</div>
                  {p.fecha_entrega && <div className="text-xs text-slate-500 mt-1">⏱ {fmtDate(p.fecha_entrega)}</div>}
                </div>
              ))}
              {items.filter((x) => x.estado === est).length === 0 && (
                <div className="text-xs text-slate-400 text-center py-4">—</div>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} title={edit.id ? 'Editar proyecto' : 'Nuevo proyecto'} size="lg"
        onClose={() => setOpen(false)}
        footer={<>
          {edit.id && <button className="btn-danger mr-auto" onClick={() => { remove(edit as Proyecto); setOpen(false); }}>Eliminar</button>}
          <button className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
          <button className="btn-primary" form="form-pro">Guardar</button>
        </>}>
        <form id="form-pro" onSubmit={save} className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label">Nombre *</label>
            <input className="input" required value={edit.nombre ?? ''} onChange={(e) => setEdit({ ...edit, nombre: e.target.value })} />
          </div>
          <div>
            <label className="label">Cliente *</label>
            <select className="input" required value={edit.cliente_id ?? ''} onChange={(e) => setEdit({ ...edit, cliente_id: e.target.value })}>
              <option value="">— Selecciona —</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre_negocio}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Estado</label>
            <select className="input" value={edit.estado ?? 'pendiente'} onChange={(e) => setEdit({ ...edit, estado: e.target.value as Estado })}>
              {ESTADOS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Fecha inicio</label>
            <input className="input" type="date" value={edit.fecha_inicio?.slice(0, 10) ?? ''} onChange={(e) => setEdit({ ...edit, fecha_inicio: e.target.value })} />
          </div>
          <div>
            <label className="label">Fecha entrega</label>
            <input className="input" type="date" value={edit.fecha_entrega?.slice(0, 10) ?? ''} onChange={(e) => setEdit({ ...edit, fecha_entrega: e.target.value })} />
          </div>
          <div className="col-span-2">
            <label className="label">Notas internas</label>
            <textarea className="input" rows={3} value={edit.notas ?? ''} onChange={(e) => setEdit({ ...edit, notas: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
}
