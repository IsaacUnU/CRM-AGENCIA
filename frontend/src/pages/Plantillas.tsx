import { FormEvent, useEffect, useState } from 'react';
import { api } from '../lib/api';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';
import { useAuth } from '../lib/auth';
import { eur } from '../lib/format';

interface Servicio { id: string; categoria: string; nombre: string; precio: string }
interface Plantilla {
  id: string; nombre: string; descripcion: string | null;
  servicios: { servicio_id: string; cantidad: number; nombre: string; categoria: string; precio: string }[];
}

const empty: Partial<Plantilla> = { nombre: '', descripcion: '', servicios: [] };

export default function Plantillas() {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'admin';
  const [items, setItems] = useState<Plantilla[]>([]);
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Partial<Plantilla>>(empty);

  async function load() {
    const [plt, srv] = await Promise.all([
      api<Plantilla[]>('/api/plantillas'),
      api<Servicio[]>('/api/servicios'),
    ]);
    setItems(plt);
    setServicios(srv);
  }
  useEffect(() => { load(); }, []);

  function toggleServicio(sId: string) {
    const list = edit.servicios ?? [];
    const exists = list.find((x) => x.servicio_id === sId);
    if (exists) {
      setEdit({ ...edit, servicios: list.filter((x) => x.servicio_id !== sId) });
    } else {
      const s = servicios.find((x) => x.id === sId)!;
      setEdit({ ...edit, servicios: [...list, { servicio_id: sId, cantidad: 1, nombre: s.nombre, categoria: s.categoria, precio: s.precio }] });
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const body = {
      nombre: edit.nombre,
      descripcion: edit.descripcion,
      servicios: (edit.servicios ?? []).map((s) => ({ servicio_id: s.servicio_id, cantidad: s.cantidad })),
    };
    if (edit.id) await api(`/api/plantillas/${edit.id}`, { method: 'PUT', json: body });
    else         await api(`/api/plantillas`, { method: 'POST', json: body });
    setOpen(false); setEdit(empty); load();
  }

  async function remove(p: Plantilla) {
    if (!confirm(`¿Eliminar plantilla "${p.nombre}"?`)) return;
    await api(`/api/plantillas/${p.id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div>
      <PageHeader title="Plantillas" subtitle="Servicios preconfigurados por sector"
        right={isAdmin && <button className="btn-primary" onClick={() => { setEdit(empty); setOpen(true); }}>+ Nueva plantilla</button>}
      />

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((p) => {
          const total = p.servicios.reduce((a, s) => a + Number(s.precio) * s.cantidad, 0);
          return (
            <div key={p.id} className="card p-5">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-semibold text-lg">{p.nombre}</h3>
                  {p.descripcion && <p className="text-xs text-slate-500 mt-0.5">{p.descripcion}</p>}
                </div>
                {isAdmin && (
                  <div className="flex gap-2">
                    <button className="text-brand-600 text-xs hover:underline" onClick={() => { setEdit(p); setOpen(true); }}>Editar</button>
                    <button className="text-rose-600 text-xs hover:underline" onClick={() => remove(p)}>×</button>
                  </div>
                )}
              </div>
              <ul className="space-y-1 mt-3">
                {p.servicios.map((s) => (
                  <li key={s.servicio_id} className="text-sm flex justify-between border-b border-slate-100 dark:border-slate-800/50 pb-1">
                    <span>{s.nombre}</span>
                    <span className="text-slate-500">{eur(s.precio)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-between text-sm">
                <span className="text-slate-500">Total estimado</span>
                <span className="font-bold text-brand-600 dark:text-brand-400">{eur(total)}</span>
              </div>
            </div>
          );
        })}
        {items.length === 0 && <div className="text-slate-500 col-span-full text-center py-8">Sin plantillas</div>}
      </div>

      <Modal open={open} title={edit.id ? 'Editar plantilla' : 'Nueva plantilla'} size="xl"
        onClose={() => setOpen(false)}
        footer={<>
          <button className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
          <button className="btn-primary" form="form-plt">Guardar</button>
        </>}>
        <form id="form-plt" onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Nombre *</label>
              <input className="input" required value={edit.nombre ?? ''} onChange={(e) => setEdit({ ...edit, nombre: e.target.value })} />
            </div>
            <div>
              <label className="label">Descripción</label>
              <input className="input" value={edit.descripcion ?? ''} onChange={(e) => setEdit({ ...edit, descripcion: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Servicios incluidos</label>
            <div className="grid md:grid-cols-2 gap-1 max-h-[320px] overflow-auto">
              {servicios.map((s) => {
                const checked = (edit.servicios ?? []).some((x) => x.servicio_id === s.id);
                return (
                  <label key={s.id} className={`flex items-center justify-between gap-2 px-2 py-1 rounded cursor-pointer ${checked ? 'bg-brand-50 dark:bg-brand-900/30' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                    <div className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={checked} onChange={() => toggleServicio(s.id)} />
                      <div>
                        <div>{s.nombre}</div>
                        <div className="text-xs text-slate-500">{s.categoria}</div>
                      </div>
                    </div>
                    <span className="text-xs text-slate-500">{eur(s.precio)}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
