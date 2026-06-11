import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../db.js';
import { HttpError } from '../middleware/error.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { wrap } from '../utils/async.js';

const r = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

r.post('/login', wrap(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const { rows } = await query(
    'SELECT id, nombre, email, password_hash, rol, activo FROM usuarios WHERE email = $1',
    [email.toLowerCase()],
  );
  const u = rows[0];
  if (!u || !u.activo) throw new HttpError(401, 'InvalidCredentials');
  const ok = await bcrypt.compare(password, u.password_hash);
  if (!ok) throw new HttpError(401, 'InvalidCredentials');
  const user = { id: u.id, email: u.email, rol: u.rol, nombre: u.nombre };
  const token = signToken(user);
  res.json({ token, user });
}));

r.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default r;
