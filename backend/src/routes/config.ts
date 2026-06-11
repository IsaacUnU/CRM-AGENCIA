import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { wrap } from '../utils/async.js';

const r = Router();
r.use(requireAuth);

r.get('/', wrap(async (_req, res) => {
  const { rows } = await query('SELECT clave, valor FROM config');
  res.json(Object.fromEntries(rows.map((c: any) => [c.clave, c.valor])));
}));

const schema = z.record(z.string(), z.string());

r.put('/', requireRole('admin'), wrap(async (req, res) => {
  const body = schema.parse(req.body);
  for (const [clave, valor] of Object.entries(body)) {
    await query(
      `INSERT INTO config (clave, valor) VALUES ($1,$2)
       ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor`,
      [clave, valor],
    );
  }
  res.json({ ok: true });
}));

export default r;
