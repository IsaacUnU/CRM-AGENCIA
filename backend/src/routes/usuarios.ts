import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { wrap } from '../utils/async.js';
import { HttpError } from '../middleware/error.js';

const r = Router();
r.use(requireAuth);

const createSchema = z.object({
  nombre: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  rol: z.enum(['admin','comercial']),
  activo: z.boolean().default(true),
});

const updateSchema = z.object({
  nombre: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6).optional().or(z.literal('').transform(() => undefined)),
  rol: z.enum(['admin','comercial']),
  activo: z.boolean().default(true),
});

r.get('/', requireRole('admin'), wrap(async (_req, res) => {
  const { rows } = await query(
    'SELECT id, nombre, email, rol, activo, created_at FROM usuarios ORDER BY nombre',
  );
  res.json(rows);
}));

r.post('/', requireRole('admin'), wrap(async (req, res) => {
  const b = createSchema.parse(req.body);
  const hash = await bcrypt.hash(b.password, 10);
  const { rows } = await query(
    `INSERT INTO usuarios (nombre, email, password_hash, rol, activo)
     VALUES ($1,$2,$3,$4,$5) RETURNING id, nombre, email, rol, activo, created_at`,
    [b.nombre, b.email.toLowerCase(), hash, b.rol, b.activo],
  );
  res.status(201).json(rows[0]);
}));

r.put('/:id', requireRole('admin'), wrap(async (req, res) => {
  const b = updateSchema.parse(req.body);
  const fields = ['nombre=$1','email=$2','rol=$3','activo=$4'];
  const params: any[] = [b.nombre, b.email.toLowerCase(), b.rol, b.activo];
  if (b.password) {
    const hash = await bcrypt.hash(b.password, 10);
    fields.push(`password_hash=$${params.length + 1}`);
    params.push(hash);
  }
  params.push(req.params.id);
  const { rows } = await query(
    `UPDATE usuarios SET ${fields.join(', ')} WHERE id=$${params.length}
     RETURNING id, nombre, email, rol, activo, created_at`,
    params,
  );
  if (!rows[0]) throw new HttpError(404, 'NotFound');
  res.json(rows[0]);
}));

r.delete('/:id', requireRole('admin'), wrap(async (req, res) => {
  if (req.params.id === req.user!.id) throw new HttpError(400, 'CannotDeleteSelf');
  await query('DELETE FROM usuarios WHERE id = $1', [req.params.id]);
  res.status(204).end();
}));

export default r;
