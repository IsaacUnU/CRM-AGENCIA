import { FormEvent, useEffect, useState } from 'react';
import { api } from '../lib/api';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';
import { fmtDateTime } from '../lib/format';

interface Tarea {
  id: string;
  titulo: string;
  descripcion: string | null;
  cliente_id: string | null;
  cliente_nombre: string | null;
  asignado_a: string | null;
  asignado_nombre: string | null;
  fecha: string | null;
  prioridad: 'baja'|'media'|'alta';
  completada: boolean;
  tipo: 'tarea'|'reunion'|'recordatorio';
}

const prioColor = { baja: 'text-slate-500', media: 'text-amber-500', alta: 'text-rose-500' };
const tipoIcon  = { tarea: '✓', reunion: '☎', recordatorio: '⏰' };

const empty: Partial<Tarea> = { tipo: 'tarea', prioridad: 'media' };

export default function Tareas() {
  const [items, setItems] = useState<Tarea[]>([]);
  const [clientes, setClientes] = useState<{ id: string; nombre_negocio: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Partial<Tarea>>(empty);

  async function load() {
    const [t, c] = await Promise.all([
      api<Tarea[]>('/api/tareas'),
      api<any[]>('/api/clientes'),
    ]);
    setItems(t);
    setClientes(c);
  }
  useEffect(() => { load(); }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    const body = { ...edit, cliente_id: edit.cliente_id || null, fecha: edit.fecha || null };
    if (edit.id) await api(`/api/tareas/${edit.id}`, { method: 'PUT', json: body });
    else         await api(`/api/tareas`, { method: 'POST', json: body });
    setOpen(false); setEdit(empty); load();
  }

  async function toggle(t: Tarea) {
    await api(`/api/tareas/${t.id}`, { method: 'PUT', json: { ...t, completada: !t.completada } });
    load();
  }

  async function remove(t: Tarea) {
    if (!confirm('¿Eliminar?')) return;
    await api(`/api/tareas/${t.id}`, { method: 'DELETE' });
    load();
  }

  const hoy        = items.filter((t) => !t.completada && t.fecha && new Date(t.fecha).toDateString() === new Date().toDateString());
  const proximas   = items.filter((t) => !t.completada && (!t.fecha || new Date(t.fecha).toDateString() !== new Date().toDateString()));
  const completas  = items.filter((t) => t.completada);

  function renderList(list: Tarea[], titulo: string) {
    return (
      <div className="card">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex justify-between">
          <h3 className="font-semibold">{titulo}</h3>
          <span className="text-xs text-slate-500">{list.length}</span>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/50">
          {list.map((t) => (
            <div key={t.id} className="px-4 py-3 flex items-center gap-3 group">
              <input type="checkbox" checked={t.completada} onChange={() => toggle(t)} className="w-4 h-4" />
              <div className="flex-1 min-w-0">
                <div className={`text-sm flex items-center gap-2 ${t.completada ? 'line-through text-slate-400' : ''}`}>
                  <span>{tipoIcon[t.tipo]}</span>
                  <span className="font-medium">{t.titulo}</span>
                  <span className={`text-xs ${prioColor[t.prioridad]}`}>● {t.prioridad}</span>
                </div>
                <div className="text-xs text-slate-500 flex gap-2 mt-0.5">
                  {t.cliente_nombre && <span>{t.cliente_nombre}</span>}
                  {t.fecha && <span>· {fmtDateTime(t.fecha)}</span>}
                  {t.asignado_nombre && <span>· {t.asignado_nombre}</span>}
                </div>
              </div>
              <button className="text-brand-600 text-xs opacity-0 group-hover:opacity-100" onClick={() => { setEdit(t); setOpen(true); }}>Editar</button>
              <button className="text-rose-500 text-xs opacity-0 group-hover:opacity-100" onClick={() => remove(t)}>×</button>
            </div>
          ))}
          {list.length === 0 && <div className="px-4 py-6 text-center text-sm text-slate-500">Vacío</div>}
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Tareas y agenda"
        right={<button className="btn-primary" onClick={() => { setEdit(empty); setOpen(true); }}>+ Nueva tarea</button>}
      />
      <div className="grid lg:grid-cols-3 gap-4">
        {renderList(hoy,       'Hoy')}
        {renderList(proximas,  'Próximas')}
        {renderList(completas, 'Completadas')}
      </div>

      <Modal open={open} title={edit.id ? 'Editar tarea' : 'Nueva tarea'} size="lg"
        onClose={() => setOpen(false)}
        footer={<>
          <button className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
          <button className="btn-primary" form="form-tar">Guardar</button>
        </>}>
        <form id="form-tar" onSubmit={save} className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label">Título *</label>
            <input className="input" required value={edit.titulo ?? ''} onChange={(e) => setEdit({ ...edit, titulo: e.target.value })} />
          </div>
          <div>
            <label className="label">Tipo</label>
            <select className="input" value={edit.tipo ?? 'tarea'} onChange={(e) => setEdit({ ...edit, tipo: e.target.value as any })}>
              <option value="tarea">Tarea</option>
              <option value="reunion">Reunión</option>
              <option value="recordatorio">Recordatorio</option>
            </select>
          </div>
          <div>
            <label className="label">Prioridad</label>
            <select className="input" value={edit.prioridad ?? 'media'} onChange={(e) => setEdit({ ...edit, prioridad: e.target.value as any })}>
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
            </select>
          </div>
          <div>
            <label className="label">Fecha / hora</label>
            <input className="input" type="datetime-local" value={edit.fecha?.slice(0, 16) ?? ''} onChange={(e) => setEdit({ ...edit, fecha: e.target.value })} />
          </div>
          <div>
            <label className="label">Cliente</label>
            <select className="input" value={edit.cliente_id ?? ''} onChange={(e) => setEdit({ ...edit, cliente_id: e.target.value || null })}>
              <option value="">—</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre_negocio}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="label">Descripción</label>
            <textarea className="input" rows={3} value={edit.descripcion ?? ''} onChange={(e) => setEdit({ ...edit, descripcion: e.target.value })} />
          </div>
        </form>
      </Modal>
    </div>
  );
}
