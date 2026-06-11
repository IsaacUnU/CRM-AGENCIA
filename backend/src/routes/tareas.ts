import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { wrap } from '../utils/async.js';
import { HttpError } from '../middleware/error.js';

const r = Router();
r.use(requireAuth);

const schema = z.object({
  titulo: z.string().min(1),
  descripcion: z.string().nullish(),
  cliente_id: z.string().uuid().nullish(),
  proyecto_id: z.string().uuid().nullish(),
  asignado_a: z.string().uuid().nullish(),
  fecha: z.string().nullish(),
  prioridad: z.enum(['baja','media','alta']).default('media'),
  completada: z.boolean().default(false),
  tipo: z.enum(['tarea','reunion','recordatorio']).default('tarea'),
});

r.get('/', wrap(async (req, res) => {
  const { desde, hasta, asignado_a } = req.query as Record<string,string|undefined>;
  const conds: string[] = []; const params: any[] = [];
  if (desde)      { params.push(desde); conds.push(`fecha >= $${params.length}`); }
  if (hasta)      { params.push(hasta); conds.push(`fecha <= $${params.length}`); }
  if (asignado_a) { params.push(asignado_a); conds.push(`asignado_a = $${params.length}`); }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const { rows } = await query(`
    SELECT t.*, c.nombre_negocio AS cliente_nombre, u.nombre AS asignado_nombre
    FROM tareas t
    LEFT JOIN clientes c ON c.id = t.cliente_id
    LEFT JOIN usuarios u ON u.id = t.asignado_a
    ${where}
    ORDER BY t.fecha NULLS LAST, t.created_at DESC
    LIMIT 500
  `, params);
  res.json(rows);
}));

r.post('/', wrap(async (req, res) => {
  const b = schema.parse(req.body);
  const { rows } = await query(
    `INSERT INTO tareas (titulo, descripcion, cliente_id, proyecto_id, asignado_a, fecha, prioridad, completada, tipo)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [b.titulo, b.descripcion, b.cliente_id, b.proyecto_id, b.asignado_a ?? req.user!.id, b.fecha, b.prioridad, b.completada, b.tipo],
  );
  res.status(201).json(rows[0]);
}));

r.put('/:id', wrap(async (req, res) => {
  const b = schema.parse(req.body);
  const { rows } = await query(
    `UPDATE tareas SET titulo=$1, descripcion=$2, cliente_id=$3, proyecto_id=$4, asignado_a=$5,
       fecha=$6, prioridad=$7, completada=$8, tipo=$9 WHERE id=$10 RETURNING *`,
    [b.titulo, b.descripcion, b.cliente_id, b.proyecto_id, b.asignado_a, b.fecha, b.prioridad, b.completada, b.tipo, req.params.id],
  );
  if (!rows[0]) throw new HttpError(404, 'NotFound');
  res.json(rows[0]);
}));

r.delete('/:id', wrap(async (req, res) => {
  await query('DELETE FROM tareas WHERE id = $1', [req.params.id]);
  res.status(204).end();
}));

export default r;
