-- ============================================================
-- AGENCIA CRM — schema + seed
-- Compatible con Postgres real y con pg-mem (memoria).
-- ============================================================

-- ---------- USUARIOS ----------
CREATE TABLE IF NOT EXISTS usuarios (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre        TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  rol           TEXT NOT NULL CHECK (rol IN ('admin','comercial')),
  activo        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- CLIENTES ----------
CREATE TABLE IF NOT EXISTS clientes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre_negocio  TEXT NOT NULL,
  persona_contacto TEXT,
  telefono        TEXT,
  email           TEXT,
  direccion       TEXT,
  ciudad          TEXT,
  sector          TEXT,
  estado          TEXT NOT NULL DEFAULT 'lead'
    CHECK (estado IN ('lead','contactado','reunion','presupuesto','negociacion','cliente','finalizado')),
  asignado_a      UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  notas           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_clientes_estado ON clientes(estado);

-- ---------- CONFIGURACIÓN GLOBAL ----------
CREATE TABLE IF NOT EXISTS config (
  clave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);
INSERT INTO config(clave, valor) VALUES ('iva', '21')               ON CONFLICT (clave) DO NOTHING;
INSERT INTO config(clave, valor) VALUES ('moneda', 'EUR')           ON CONFLICT (clave) DO NOTHING;
INSERT INTO config(clave, valor) VALUES ('empresa_nombre','Mi Agencia Web') ON CONFLICT (clave) DO NOTHING;
INSERT INTO config(clave, valor) VALUES ('empresa_cif','')          ON CONFLICT (clave) DO NOTHING;
INSERT INTO config(clave, valor) VALUES ('empresa_direccion','')    ON CONFLICT (clave) DO NOTHING;

-- ---------- SERVICIOS ----------
CREATE TABLE IF NOT EXISTS servicios (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  categoria    TEXT NOT NULL,
  nombre       TEXT NOT NULL,
  descripcion  TEXT,
  coste        NUMERIC(10,2) NOT NULL DEFAULT 0,
  precio       NUMERIC(10,2) NOT NULL DEFAULT 0,
  activo       BOOLEAN NOT NULL DEFAULT TRUE,
  orden        INT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (categoria, nombre)
);
CREATE INDEX IF NOT EXISTS idx_servicios_categoria ON servicios(categoria);

-- ---------- PLANTILLAS ----------
CREATE TABLE IF NOT EXISTS plantillas (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre     TEXT NOT NULL UNIQUE,
  descripcion TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS plantilla_servicios (
  plantilla_id UUID NOT NULL REFERENCES plantillas(id) ON DELETE CASCADE,
  servicio_id  UUID NOT NULL REFERENCES servicios(id)  ON DELETE CASCADE,
  cantidad     INT NOT NULL DEFAULT 1,
  PRIMARY KEY (plantilla_id, servicio_id)
);

-- ---------- PRESUPUESTOS ----------
CREATE TABLE IF NOT EXISTS presupuestos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero      SERIAL UNIQUE,
  cliente_id  UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  usuario_id  UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  fecha       DATE NOT NULL DEFAULT CURRENT_DATE,
  estado      TEXT NOT NULL DEFAULT 'borrador'
    CHECK (estado IN ('borrador','enviado','aceptado','rechazado')),
  iva_pct     NUMERIC(5,2) NOT NULL DEFAULT 21,
  notas       TEXT,
  subtotal    NUMERIC(12,2) NOT NULL DEFAULT 0,
  iva         NUMERIC(12,2) NOT NULL DEFAULT 0,
  total       NUMERIC(12,2) NOT NULL DEFAULT 0,
  coste_total NUMERIC(12,2) NOT NULL DEFAULT 0,
  beneficio   NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS presupuesto_lineas (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  presupuesto_id UUID NOT NULL REFERENCES presupuestos(id) ON DELETE CASCADE,
  servicio_id    UUID REFERENCES servicios(id) ON DELETE SET NULL,
  nombre         TEXT NOT NULL,
  cantidad       INT NOT NULL DEFAULT 1,
  coste_unit     NUMERIC(10,2) NOT NULL DEFAULT 0,
  precio_unit    NUMERIC(10,2) NOT NULL DEFAULT 0
);

-- ---------- PROYECTOS ----------
CREATE TABLE IF NOT EXISTS proyectos (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id      UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  presupuesto_id  UUID REFERENCES presupuestos(id) ON DELETE SET NULL,
  nombre          TEXT NOT NULL,
  estado          TEXT NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente','diseno','desarrollo','revision','entregado')),
  fecha_inicio    DATE,
  fecha_entrega   DATE,
  notas           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS proyecto_archivos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proyecto_id UUID NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
  nombre      TEXT NOT NULL,
  url         TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- FACTURAS ----------
CREATE TABLE IF NOT EXISTS facturas (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero      SERIAL UNIQUE,
  cliente_id  UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  proyecto_id UUID REFERENCES proyectos(id) ON DELETE SET NULL,
  fecha       DATE NOT NULL DEFAULT CURRENT_DATE,
  estado      TEXT NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente','pagada','vencida','anulada')),
  subtotal    NUMERIC(12,2) NOT NULL DEFAULT 0,
  iva_pct     NUMERIC(5,2)  NOT NULL DEFAULT 21,
  iva         NUMERIC(12,2) NOT NULL DEFAULT 0,
  total       NUMERIC(12,2) NOT NULL DEFAULT 0,
  notas       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS factura_lineas (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  factura_id  UUID NOT NULL REFERENCES facturas(id) ON DELETE CASCADE,
  nombre      TEXT NOT NULL,
  cantidad    INT NOT NULL DEFAULT 1,
  precio_unit NUMERIC(10,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS pagos (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  factura_id UUID NOT NULL REFERENCES facturas(id) ON DELETE CASCADE,
  fecha      DATE NOT NULL DEFAULT CURRENT_DATE,
  importe    NUMERIC(12,2) NOT NULL,
  metodo     TEXT,
  notas      TEXT
);

-- ---------- TAREAS ----------
CREATE TABLE IF NOT EXISTS tareas (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo      TEXT NOT NULL,
  descripcion TEXT,
  cliente_id  UUID REFERENCES clientes(id) ON DELETE SET NULL,
  proyecto_id UUID REFERENCES proyectos(id) ON DELETE SET NULL,
  asignado_a  UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  fecha       TIMESTAMPTZ,
  prioridad   TEXT NOT NULL DEFAULT 'media' CHECK (prioridad IN ('baja','media','alta')),
  completada  BOOLEAN NOT NULL DEFAULT FALSE,
  tipo        TEXT NOT NULL DEFAULT 'tarea' CHECK (tipo IN ('tarea','reunion','recordatorio')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- (admin por defecto se crea desde la app al arrancar — ver backend/src/bootstrap.ts)

-- ============================================================
-- SEED — servicios por defecto
-- ============================================================
INSERT INTO servicios (categoria, nombre, coste, precio, orden) VALUES
  ('WEB BASE','Landing page',           150, 600, 10),
  ('WEB BASE','Web corporativa',        400,1500, 20),
  ('WEB BASE','Tienda online',          900,3000, 30),
  ('DISEÑO','Cambio de colores',         20, 100, 10),
  ('DISEÑO','Tipografías personalizadas',20, 80, 20),
  ('DISEÑO','Diseño premium',           300,1200, 30),
  ('DISEÑO','Logo',                     100, 350, 40),
  ('FUNCIONES','WhatsApp',               10,  80, 10),
  ('FUNCIONES','Google Maps',            10,  60, 20),
  ('FUNCIONES','Blog',                   80, 300, 30),
  ('FUNCIONES','Galería',                40, 180, 40),
  ('FUNCIONES','Multiidioma',           150, 500, 50),
  ('FUNCIONES','Reservas online',       200, 700, 60),
  ('FUNCIONES','Pedidos online',        250, 850, 70),
  ('FUNCIONES','Área privada',          250, 800, 80),
  ('INTELIGENCIA ARTIFICIAL','Chat IA básico',      80, 300, 10),
  ('INTELIGENCIA ARTIFICIAL','Chat IA entrenado',  300,1200, 20),
  ('INTELIGENCIA ARTIFICIAL','FAQ IA',             100, 400, 30),
  ('INTELIGENCIA ARTIFICIAL','Automatizaciones',   200, 800, 40),
  ('MANTENIMIENTO','Básico',              5,  30, 10),
  ('MANTENIMIENTO','Estándar',           15,  70, 20),
  ('MANTENIMIENTO','Premium',            40, 150, 30)
ON CONFLICT (categoria, nombre) DO NOTHING;

-- ============================================================
-- SEED — plantillas por sector
-- ============================================================
INSERT INTO plantillas (nombre, descripcion) VALUES
  ('Peluquería',  'Web + reservas + WhatsApp'),
  ('Restaurante', 'Web + pedidos + galería'),
  ('Gimnasio',    'Web + reservas + área privada'),
  ('Clínica',     'Web + reservas + multiidioma'),
  ('Inmobiliaria','Web corporativa + galería + multiidioma'),
  ('Hotel',       'Web + reservas + multiidioma + galería')
ON CONFLICT (nombre) DO NOTHING;

-- enlaces plantilla→servicio
INSERT INTO plantilla_servicios (plantilla_id, servicio_id, cantidad)
SELECT p.id, s.id, 1
FROM plantillas p
CROSS JOIN servicios s
WHERE
  (p.nombre = 'Peluquería'   AND s.nombre IN ('Landing page','Reservas online','WhatsApp','Básico','Cambio de colores')) OR
  (p.nombre = 'Restaurante'  AND s.nombre IN ('Web corporativa','Pedidos online','Galería','WhatsApp','Google Maps')) OR
  (p.nombre = 'Gimnasio'     AND s.nombre IN ('Web corporativa','Reservas online','Área privada','WhatsApp')) OR
  (p.nombre = 'Clínica'      AND s.nombre IN ('Web corporativa','Reservas online','Multiidioma','WhatsApp')) OR
  (p.nombre = 'Inmobiliaria' AND s.nombre IN ('Web corporativa','Galería','Multiidioma','WhatsApp','Google Maps')) OR
  (p.nombre = 'Hotel'        AND s.nombre IN ('Web corporativa','Reservas online','Multiidioma','Galería','WhatsApp'))
ON CONFLICT (plantilla_id, servicio_id) DO NOTHING;
