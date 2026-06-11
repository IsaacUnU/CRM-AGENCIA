import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { wrap } from '../utils/async.js';
import { HttpError } from '../middleware/error.js';

const r = Router();
r.use(requireAuth);

const estados = ['lead','contactado','reunion','presupuesto','negociacion','cliente','finalizado'] as const;

const baseSchema = z.object({
  nombre_negocio: z.string().min(1),
  persona_contacto: z.string().nullish(),
  telefono: z.string().nullish(),
  email: z.string().email().nullish().or(z.literal('').transform(() => null)),
  direccion: z.string().nullish(),
  ciudad: z.string().nullish(),
  sector: z.string().nullish(),
  estado: z.enum(estados).default('lead'),
  notas: z.string().nullish(),
});

r.get('/', wrap(async (req, res) => {
  const { q, estado } = req.query as { q?: string; estado?: string };
  const conds: string[] = [];
  const params: any[] = [];
  if (q)      { params.push(`%${q.toLowerCase()}%`); conds.push(`lower(nombre_negocio) LIKE $${params.length}`); }
  if (estado) { params.push(estado); conds.push(`estado = $${params.length}`); }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const { rows } = await query(
    `SELECT * FROM clientes ${where} ORDER BY updated_at DESC LIMIT 500`,
    params,
  );
  res.json(rows);
}));

r.get('/:id', wrap(async (req, res) => {
  const { rows } = await query('SELECT * FROM clientes WHERE id = $1', [req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'NotFound');
  res.json(rows[0]);
}));

r.post('/', wrap(async (req, res) => {
  const body = baseSchema.parse(req.body);
  const { rows } = await query(
    `INSERT INTO clientes (nombre_negocio, persona_contacto, telefono, email, direccion, ciudad, sector, estado, notas, asignado_a)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [body.nombre_negocio, body.persona_contacto, body.telefono, body.email, body.direccion, body.ciudad, body.sector, body.estado, body.notas, req.user!.id],
  );
  res.status(201).json(rows[0]);
}));

r.put('/:id', wrap(async (req, res) => {
  const body = baseSchema.parse(req.body);
  const { rows } = await query(
    `UPDATE clientes SET nombre_negocio=$1, persona_contacto=$2, telefono=$3, email=$4, direccion=$5, ciudad=$6, sector=$7, estado=$8, notas=$9, updated_at=NOW()
     WHERE id=$10 RETURNING *`,
    [body.nombre_negocio, body.persona_contacto, body.telefono, body.email, body.direccion, body.ciudad, body.sector, body.estado, body.notas, req.params.id],
  );
  if (!rows[0]) throw new HttpError(404, 'NotFound');
  res.json(rows[0]);
}));

r.delete('/:id', wrap(async (req, res) => {
  await query('DELETE FROM clientes WHERE id = $1', [req.params.id]);
  res.status(204).end();
}));

export default r;
