import { Router } from 'express';
import { z } from 'zod';
import { query, tx } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { wrap } from '../utils/async.js';
import { HttpError } from '../middleware/error.js';
import { calcTotales } from '../utils/presupuestoCalc.js';
import { generarPresupuestoPDF } from '../utils/pdf.js';

const r = Router();
r.use(requireAuth);

const lineaSchema = z.object({
  servicio_id: z.string().uuid().nullish(),
  nombre: z.string().min(1),
  cantidad: z.coerce.number().int().min(1).default(1),
  coste_unit: z.coerce.number().nonnegative().default(0),
  precio_unit: z.coerce.number().nonnegative(),
});

const schema = z.object({
  cliente_id: z.string().uuid(),
  fecha: z.string().optional(),
  estado: z.enum(['borrador','enviado','aceptado','rechazado']).default('borrador'),
  iva_pct: z.coerce.number().nonnegative().default(21),
  notas: z.string().nullish(),
  lineas: z.array(lineaSchema).min(1),
});

r.get('/', wrap(async (_req, res) => {
  const { rows } = await query(`
    SELECT p.*, c.nombre_negocio AS cliente_nombre
    FROM presupuestos p
    JOIN clientes c ON c.id = p.cliente_id
    ORDER BY p.created_at DESC LIMIT 500
  `);
  res.json(rows);
}));

r.get('/:id', wrap(async (req, res) => {
  const { rows: p } = await query(`
    SELECT p.*, c.nombre_negocio AS cliente_nombre, c.direccion, c.ciudad, c.email AS cliente_email
    FROM presupuestos p JOIN clientes c ON c.id = p.cliente_id WHERE p.id = $1
  `, [req.params.id]);
  if (!p[0]) throw new HttpError(404, 'NotFound');
  const { rows: lineas } = await query(
    `SELECT * FROM presupuesto_lineas WHERE presupuesto_id = $1`,
    [req.params.id],
  );
  res.json({ ...p[0], lineas });
}));

async function persist(b: z.infer<typeof schema>, id: string | null, usuario_id: string) {
  const totals = calcTotales(b.lineas, b.iva_pct);
  return tx(async (client) => {
    let presupuestoId = id;
    if (id) {
      const { rowCount } = await client.query(
        `UPDATE presupuestos
         SET cliente_id=$1, fecha=COALESCE($2::date, fecha), estado=$3, iva_pct=$4, notas=$5,
             subtotal=$6, iva=$7, total=$8, coste_total=$9, beneficio=$10
         WHERE id=$11`,
        [b.cliente_id, b.fecha ?? null, b.estado, b.iva_pct, b.notas,
         totals.subtotal, totals.iva, totals.total, totals.coste_total, totals.beneficio, id],
      );
      if (rowCount === 0) throw new HttpError(404, 'NotFound');
      await client.query(`DELETE FROM presupuesto_lineas WHERE presupuesto_id=$1`, [id]);
    } else {
      const { rows } = await client.query(
        `INSERT INTO presupuestos (cliente_id, usuario_id, fecha, estado, iva_pct, notas, subtotal, iva, total, coste_total, beneficio)
         VALUES ($1,$2,COALESCE($3::date,CURRENT_DATE),$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
        [b.cliente_id, usuario_id, b.fecha ?? null, b.estado, b.iva_pct, b.notas,
         totals.subtotal, totals.iva, totals.total, totals.coste_total, totals.beneficio],
      );
      presupuestoId = rows[0].id;
    }
    for (const l of b.lineas) {
      await client.query(
        `INSERT INTO presupuesto_lineas (presupuesto_id, servicio_id, nombre, cantidad, coste_unit, precio_unit)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [presupuestoId, l.servicio_id ?? null, l.nombre, l.cantidad, l.coste_unit, l.precio_unit],
      );
    }
    return presupuestoId!;
  });
}

r.post('/', wrap(async (req, res) => {
  const b = schema.parse(req.body);
  const id = await persist(b, null, req.user!.id);
  res.status(201).json({ id });
}));

r.put('/:id', wrap(async (req, res) => {
  const b = schema.parse(req.body);
  await persist(b, req.params.id, req.user!.id);
  res.json({ ok: true });
}));

r.delete('/:id', wrap(async (req, res) => {
  await query('DELETE FROM presupuestos WHERE id = $1', [req.params.id]);
  res.status(204).end();
}));

r.get('/:id/pdf', wrap(async (req, res) => {
  const { rows: p } = await query(`
    SELECT p.*, c.nombre_negocio, c.direccion, c.ciudad, c.email AS cliente_email, c.persona_contacto
    FROM presupuestos p JOIN clientes c ON c.id = p.cliente_id WHERE p.id = $1
  `, [req.params.id]);
  if (!p[0]) throw new HttpError(404, 'NotFound');
  const { rows: lineas } = await query(
    `SELECT * FROM presupuesto_lineas WHERE presupuesto_id = $1`,
    [req.params.id],
  );
  const { rows: cfg } = await query(`SELECT clave, valor FROM config`);
  const config = Object.fromEntries(cfg.map((c: any) => [c.clave, c.valor]));
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="presupuesto-${p[0].numero}.pdf"`);
  generarPresupuestoPDF(res, p[0], lineas, config);
}));

export default r;
