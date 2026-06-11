import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { wrap } from '../utils/async.js';
import { HttpError } from '../middleware/error.js';

const r = Router();
r.use(requireAuth);

const estados = ['pendiente','diseno','desarrollo','revision','entregado'] as const;

const schema = z.object({
  cliente_id: z.string().uuid(),
  presupuesto_id: z.string().uuid().nullish(),
  nombre: z.string().min(1),
  estado: z.enum(estados).default('pendiente'),
  fecha_inicio: z.string().nullish(),
  fecha_entrega: z.string().nullish(),
  notas: z.string().nullish(),
});

r.get('/', wrap(async (_req, res) => {
  const { rows } = await query(`
    SELECT p.*, c.nombre_negocio AS cliente_nombre
    FROM proyectos p JOIN clientes c ON c.id = p.cliente_id
    ORDER BY p.created_at DESC
  `);
  res.json(rows);
}));

r.get('/:id', wrap(async (req, res) => {
  const { rows } = await query(`
    SELECT p.*, c.nombre_negocio AS cliente_nombre
    FROM proyectos p JOIN clientes c ON c.id = p.cliente_id WHERE p.id = $1
  `, [req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'NotFound');
  const { rows: archivos } = await query('SELECT * FROM proyecto_archivos WHERE proyecto_id = $1', [req.params.id]);
  res.json({ ...rows[0], archivos });
}));

r.post('/', wrap(async (req, res) => {
  const b = schema.parse(req.body);
  const { rows } = await query(
    `INSERT INTO proyectos (cliente_id, presupuesto_id, nombre, estado, fecha_inicio, fecha_entrega, notas)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [b.cliente_id, b.presupuesto_id, b.nombre, b.estado, b.fecha_inicio, b.fecha_entrega, b.notas],
  );
  res.status(201).json(rows[0]);
}));

r.put('/:id', wrap(async (req, res) => {
  const b = schema.parse(req.body);
  const { rows } = await query(
    `UPDATE proyectos SET cliente_id=$1, presupuesto_id=$2, nombre=$3, estado=$4, fecha_inicio=$5, fecha_entrega=$6, notas=$7
     WHERE id=$8 RETURNING *`,
    [b.cliente_id, b.presupuesto_id, b.nombre, b.estado, b.fecha_inicio, b.fecha_entrega, b.notas, req.params.id],
  );
  if (!rows[0]) throw new HttpError(404, 'NotFound');
  res.json(rows[0]);
}));

r.delete('/:id', wrap(async (req, res) => {
  await query('DELETE FROM proyectos WHERE id = $1', [req.params.id]);
  res.status(204).end();
}));

export default r;
