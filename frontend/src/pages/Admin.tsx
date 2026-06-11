import { FormEvent, useEffect, useState } from 'react';
import { api } from '../lib/api';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';
import { eur } from '../lib/format';

interface Servicio {
  id: string;
  categoria: string;
  nombre: string;
  descripcion: string | null;
  coste: string;
  precio: string;
  activo: boolean;
  orden: number;
}

interface Usuario { id: string; nombre: string; email: string; rol: 'admin'|'comercial'; activo: boolean }

type Tab = 'servicios' | 'usuarios' | 'config';

export default function Admin() {
  const [tab, setTab] = useState<Tab>('servicios');
  return (
    <div>
      <PageHeader title="Administración" subtitle="Configura tu agencia sin tocar código" />
      <div className="border-b border-slate-200 dark:border-slate-800 flex gap-1 mb-4">
        {(['servicios','usuarios','config'] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition ${
              tab === t
                ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}>
            {t === 'servicios' ? 'Servicios y precios' : t === 'usuarios' ? 'Usuarios' : 'Configuración'}
          </button>
        ))}
      </div>
      {tab === 'servicios' && <ServiciosTab />}
      {tab === 'usuarios'  && <UsuariosTab />}
      {tab === 'config'    && <ConfigTab />}
    </div>
  );
}

// ───────────────────────────────── SERVICIOS ──────────────────────────────────
function ServiciosTab() {
  const [items, setItems] = useState<Servicio[]>([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Partial<Servicio>>({ categoria: '', nombre: '', coste: '0', precio: '0', activo: true });

  async function load() { setItems(await api<Servicio[]>('/api/servicios')); }
  useEffect(() => { load(); }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    const body = { ...edit, coste: Number(edit.coste), precio: Number(edit.precio), activo: !!edit.activo };
    if (edit.id) await api(`/api/servicios/${edit.id}`, { method: 'PUT', json: body });
    else         await api(`/api/servicios`, { method: 'POST', json: body });
    setOpen(false); load();
  }

  async function remove(s: Servicio) {
    if (!confirm(`¿Eliminar "${s.nombre}"?`)) return;
    await api(`/api/servicios/${s.id}`, { method: 'DELETE' });
    load();
  }

  const grouped = new Map<string, Servicio[]>();
  for (const s of items) {
    const arr = grouped.get(s.categoria) ?? [];
    arr.push(s);
    grouped.set(s.categoria, arr);
  }

  return (
    <div>
      <div className="flex justify-end mb-3">
        <button className="btn-primary" onClick={() => { setEdit({ categoria: '', nombre: '', coste: '0', precio: '0', activo: true, orden: 0 }); setOpen(true); }}>+ Nuevo servicio</button>
      </div>
      {[...grouped.entries()].map(([cat, list]) => (
        <div key={cat} className="card mb-4 overflow-x-auto">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-semibold">{cat}</div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="th">Servicio</th>
                <th className="th text-right">Coste</th>
                <th className="th text-right">Precio</th>
                <th className="th text-right">Beneficio</th>
                <th className="th">Activo</th>
                <th className="th"></th>
              </tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id} className="border-b border-slate-100 dark:border-slate-800/50">
                  <td className="td">{s.nombre}</td>
                  <td className="td text-right">{eur(s.coste)}</td>
                  <td className="td text-right font-medium">{eur(s.precio)}</td>
                  <td className="td text-right text-emerald-600">{eur(Number(s.precio) - Number(s.coste))}</td>
                  <td className="td">{s.activo ? '✓' : '—'}</td>
                  <td className="td text-right whitespace-nowrap">
                    <button className="text-brand-600 hover:underline text-sm mr-3" onClick={() => { setEdit(s); setOpen(true); }}>Editar</button>
                    <button className="text-rose-600 hover:underline text-sm" onClick={() => remove(s)}>×</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      <Modal open={open} title={edit.id ? 'Editar servicio' : 'Nuevo servicio'} onClose={() => setOpen(false)}
        footer={<>
          <button className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
          <button className="btn-primary" form="form-srv">Guardar</button>
        </>}>
        <form id="form-srv" onSubmit={save} className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label">Categoría *</label>
            <input className="input" required value={edit.categoria ?? ''} onChange={(e) => setEdit({ ...edit, categoria: e.target.value })} placeholder="WEB BASE, FUNCIONES…" />
          </div>
          <div className="col-span-2">
            <label className="label">Nombre *</label>
            <input className="input" required value={edit.nombre ?? ''} onChange={(e) => setEdit({ ...edit, nombre: e.target.value })} />
          </div>
          <div>
            <label className="label">Coste interno</label>
            <input className="input" type="number" step="0.01" min={0} value={edit.coste ?? 0} onChange={(e) => setEdit({ ...edit, coste: e.target.value })} />
          </div>
          <div>
            <label className="label">Precio venta</label>
            <input className="input" type="number" step="0.01" min={0} value={edit.precio ?? 0} onChange={(e) => setEdit({ ...edit, precio: e.target.value })} />
          </div>
          <div>
            <label className="label">Orden</label>
            <input className="input" type="number" value={edit.orden ?? 0} onChange={(e) => setEdit({ ...edit, orden: Number(e.target.value) })} />
          </div>
          <div className="flex items-end">
            <label className="flex gap-2 items-center text-sm">
              <input type="checkbox" checked={!!edit.activo} onChange={(e) => setEdit({ ...edit, activo: e.target.checked })} />
              Activo
            </label>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ───────────────────────────────── USUARIOS ───────────────────────────────────
function UsuariosTab() {
  const [items, setItems] = useState<Usuario[]>([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<any>({ rol: 'comercial', activo: true });

  async function load() { setItems(await api<Usuario[]>('/api/usuarios')); }
  useEffect(() => { load(); }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    const body = { ...edit, activo: !!edit.activo };
    if (edit.id) await api(`/api/usuarios/${edit.id}`, { method: 'PUT', json: body });
    else         await api(`/api/usuarios`, { method: 'POST', json: body });
    setOpen(false); load();
  }

  async function remove(u: Usuario) {
    if (!confirm(`¿Eliminar usuario "${u.email}"?`)) return;
    await api(`/api/usuarios/${u.id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div>
      <div className="flex justify-end mb-3">
        <button className="btn-primary" onClick={() => { setEdit({ rol: 'comercial', activo: true }); setOpen(true); }}>+ Nuevo usuario</button>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800">
              <th className="th">Nombre</th>
              <th className="th">Email</th>
              <th className="th">Rol</th>
              <th className="th">Activo</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id} className="border-b border-slate-100 dark:border-slate-800/50">
                <td className="td">{u.nombre}</td>
                <td className="td">{u.email}</td>
                <td className="td capitalize">{u.rol}</td>
                <td className="td">{u.activo ? '✓' : '—'}</td>
                <td className="td text-right whitespace-nowrap">
                  <button className="text-brand-600 hover:underline text-sm mr-3" onClick={() => { setEdit({ ...u, password: '' }); setOpen(true); }}>Editar</button>
                  <button className="text-rose-600 hover:underline text-sm" onClick={() => remove(u)}>×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} title={edit.id ? 'Editar usuario' : 'Nuevo usuario'} onClose={() => setOpen(false)}
        footer={<>
          <button className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
          <button className="btn-primary" form="form-usr">Guardar</button>
        </>}>
        <form id="form-usr" onSubmit={save} className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label">Nombre *</label>
            <input className="input" required value={edit.nombre ?? ''} onChange={(e) => setEdit({ ...edit, nombre: e.target.value })} />
          </div>
          <div>
            <label className="label">Email *</label>
            <input className="input" type="email" required value={edit.email ?? ''} onChange={(e) => setEdit({ ...edit, email: e.target.value })} />
          </div>
          <div>
            <label className="label">{edit.id ? 'Nueva contraseña (opcional)' : 'Contraseña *'}</label>
            <input className="input" type="password" required={!edit.id} value={edit.password ?? ''} onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
          </div>
          <div>
            <label className="label">Rol</label>
            <select className="input" value={edit.rol} onChange={(e) => setEdit({ ...edit, rol: e.target.value })}>
              <option value="admin">Administrador</option>
              <option value="comercial">Comercial</option>
            </select>
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!edit.activo} onChange={(e) => setEdit({ ...edit, activo: e.target.checked })} />
              Activo
            </label>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ───────────────────────────────── CONFIG ─────────────────────────────────────
function ConfigTab() {
  const [cfg, setCfg] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => { api<Record<string, string>>('/api/config').then(setCfg); }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    await api('/api/config', { method: 'PUT', json: cfg });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <form onSubmit={save} className="card p-5 max-w-2xl space-y-4">
      <div>
        <label className="label">Nombre de la empresa</label>
        <input className="input" value={cfg.empresa_nombre ?? ''} onChange={(e) => setCfg({ ...cfg, empresa_nombre: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">CIF / NIF</label>
          <input className="input" value={cfg.empresa_cif ?? ''} onChange={(e) => setCfg({ ...cfg, empresa_cif: e.target.value })} />
        </div>
        <div>
          <label className="label">IVA por defecto (%)</label>
          <input className="input" type="number" step="0.01" value={cfg.iva ?? ''} onChange={(e) => setCfg({ ...cfg, iva: e.target.value })} />
        </div>
      </div>
      <div>
        <label className="label">Dirección</label>
        <input className="input" value={cfg.empresa_direccion ?? ''} onChange={(e) => setCfg({ ...cfg, empresa_direccion: e.target.value })} />
      </div>
      <div className="flex justify-end items-center gap-3">
        {saved && <span className="text-emerald-600 text-sm">✓ Guardado</span>}
        <button className="btn-primary">Guardar configuración</button>
      </div>
    </form>
  );
}
