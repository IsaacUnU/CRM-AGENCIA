import dotenv from 'dotenv';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Carga .env desde varias rutas comunes (raíz del proyecto, backend/, etc.)
for (const p of [
  resolve(process.cwd(), '.env'),
  resolve(process.cwd(), '../.env'),
  resolve(process.cwd(), '../../.env'),
]) {
  if (existsSync(p)) dotenv.config({ path: p });
}

// Por DEFECTO va a memoria. Solo conecta a Postgres real si USE_MEMORY=0 explícito.
const useMemory = process.env.USE_MEMORY !== '0';

export const env = {
  PORT: parseInt(process.env.PORT ?? '4000', 10),
  DATABASE_URL: process.env.DATABASE_URL ?? '',
  JWT_SECRET: process.env.JWT_SECRET ?? 'dev-secret-change-me',
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  USE_MEMORY: useMemory,
};

console.log(
  `[env] USE_MEMORY=${env.USE_MEMORY} | DATABASE_URL set? ${!!env.DATABASE_URL} | USE_MEMORY env=${process.env.USE_MEMORY ?? '(unset)'}`,
);
