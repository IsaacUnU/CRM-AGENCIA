import { Router } from 'express';
import { z } from 'zod';
import { query, tx } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { wrap } from '../utils/async.js';
import { HttpError } from '../middleware/error.js';
import { generarFacturaPDF } from '../utils/pdf.js';

const r = Router();
r.use(requireAuth);

const lineaSchema = z.object({
  nombre: z.string().min(1),
  cantidad: z.coerce.number().int().min(1).default(1),
  precio_unit: z.coerce.number().nonnegative(),
});

const schema = z.object({
  cliente_id: z.string().uuid(),
  proyecto_id: z.string().uuid().nullish(),
  fecha: z.string().optional(),
  estado: z.enum(['pendiente','pagada','vencida','anulada']).default('pendiente'),
  iva_pct: z.coerce.number().nonnegative().default(21),
  notas: z.string().nullish(),
  lineas: z.array(lineaSchema).min(1),
});

function totales(lineas: { cantidad: number; precio_unit: number }[], iva_pct: number) {
  const subtotal = +lineas.reduce((a, l) => a + l.cantidad * l.precio_unit, 0).toFixed(2);
  const iva      = +(subtotal * iva_pct / 100).toFixed(2);
  const total    = +(subtotal + iva).toFixed(2);
  return { subtotal, iva, total };
}

r.get('/', wrap(async (_req, res) => {
  const { rows } = await query(`
    SELECT f.*, c.nombre_negocio AS cliente_nombre,
      COALESCE((SELECT SUM(importe) FROM pagos WHERE factura_id = f.id),0) AS pagado
    FROM facturas f JOIN clientes c ON c.id = f.cliente_id
    ORDER BY f.created_at DESC
  `);
  res.json(rows);
}));

r.get('/:id', wrap(async (req, res) => {
  const { rows: f } = await query(`
    SELECT f.*, c.nombre_negocio, c.direccion, c.ciudad, c.email AS cliente_email, c.persona_contacto
    FROM facturas f JOIN clientes c ON c.id = f.cliente_id WHERE f.id = $1
  `, [req.params.id]);
  if (!f[0]) throw new HttpError(404, 'NotFound');
  const { rows: lineas } = await query('SELECT * FROM factura_lineas WHERE factura_id = $1', [req.params.id]);
  const { rows: pagos } = await query('SELECT * FROM pagos WHERE factura_id = $1 ORDER BY fecha', [req.params.id]);
  res.json({ ...f[0], lineas, pagos });
}));

r.post('/', wrap(async (req, res) => {
  const b = schema.parse(req.body);
  const t = totales(b.lineas, b.iva_pct);
  const id = await tx(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO facturas (cliente_id, proyecto_id, fecha, estado, iva_pct, iva, subtotal, total, notas)
       VALUES ($1,$2,COALESCE($3::date,CURRENT_DATE),$4,$5,$6,$7,$8,$9) RETURNING id`,
      [b.cliente_id, b.proyecto_id, b.fecha ?? null, b.estado, b.iva_pct, t.iva, t.subtotal, t.total, b.notas],
    );
    for (const l of b.lineas) {
      await client.query(
        `INSERT INTO factura_lineas (factura_id, nombre, cantidad, precio_unit) VALUES ($1,$2,$3,$4)`,
        [rows[0].id, l.nombre, l.cantidad, l.precio_unit],
      );
    }
    return rows[0].id;
  });
  res.status(201).json({ id });
}));

r.put('/:id', wrap(async (req, res) => {
  const b = schema.parse(req.body);
  const t = totales(b.lineas, b.iva_pct);
  await tx(async (client) => {
    const { rowCount } = await client.query(
      `UPDATE facturas SET cliente_id=$1, proyecto_id=$2, fecha=COALESCE($3::date,fecha), estado=$4,
        iva_pct=$5, iva=$6, subtotal=$7, total=$8, notas=$9 WHERE id=$10`,
      [b.cliente_id, b.proyecto_id, b.fecha ?? null, b.estado, b.iva_pct, t.iva, t.subtotal, t.total, b.notas, req.params.id],
    );
    if (rowCount === 0) throw new HttpError(404, 'NotFound');
    await client.query('DELETE FROM factura_lineas WHERE factura_id=$1', [req.params.id]);
    for (const l of b.lineas) {
      await client.query(
        `INSERT INTO factura_lineas (factura_id, nombre, cantidad, precio_unit) VALUES ($1,$2,$3,$4)`,
        [req.params.id, l.nombre, l.cantidad, l.precio_unit],
      );
    }
  });
  res.json({ ok: true });
}));

r.delete('/:id', wrap(async (req, res) => {
  await query('DELETE FROM facturas WHERE id = $1', [req.params.id]);
  res.status(204).end();
}));

r.post('/:id/pagos', wrap(async (req, res) => {
  const { importe, fecha, metodo, notas } = req.body ?? {};
  const { rows } = await query(
    `INSERT INTO pagos (factura_id, importe, fecha, metodo, notas)
     VALUES ($1,$2,COALESCE($3::date,CURRENT_DATE),$4,$5) RETURNING *`,
    [req.params.id, importe, fecha ?? null, metodo, notas],
  );
  res.status(201).json(rows[0]);
}));

r.get('/:id/pdf', wrap(async (req, res) => {
  const { rows: f } = await query(`
    SELECT f.*, c.nombre_negocio, c.direccion, c.ciudad, c.email AS cliente_email, c.persona_contacto
    FROM facturas f JOIN clientes c ON c.id = f.cliente_id WHERE f.id = $1
  `, [req.params.id]);
  if (!f[0]) throw new HttpError(404, 'NotFound');
  const { rows: lineas } = await query('SELECT * FROM factura_lineas WHERE factura_id = $1', [req.params.id]);
  const { rows: cfg } = await query('SELECT clave, valor FROM config');
  const config = Object.fromEntries(cfg.map((c: any) => [c.clave, c.valor]));
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="factura-${f[0].numero}.pdf"`);
  generarFacturaPDF(res, f[0], lineas, config);
}));

export default r;
