import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { eur } from '../lib/format';
import PageHeader from '../components/PageHeader';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar, Legend,
} from 'recharts';

interface Data {
  clientes:    { total: number; potenciales: number; clientes: number; finalizados: number };
  presupuestos:{ enviados: number; aceptados: number; facturacion_estimada: string; beneficio_estimado: string };
  proyectos:   { total: number; activos: number; entregados: number };
  facturacion: { cobrado: string; pendiente: string; num_pendientes: number };
  serie_mensual: { mes: string; total: string; beneficio: string }[];
}

function KPI({ label, value, hint, accent }: { label: string; value: string; hint?: string; accent?: string }) {
  return (
    <div className="card p-4">
      <div className="text-xs uppercase tracking-wider text-slate-500">{label}</div>
      <div className={`text-2xl font-bold mt-1 ${accent ?? ''}`}>{value}</div>
      {hint && <div className="text-xs text-slate-500 mt-1">{hint}</div>}
    </div>
  );
}

export default function Dashboard() {
  const [d, setD] = useState<Data | null>(null);

  useEffect(() => { api<Data>('/api/dashboard').then(setD); }, []);

  if (!d) return <div className="text-sm text-slate-500">Cargando…</div>;

  const serie = d.serie_mensual.map((r) => ({
    mes: r.mes,
    Facturación: Number(r.total),
    Beneficio: Number(r.beneficio),
  }));

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Visión general del negocio" />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <KPI label="Clientes"            value={String(d.clientes.total)}                hint={`${d.clientes.clientes} activos`} />
        <KPI label="Potenciales"         value={String(d.clientes.potenciales)} />
        <KPI label="Presupuestos enviados" value={String(d.presupuestos.enviados)}     hint={`${d.presupuestos.aceptados} aceptados`} />
        <KPI label="Proyectos activos"   value={String(d.proyectos.activos)}             hint={`${d.proyectos.entregados} entregados`} />
        <KPI label="Facturación estim."  value={eur(d.presupuestos.facturacion_estimada)} accent="text-brand-600 dark:text-brand-400" />
        <KPI label="Beneficio estim."    value={eur(d.presupuestos.beneficio_estimado)}  accent="text-emerald-600 dark:text-emerald-400" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Facturación mensual (presupuestos aceptados)</h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={serie}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#3367f7" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#3367f7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="mes" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip formatter={(v: any) => eur(v as number)} />
                <Area type="monotone" dataKey="Facturación" stroke="#3367f7" fill="url(#g1)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-4">
          <h3 className="font-semibold mb-3">Beneficio mensual</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={serie}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="mes" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip formatter={(v: any) => eur(v as number)} />
                <Legend />
                <Bar dataKey="Beneficio" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-3 mt-4">
        <KPI label="Cobrado"   value={eur(d.facturacion.cobrado)}   accent="text-emerald-600 dark:text-emerald-400" />
        <KPI label="Pendiente" value={eur(d.facturacion.pendiente)} accent="text-amber-600 dark:text-amber-400" hint={`${d.facturacion.num_pendientes} facturas`} />
        <KPI label="Proyectos finalizados" value={String(d.clientes.finalizados)} />
      </div>
    </div>
  );
}
