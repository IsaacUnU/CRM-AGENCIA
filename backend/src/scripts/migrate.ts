import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { pool } from '../db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sql = readFileSync(resolve(__dirname, '../migrations.sql'), 'utf8');

(async () => {
  console.log('[migrate] running schema + seed');
  await pool.query(sql);
  console.log('[migrate] done');
  await pool.end();
})().catch((e) => {
  console.error('[migrate] failed:', e);
  process.exit(1);
});
