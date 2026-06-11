import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { wrap } from '../utils/async.js';

const r = Router();
r.use(requireAuth);

const num = (v: any) => Number(v ?? 0);

r.get('/', wrap(async (_req, res) => {
  // Agregación en JS (compatible con Postgres real y con pg-mem)
  const [cliR, preR, proR, facR] = await Promise.all([
    query<any>(`SELECT estado FROM clientes`),
    query<any>(`SELECT estado, total, beneficio, fecha FROM presupuestos`),
    query<any>(`SELECT estado FROM proyectos`),
    query<any>(`SELECT estado, total FROM facturas`),
  ]);

  const clientes = {
    total:       cliR.rows.length,
    potenciales: cliR.rows.filter((c) => c.estado === 'lead' || c.estado === 'contactado').length,
    clientes:    cliR.rows.filter((c) => c.estado === 'cliente').length,
    finalizados: cliR.rows.filter((c) => c.estado === 'finalizado').length,
  };

  const presupuestos = {
    enviados:             preR.rows.filter((p) => p.estado === 'enviado').length,
    aceptados:            preR.rows.filter((p) => p.estado === 'aceptado').length,
    facturacion_estimada: preR.rows.filter((p) => p.estado === 'aceptado').reduce((a, p) => a + num(p.total), 0),
    beneficio_estimado:   preR.rows.filter((p) => p.estado === 'aceptado').reduce((a, p) => a + num(p.beneficio), 0),
  };

  const proyectos = {
    total:      proR.rows.length,
    activos:    proR.rows.filter((p) => p.estado !== 'entregado').length,
    entregados: proR.rows.filter((p) => p.estado === 'entregado').length,
  };

  const facturacion = {
    cobrado:        facR.rows.filter((f) => f.estado === 'pagada').reduce((a, f) => a + num(f.total), 0),
    pendiente:      facR.rows.filter((f) => f.estado === 'pendiente').reduce((a, f) => a + num(f.total), 0),
    num_pendientes: facR.rows.filter((f) => f.estado === 'pendiente').length,
  };

  // Serie mensual: últimos 12 meses
  const ahora = new Date();
  const meses: string[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
    meses.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  const buckets = new Map(meses.map((m) => [m, { mes: m, total: 0, beneficio: 0 }]));
  for (const p of preR.rows) {
    if (p.estado !== 'aceptado' || !p.fecha) continue;
    const d = new Date(p.fecha);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const b = buckets.get(key);
    if (b) {
      b.total += num(p.total);
      b.beneficio += num(p.beneficio);
    }
  }
  const serie_mensual = [...buckets.values()];

  res.json({ clientes, presupuestos, proyectos, facturacion, serie_mensual });
}));

export default r;
