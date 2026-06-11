import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { env } from './env.js';

type PoolLike = pg.Pool;

let _pool: PoolLike;

if (env.USE_MEMORY) {
  // Postgres embebido en memoria (sin daemon, datos volátiles)
  const { newDb, DataType } = await import('pg-mem');
  const mem = newDb({ autoCreateForeignKeyIndices: true });

  // Funciones que no existen en pg-mem y que usa el schema/seed
  mem.public.registerFunction({
    name: 'gen_random_uuid',
    returns: DataType.uuid,
    implementation: () => randomUUID(),
    impure: true,
  });

  const adapter: any = mem.adapters.createPg();
  _pool = new adapter.Pool() as unknown as pg.Pool;
  console.log('[db] USING IN-MEMORY POSTGRES (pg-mem) — los datos se pierden al reiniciar');
} else {
  if (!env.DATABASE_URL) {
    throw new Error('USE_MEMORY=0 pero DATABASE_URL no está definido');
  }
  _pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 10 });
  console.log('[db] connected to', env.DATABASE_URL.replace(/:[^:@/]+@/, ':***@'));
}

export const pool = _pool;

export async function query<T = any>(text: string, params?: any[]) {
  return pool.query<T>(text, params);
}

export async function tx<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
