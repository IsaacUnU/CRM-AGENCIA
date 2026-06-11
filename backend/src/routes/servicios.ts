import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { wrap } from '../utils/async.js';
import { HttpError } from '../middleware/error.js';

const r = Router();
r.use(requireAuth);

const schema = z.object({
  categoria: z.string().min(1),
  nombre: z.string().min(1),
  descripcion: z.string().nullish(),
  coste: z.coerce.number().nonnegative(),
  precio: z.coerce.number().nonnegative(),
  activo: z.boolean().default(true),
  orden: z.coerce.number().int().default(0),
});

r.get('/', wrap(async (_req, res) => {
  const { rows } = await query(
    `SELECT *, (precio - coste) AS beneficio FROM servicios ORDER BY categoria, orden, nombre`,
  );
  res.json(rows);
}));

r.post('/', requireRole('admin'), wrap(async (req, res) => {
  const b = schema.parse(req.body);
  const { rows } = await query(
    `INSERT INTO servicios (categoria, nombre, descripcion, coste, precio, activo, orden)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [b.categoria, b.nombre, b.descripcion, b.coste, b.precio, b.activo, b.orden],
  );
  res.status(201).json(rows[0]);
}));

r.put('/:id', requireRole('admin'), wrap(async (req, res) => {
  const b = schema.parse(req.body);
  const { rows } = await query(
    `UPDATE servicios SET categoria=$1, nombre=$2, descripcion=$3, coste=$4, precio=$5, activo=$6, orden=$7
     WHERE id=$8 RETURNING *`,
    [b.categoria, b.nombre, b.descripcion, b.coste, b.precio, b.activo, b.orden, req.params.id],
  );
  if (!rows[0]) throw new HttpError(404, 'NotFound');
  res.json(rows[0]);
}));

r.delete('/:id', requireRole('admin'), wrap(async (req, res) => {
  await query('DELETE FROM servicios WHERE id = $1', [req.params.id]);
  res.status(204).end();
}));

export default r;
