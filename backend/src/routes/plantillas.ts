import { Router } from 'express';
import { z } from 'zod';
import { query, tx } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { wrap } from '../utils/async.js';
import { HttpError } from '../middleware/error.js';

const r = Router();
r.use(requireAuth);

const schema = z.object({
  nombre: z.string().min(1),
  descripcion: z.string().nullish(),
  servicios: z.array(z.object({
    servicio_id: z.string().uuid(),
    cantidad: z.coerce.number().int().min(1).default(1),
  })).default([]),
});

r.get('/', wrap(async (_req, res) => {
  const { rows: plantillas } = await query('SELECT * FROM plantillas ORDER BY nombre');
  const { rows: links } = await query(`
    SELECT ps.plantilla_id, ps.servicio_id, ps.cantidad,
           s.nombre, s.categoria, s.coste, s.precio
    FROM plantilla_servicios ps
    JOIN servicios s ON s.id = ps.servicio_id
  `);
  const byPlantilla = new Map<string, any[]>();
  for (const l of links) {
    const arr = byPlantilla.get(l.plantilla_id) ?? [];
    arr.push(l);
    byPlantilla.set(l.plantilla_id, arr);
  }
  res.json(plantillas.map((p: any) => ({ ...p, servicios: byPlantilla.get(p.id) ?? [] })));
}));

r.post('/', requireRole('admin'), wrap(async (req, res) => {
  const b = schema.parse(req.body);
  const result = await tx(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO plantillas (nombre, descripcion) VALUES ($1,$2) RETURNING *`,
      [b.nombre, b.descripcion],
    );
    const p = rows[0];
    for (const s of b.servicios) {
      await client.query(
        `INSERT INTO plantilla_servicios (plantilla_id, servicio_id, cantidad) VALUES ($1,$2,$3)`,
        [p.id, s.servicio_id, s.cantidad],
      );
    }
    return p;
  });
  res.status(201).json(result);
}));

r.put('/:id', requireRole('admin'), wrap(async (req, res) => {
  const b = schema.parse(req.body);
  const id = req.params.id;
  const result = await tx(async (client) => {
    const { rows } = await client.query(
      `UPDATE plantillas SET nombre=$1, descripcion=$2 WHERE id=$3 RETURNING *`,
      [b.nombre, b.descripcion, id],
    );
    if (!rows[0]) throw new HttpError(404, 'NotFound');
    await client.query(`DELETE FROM plantilla_servicios WHERE plantilla_id=$1`, [id]);
    for (const s of b.servicios) {
      await client.query(
        `INSERT INTO plantilla_servicios (plantilla_id, servicio_id, cantidad) VALUES ($1,$2,$3)`,
        [id, s.servicio_id, s.cantidad],
      );
    }
    return rows[0];
  });
  res.json(result);
}));

r.delete('/:id', requireRole('admin'), wrap(async (req, res) => {
  await query('DELETE FROM plantillas WHERE id = $1', [req.params.id]);
  res.status(204).end();
}));

export default r;
