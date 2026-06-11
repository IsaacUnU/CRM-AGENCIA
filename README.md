# Agencia CRM

CRM + presupuestos + proyectos + facturación para agencia web.

## Stack
- **Frontend**: React + TypeScript + TailwindCSS + Vite
- **Backend**: Node.js + Express + TypeScript
- **DB**: PostgreSQL (o `pg-mem` en memoria para probar sin instalar nada)
- **Auth**: JWT
- **Deploy**: VPS / Docker

## Arrancar SIN base de datos (modo demo, en memoria)

Pensado para probarlo todo sin Docker ni Postgres.
Los datos se pierden al reiniciar el backend.

Requisitos: **Node 20+** y npm.

```powershell
# 1) Backend
cd C:\Users\lopez\Desktop\CRM\backend
npm install
npm run dev
```

```powershell
# 2) Frontend (en otra terminal)
cd C:\Users\lopez\Desktop\CRM\frontend
npm install
npm run dev
```

- Frontend → http://localhost:5173
- Backend  → http://localhost:4000
- Login    → `admin@crm.local` / `admin123`

Al primer arranque verás en el log del backend:
```
[db] USING IN-MEMORY POSTGRES (pg-mem) — los datos se pierden al reiniciar
[bootstrap] admin@crm.local creado (password: admin123)
[api] listening on :4000 (development)
```

## Arrancar con Postgres real (cuando lo tengas)

1. Tener Postgres corriendo (Docker, instalación nativa, Supabase, Neon, etc.)
2. Crear la BD: `CREATE DATABASE crm;`
3. Editar `.env`:
   ```
   USE_MEMORY=0
   DATABASE_URL=postgres://USUARIO:PASSWORD@HOST:5432/crm
   ```
4. Reiniciar el backend. El schema y los datos semilla se crean solos en el primer arranque.

## Arrancar con Docker (cuando tengas Docker Desktop)

```powershell
cp .env.example .env
docker compose up --build
```

## Módulos

Dashboard · CRM Clientes · Presupuestos · Plantillas · Proyectos · Facturas · Tareas · Calendario · Admin (servicios, precios, IVA, plantillas, usuarios)

## Roles
- **Administrador**: todo
- **Comercial**: clientes, presupuestos, proyectos, tareas

## Estructura

```
backend/    Express + TS + (pg o pg-mem)
frontend/   Vite + React + TS + Tailwind
```
