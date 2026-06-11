import bcrypt from 'bcryptjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { pool } from './db.js';
import { env } from './env.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

function findMigrations(): string {
  const candidates = [
    resolve(__dirname, 'migrations.sql'),
    resolve(__dirname, '../src/migrations.sql'),
    resolve(process.cwd(), 'src/migrations.sql'),
    resolve(process.cwd(), 'backend/src/migrations.sql'),
  ];
  for (const p of candidates) {
    try { return readFileSync(p, 'utf8'); } catch {}
  }
  throw new Error('migrations.sql not found');
}

// Divide SQL por ';' fuera de strings — suficiente para nuestro schema simple.
function splitStatements(sql: string): string[] {
  const out: string[] = [];
  let buf = '';
  let inStr = false;
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i];
    if (c === "'") inStr = !inStr;
    if (c === ';' && !inStr) {
      const s = buf.trim();
      if (s) out.push(s);
      buf = '';
      continue;
    }
    buf += c;
  }
  const tail = buf.trim();
  if (tail) out.push(tail);
  return out;
}

export async function bootstrap() {
  // 1) schema + seed (sentencia a sentencia, tolerante a errores)
  let sql = findMigrations();
  if (env.USE_MEMORY) sql = sql.replace(/CREATE EXTENSION[^;]*;/gi, '');

  const statements = splitStatements(sql);
  let ok = 0; let fail = 0;
  for (const stmt of statements) {
    try {
      await pool.query(stmt);
      ok++;
    } catch (e: any) {
      fail++;
      console.error(`[bootstrap] SQL falló:\n${stmt.slice(0, 200)}…\n→ ${e.message}\n`);
    }
  }
  console.log(`[bootstrap] schema/seed → ${ok} ok / ${fail} errores`);

  // 2) admin por defecto
  try {
    const { rows } = await pool.query(`SELECT id FROM usuarios WHERE email = 'admin@crm.local'`);
    if (rows.length === 0) {
      const hash = await bcrypt.hash('admin123', 10);
      await pool.query(
        `INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES ($1,$2,$3,$4)`,
        ['Administrador', 'admin@crm.local', hash, 'admin'],
      );
      console.log('[bootstrap] ✓ admin@crm.local creado (password: admin123)');
    } else {
      console.log('[bootstrap] ✓ admin@crm.local ya existe');
    }
  } catch (e: any) {
    console.error('[bootstrap] ✗ NO SE PUDO CREAR EL ADMIN:', e.message);
    console.error('[bootstrap]   tabla usuarios probablemente no existe — revisa los errores SQL arriba');
  }
}
