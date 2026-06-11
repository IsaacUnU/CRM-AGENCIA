import express from 'express';
import cors from 'cors';
import { env } from './env.js';
import { bootstrap } from './bootstrap.js';
import { errorHandler } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import clientesRoutes from './routes/clientes.js';
import serviciosRoutes from './routes/servicios.js';
import plantillasRoutes from './routes/plantillas.js';
import presupuestosRoutes from './routes/presupuestos.js';
import proyectosRoutes from './routes/proyectos.js';
import facturasRoutes from './routes/facturas.js';
import tareasRoutes from './routes/tareas.js';
import usuariosRoutes from './routes/usuarios.js';
import dashboardRoutes from './routes/dashboard.js';
import configRoutes from './routes/config.js';

const app = express();

app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: '2mb' }));

app.get('/health', (_req, res) => res.json({ ok: true, ts: Date.now() }));

app.use('/api/auth',         authRoutes);
app.use('/api/clientes',     clientesRoutes);
app.use('/api/servicios',    serviciosRoutes);
app.use('/api/plantillas',   plantillasRoutes);
app.use('/api/presupuestos', presupuestosRoutes);
app.use('/api/proyectos',    proyectosRoutes);
app.use('/api/facturas',     facturasRoutes);
app.use('/api/tareas',       tareasRoutes);
app.use('/api/usuarios',     usuariosRoutes);
app.use('/api/dashboard',    dashboardRoutes);
app.use('/api/config',       configRoutes);

app.use(errorHandler);

bootstrap()
  .then(() => {
    app.listen(env.PORT, () => {
      console.log(`[api] listening on :${env.PORT} (${env.NODE_ENV})`);
    });
  })
  .catch((e) => {
    console.error('[bootstrap] failed', e);
    process.exit(1);
  });
