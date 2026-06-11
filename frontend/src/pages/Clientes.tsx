import { FormEvent, useEffect, useState } from 'react';
import { api } from '../lib/api';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';
import EstadoBadge from '../components/EstadoBadge';
import { fmtDate } from '../lib/format';

const ESTADOS = ['lead','contactado','reunion','presupuesto','negociacion','cliente','finalizado'] as const;
type Estado = typeof ESTADOS[number];

interface Cliente {
  id: string;
  nombre_negocio: string;
  persona_contacto: string | null;
  telefono: string | null;
  email: string | null;
  direccion: string | null;
  ciudad: string | null;
  sector: string | null;
  estado: Estado;
  notas: string | null;
  updated_at: string;
}

const empty: Partial<Cliente> = { estado: 'lead' };

export default function Clientes() {
  const [items, setItems] = useState<Cliente[]>([]);
  const [q, setQ] = useState('');
  const [estado, setEstado] = useState<string>('');
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Partial<Cliente>>(empty);

  async function load() {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (estado) params.set('estado', estado);
    const list = await api<Cliente[]>(`/api/clientes?${params}`);
    setItems(list);
  }

  useEffect(() => { load(); }, [estado]);

  async function save(e: FormEvent) {
    e.preventDefault();
    const body = { ...edit };
    if (edit.id) await api(`/api/clientes/${edit.id}`, { method: 'PUT', json: body });
    else         await api(`/api/clientes`, { method: 'POST', json: body });
    setOpen(false);
    setEdit(empty);
    load();
  }

  async function remove(c: Cliente) {
    if (!confirm(`¿Eliminar "${c.nombre_negocio}"?`)) return;
    await api(`/api/clientes/${c.id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div>
      <PageHeader
        title="Clientes"
        subtitle={`${items.length} resultado${items.length === 1 ? '' : 's'}`}
        right={<button className="btn-primary" onClick={() => { setEdit(empty); setOpen(true); }}>+ Nuevo cliente</button>}
      />

      <div className="card p-3 mb-4 flex flex-wrap gap-2">
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex gap-2 flex-1 min-w-[200px]">
          <input className="input" placeholder="Buscar por nombre…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn-secondary">Buscar</button>
        </form>
        <select className="input max-w-[200px]" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          {ESTADOS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800">
              <th className="th">Negocio</th>
              <th className="th">Contacto</th>
              <th className="th">Ciudad</th>
              <th className="th">Sector</th>
              <th className="th">Estado</th>
              <th className="th">Actualizado</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                <td className="td">
                  <div className="font-medium">{c.nombre_negocio}</div>
                  <div className="text-xs text-slate-500">{c.email}</div>
                </td>
                <td className="td">
                  <div>{c.persona_contacto}</div>
                  <div className="text-xs text-slate-500">{c.telefono}</div>
                </td>
                <td className="td">{c.ciudad}</td>
                <td className="td">{c.sector}</td>
                <td className="td"><EstadoBadge value={c.estado} /></td>
                <td className="td text-xs text-slate-500">{fmtDate(c.updated_at)}</td>
                <td className="td text-right whitespace-nowrap">
                  <button className="text-brand-600 hover:underline text-sm mr-3" onClick={() => { setEdit(c); setOpen(true); }}>Editar</button>
                  <button className="text-rose-600 hover:underline text-sm" onClick={() => remove(c)}>Eliminar</button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={7} className="td text-center text-slate-500 py-8">Sin clientes</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} title={edit.id ? 'Editar cliente' : 'Nuevo cliente'} size="lg"
        onClose={() => setOpen(false)}
        footer={<>
          <button className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
          <button className="btn-primary" form="cli-form">Guardar</button>
        </>}>
        <form id="cli-form" onSubmit={save} className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label">Nombre del negocio *</label>
            <input className="input" required value={edit.nombre_negocio ?? ''} onChange={(e) => setEdit({ ...edit, nombre_negocio: e.target.value })} />
          </div>
          <div>
            <label className="label">Persona de contacto</label>
            <input className="input" value={edit.persona_contacto ?? ''} onChange={(e) => setEdit({ ...edit, persona_contacto: e.target.value })} />
          </div>
          <div>
            <label className="label">Teléfono</label>
            <input className="input" value={edit.telefono ?? ''} onChange={(e) => setEdit({ ...edit, telefono: e.target.value })} />
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" value={edit.email ?? ''} onChange={(e) => setEdit({ ...edit, email: e.target.value })} />
          </div>
          <div>
            <label className="label">Sector</label>
            <input className="input" placeholder="Peluquería, Restaurante…" value={edit.sector ?? ''} onChange={(e) => setEdit({ ...edit, sector: e.target.value })} />
          </div>
          <div className="col-span-2">
            <label className="label">Dirección</label>
            <input className="input" value={edit.direccion ?? ''} onChange={(e) => setEdit({ ...edit, direccion: e.target.value })} />
          </div>
          <div>
            <label className="label">Ciudad</label>
            <input className="input" value={edit.ciudad ?? ''} onChange={(e) => setEdit({ ...edit, ciudad: e.target.value })} />
          </div>
          <div>
            <label className="label">Estado</label>
            <select className="input" value={edit.estado ?? 'lead'} onChange={(e) => setEdit({ ...edit, estado: e.target.value as Estado })}>
              {ESTADOS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="label">Notas</label>
            <textarea className="input" rows={3} value={edit.notas ?? ''} onChange={(e) => setEdit({ ...edit, notas: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
}
