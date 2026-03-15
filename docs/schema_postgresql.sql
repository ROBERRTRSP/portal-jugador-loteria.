-- =============================================================================
-- ESQUEMA PostgreSQL - Banca de lotería dominicana online
-- Base oficial: diseño derivado del documento base de negocio (Fase 1)
-- y tipos del sistema (src/types/index.ts).
-- Organizado por módulos:
--   1. Seguridad   2. Operación   3. Finanzas   4. Riesgo   5. Configuración   6. Auditoría
-- =============================================================================

-- Extensión para UUIDs (PostgreSQL 13+ incluye gen_random_uuid() en core)
-- CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- MÓDULO 1: SEGURIDAD
-- =============================================================================

-- -----------------------------------------------------------------------------
-- banca: entidad principal que agrupa cajeros y configuración global
-- -----------------------------------------------------------------------------
CREATE TABLE banca (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre          VARCHAR(255) NOT NULL,
    codigo          VARCHAR(50) NOT NULL,
    direccion       VARCHAR(500),
    telefono        VARCHAR(50),
    estado          VARCHAR(20) NOT NULL DEFAULT 'activa',
    porcentaje_comision_default NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (porcentaje_comision_default >= 0 AND porcentaje_comision_default <= 100),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_banca_estado CHECK (estado IN ('activa', 'inactiva'))
);

CREATE UNIQUE INDEX idx_banca_codigo ON banca(codigo);
COMMENT ON TABLE banca IS 'Entidad principal de la banca; agrupa cajeros y configuración global.';

-- -----------------------------------------------------------------------------
-- admin: administradores del sistema (panel admin)
-- -----------------------------------------------------------------------------
CREATE TABLE admin (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    banca_id        UUID REFERENCES banca(id) ON DELETE RESTRICT,
    nombre          VARCHAR(255) NOT NULL,
    usuario         VARCHAR(100) NOT NULL,
    email           VARCHAR(255) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    rol             VARCHAR(30) NOT NULL,
    estado          VARCHAR(20) NOT NULL DEFAULT 'activo',
    permisos        JSONB DEFAULT '[]',
    creado_por_id   UUID REFERENCES admin(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ultimo_acceso_at TIMESTAMPTZ,
    observaciones   TEXT,
    CONSTRAINT chk_admin_rol CHECK (rol IN ('super_admin', 'admin', 'supervisor', 'auditor')),
    CONSTRAINT chk_admin_estado CHECK (estado IN ('activo', 'inactivo'))
);

CREATE UNIQUE INDEX idx_admin_usuario ON admin(usuario);
CREATE UNIQUE INDEX idx_admin_email ON admin(email);
CREATE INDEX idx_admin_banca ON admin(banca_id);
CREATE INDEX idx_admin_estado ON admin(estado);
COMMENT ON TABLE admin IS 'Usuarios administradores; acceso al panel admin con roles y permisos granulares.';

-- -----------------------------------------------------------------------------
-- cajero: usuarios operativos que venden y recargan
-- -----------------------------------------------------------------------------
CREATE TABLE cajero (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    banca_id                UUID NOT NULL REFERENCES banca(id) ON DELETE RESTRICT,
    nombre                  VARCHAR(255) NOT NULL,
    usuario                 VARCHAR(100) NOT NULL,
    telefono                VARCHAR(50),
    email                   VARCHAR(255),
    password_hash           VARCHAR(255) NOT NULL,
    rol                     VARCHAR(20) NOT NULL DEFAULT 'cajero',
    estado                  VARCHAR(20) NOT NULL DEFAULT 'activo',
    porcentaje_comision     NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (porcentaje_comision >= 0 AND porcentaje_comision <= 100),
    dia_cierre_semanal      SMALLINT CHECK (dia_cierre_semanal IS NULL OR (dia_cierre_semanal >= 0 AND dia_cierre_semanal <= 6)),
    hora_corte_liquidacion  TIME,
    tipo_liquidacion        VARCHAR(20) DEFAULT 'semanal',
    estado_liquidacion_config VARCHAR(20) DEFAULT 'activa',
    creado_por_admin_id     UUID REFERENCES admin(id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    observaciones           TEXT,
    CONSTRAINT chk_cajero_rol CHECK (rol IN ('cajero', 'supervisor', 'admin')),
    CONSTRAINT chk_cajero_estado CHECK (estado IN ('activo', 'inactivo')),
    CONSTRAINT chk_cajero_tipo_liq CHECK (tipo_liquidacion IS NULL OR tipo_liquidacion IN ('semanal', 'quincenal')),
    CONSTRAINT chk_cajero_estado_liq CHECK (estado_liquidacion_config IS NULL OR estado_liquidacion_config IN ('activa', 'pausa'))
);

CREATE UNIQUE INDEX idx_cajero_usuario ON cajero(usuario);
CREATE INDEX idx_cajero_banca ON cajero(banca_id);
CREATE INDEX idx_cajero_estado ON cajero(estado);
COMMENT ON TABLE cajero IS 'Cajeros operativos; asignados a banca, con comisión y configuración de liquidación semanal.';

-- -----------------------------------------------------------------------------
-- jugador: usuarios finales que apuestan
-- -----------------------------------------------------------------------------
CREATE TABLE jugador (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    banca_id        UUID REFERENCES banca(id) ON DELETE RESTRICT,
    cajero_id       UUID NOT NULL REFERENCES cajero(id) ON DELETE RESTRICT,
    nombre          VARCHAR(255) NOT NULL,
    telefono        VARCHAR(50),
    usuario         VARCHAR(100) NOT NULL,
    password_hash   VARCHAR(255),
    saldo_pts       NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (saldo_pts >= 0),
    estado          VARCHAR(20) NOT NULL DEFAULT 'activo',
    creado_por_tipo VARCHAR(20),
    creado_por_id   UUID,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    observaciones   TEXT,
    CONSTRAINT chk_jugador_estado CHECK (estado IN ('activo', 'bloqueado')),
    CONSTRAINT chk_jugador_creado_por CHECK (creado_por_tipo IS NULL OR creado_por_tipo IN ('admin', 'cajero'))
);

CREATE UNIQUE INDEX idx_jugador_usuario ON jugador(usuario);
CREATE INDEX idx_jugador_cajero ON jugador(cajero_id);
CREATE INDEX idx_jugador_estado ON jugador(estado);
CREATE INDEX idx_jugador_created_at ON jugador(created_at);
COMMENT ON TABLE jugador IS 'Jugadores; asociados a un cajero, saldo en puntos (pts).';

-- -----------------------------------------------------------------------------
-- sesion: sesiones activas (opcional; para invalidación server-side)
-- -----------------------------------------------------------------------------
CREATE TABLE sesion (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_tipo    VARCHAR(20) NOT NULL,
    usuario_id      UUID NOT NULL,
    token_hash     VARCHAR(255) NOT NULL,
    ip_address     INET,
    user_agent     TEXT,
    expira_en      TIMESTAMPTZ NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_sesion_usuario_tipo CHECK (usuario_tipo IN ('admin', 'cajero', 'jugador'))
);

CREATE INDEX idx_sesion_usuario ON sesion(usuario_tipo, usuario_id);
CREATE INDEX idx_sesion_expira ON sesion(expira_en);
COMMENT ON TABLE sesion IS 'Sesiones activas para invalidación server-side y control de concurrencia.';


-- =============================================================================
-- MÓDULO 2: OPERACIÓN
-- =============================================================================

-- -----------------------------------------------------------------------------
-- loteria: catálogo de loterías (Leidsa, Loteka, etc.)
-- -----------------------------------------------------------------------------
CREATE TABLE loteria (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre          VARCHAR(255) NOT NULL,
    color           VARCHAR(30),
    activa          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_loteria_activa ON loteria(activa);
COMMENT ON TABLE loteria IS 'Catálogo de loterías; solo activas permiten venta.';

-- -----------------------------------------------------------------------------
-- sorteo: sorteos por lotería (hora, cierre, días activos)
-- -----------------------------------------------------------------------------
CREATE TABLE sorteo (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    loteria_id               UUID NOT NULL REFERENCES loteria(id) ON DELETE CASCADE,
    nombre                   VARCHAR(255) NOT NULL,
    hora                     TIME NOT NULL,
    fecha_plantilla          DATE,
    activo                   BOOLEAN NOT NULL DEFAULT TRUE,
    cierre_antes_minutos     SMALLINT NOT NULL DEFAULT 15 CHECK (cierre_antes_minutos >= 0),
    dias_activo              SMALLINT[],
    hora_domingo             TIME,
    created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sorteo_loteria ON sorteo(loteria_id);
CREATE INDEX idx_sorteo_activo ON sorteo(activo);
COMMENT ON TABLE sorteo IS 'Sorteos por lotería; define hora, cierre de venta y días de la semana.';

-- -----------------------------------------------------------------------------
-- ticket: cabecera del ticket (jugador, monto total, estado)
-- -----------------------------------------------------------------------------
CREATE TABLE ticket (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    numero          VARCHAR(50) NOT NULL,
    jugador_id      UUID NOT NULL REFERENCES jugador(id) ON DELETE RESTRICT,
    cajero_id       UUID REFERENCES cajero(id) ON DELETE SET NULL,
    monto_total_pts NUMERIC(18,2) NOT NULL CHECK (monto_total_pts >= 0),
    estado          VARCHAR(30) NOT NULL DEFAULT 'pendiente',
    sorteo_fecha    DATE,
    sorteo_hora     TIME,
    posible_premio_pts NUMERIC(18,2),
    motivo_anulacion TEXT,
    anulado_por_id  UUID REFERENCES admin(id),
    anulado_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_ticket_estado CHECK (estado IN (
        'pendiente', 'validado', 'ganador', 'perdedor', 'cancelado',
        'pagado_parcialmente', 'pagado', 'expirado'
    ))
);

CREATE UNIQUE INDEX idx_ticket_numero ON ticket(numero);
CREATE INDEX idx_ticket_jugador ON ticket(jugador_id);
CREATE INDEX idx_ticket_cajero ON ticket(cajero_id);
CREATE INDEX idx_ticket_estado ON ticket(estado);
CREATE INDEX idx_ticket_created_at ON ticket(created_at);
CREATE INDEX idx_ticket_sorteo_fecha ON ticket(sorteo_fecha);
COMMENT ON TABLE ticket IS 'Cabecera del ticket; agrupa jugadas, estado y premio.';

-- -----------------------------------------------------------------------------
-- ticket_jugada: detalle de cada jugada dentro del ticket
-- -----------------------------------------------------------------------------
CREATE TABLE ticket_jugada (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id       UUID NOT NULL REFERENCES ticket(id) ON DELETE CASCADE,
    loteria_id      UUID NOT NULL REFERENCES loteria(id) ON DELETE RESTRICT,
    sorteo_id       UUID NOT NULL REFERENCES sorteo(id) ON DELETE RESTRICT,
    tipo_apuesta    VARCHAR(20) NOT NULL,
    numeros         VARCHAR(100) NOT NULL,
    jugada_clave    VARCHAR(50) NOT NULL,
    monto_pts       NUMERIC(18,2) NOT NULL CHECK (monto_pts > 0),
    multiplicador_vigente NUMERIC(10,2),
    premio_pts      NUMERIC(18,2),
    estado_jugada   VARCHAR(20) DEFAULT 'registrada',
    orden           SMALLINT NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_ticket_jugada_tipo CHECK (tipo_apuesta IN ('quiniela', 'pale', 'tripleta', 'superpale')),
    CONSTRAINT chk_ticket_jugada_estado CHECK (estado_jugada IN ('registrada', 'cerrada', 'ganadora', 'perdedora', 'anulada'))
);

CREATE INDEX idx_ticket_jugada_ticket ON ticket_jugada(ticket_id);
CREATE INDEX idx_ticket_jugada_loteria_tipo_clave ON ticket_jugada(loteria_id, tipo_apuesta, jugada_clave);
CREATE INDEX idx_ticket_jugada_sorteo ON ticket_jugada(sorteo_id);
COMMENT ON TABLE ticket_jugada IS 'Detalle de jugadas por ticket; numeros y jugada_clave para exposición global.';

-- -----------------------------------------------------------------------------
-- resultado_sorteo: números ganadores por sorteo/fecha (para cálculo automático)
-- -----------------------------------------------------------------------------
CREATE TABLE resultado_sorteo (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sorteo_id       UUID NOT NULL REFERENCES sorteo(id) ON DELETE CASCADE,
    fecha_sorteo    DATE NOT NULL,
    primer_premio   VARCHAR(10),
    segundo_premio  VARCHAR(10),
    tercer_premio   VARCHAR(10),
    pale_1ro_2do    VARCHAR(20),
    pale_1ro_3ro    VARCHAR(20),
    pale_2do_3ro    VARCHAR(20),
    tripleta_exacta VARCHAR(30),
    tripleta_2_de_3 VARCHAR(30),
    super_pale      VARCHAR(20),
    datos_extra     JSONB,
    cargado_por_id  UUID REFERENCES admin(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_resultado_sorteo_uk ON resultado_sorteo(sorteo_id, fecha_sorteo);
CREATE INDEX idx_resultado_sorteo_fecha ON resultado_sorteo(fecha_sorteo);
COMMENT ON TABLE resultado_sorteo IS 'Números ganadores por sorteo y fecha; usados para marcar tickets ganadores/perdedores.';


-- =============================================================================
-- MÓDULO 3: FINANZAS
-- =============================================================================

-- -----------------------------------------------------------------------------
-- movimiento: registro contable por jugador (recarga, apuesta, premio, ajuste, reembolso)
-- -----------------------------------------------------------------------------
CREATE TABLE movimiento (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    jugador_id          UUID NOT NULL REFERENCES jugador(id) ON DELETE RESTRICT,
    tipo                VARCHAR(20) NOT NULL,
    monto_pts           NUMERIC(18,2) NOT NULL,
    balance_anterior_pts NUMERIC(18,2) NOT NULL,
    balance_resultante_pts NUMERIC(18,2) NOT NULL,
    ticket_id           UUID REFERENCES ticket(id) ON DELETE SET NULL,
    cajero_id           UUID REFERENCES cajero(id) ON DELETE SET NULL,
    metodo_pago         VARCHAR(20),
    descripcion         TEXT,
    referencia_id       UUID,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_movimiento_tipo CHECK (tipo IN ('recarga', 'apuesta', 'premio', 'ajuste', 'reembolso')),
    CONSTRAINT chk_movimiento_metodo CHECK (metodo_pago IS NULL OR metodo_pago IN ('efectivo', 'transferencia', 'tarjeta', 'otro'))
);

CREATE INDEX idx_movimiento_jugador ON movimiento(jugador_id);
CREATE INDEX idx_movimiento_tipo ON movimiento(tipo);
CREATE INDEX idx_movimiento_created_at ON movimiento(created_at);
CREATE INDEX idx_movimiento_fecha ON movimiento((created_at::date));
CREATE INDEX idx_movimiento_cajero ON movimiento(cajero_id);
COMMENT ON TABLE movimiento IS 'Movimientos contables por jugador; toda variación de saldo debe tener registro aquí.';

-- -----------------------------------------------------------------------------
-- recarga: recargas procesadas por cajero (origen de comisión si se usa modelo recargas)
-- -----------------------------------------------------------------------------
CREATE TABLE recarga (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    jugador_id      UUID NOT NULL REFERENCES jugador(id) ON DELETE RESTRICT,
    cajero_id       UUID NOT NULL REFERENCES cajero(id) ON DELETE RESTRICT,
    monto_pts       NUMERIC(18,2) NOT NULL CHECK (monto_pts > 0),
    metodo_pago     VARCHAR(20) NOT NULL,
    movimiento_id   UUID REFERENCES movimiento(id) ON DELETE SET NULL,
    estado          VARCHAR(20) NOT NULL DEFAULT 'completada',
    descripcion     TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_recarga_metodo CHECK (metodo_pago IN ('efectivo', 'transferencia', 'tarjeta', 'otro')),
    CONSTRAINT chk_recarga_estado CHECK (estado IN ('completada', 'cancelada'))
);

CREATE INDEX idx_recarga_jugador ON recarga(jugador_id);
CREATE INDEX idx_recarga_cajero ON recarga(cajero_id);
CREATE INDEX idx_recarga_created_at ON recarga(created_at);
COMMENT ON TABLE recarga IS 'Recargas de saldo procesadas por cajero; vinculadas a movimiento.';

-- -----------------------------------------------------------------------------
-- comision_cajero: comisión generada (por jugado o por recarga según negocio)
-- -----------------------------------------------------------------------------
CREATE TABLE comision_cajero (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cajero_id           UUID NOT NULL REFERENCES cajero(id) ON DELETE RESTRICT,
    origen_tipo         VARCHAR(20) NOT NULL DEFAULT 'jugado',
    recarga_id          UUID REFERENCES recarga(id) ON DELETE SET NULL,
    periodo_desde       DATE,
    periodo_hasta       DATE,
    monto_origen_pts    NUMERIC(18,2) NOT NULL CHECK (monto_origen_pts >= 0),
    porcentaje_aplicado NUMERIC(5,2) NOT NULL CHECK (porcentaje_aplicado >= 0 AND porcentaje_aplicado <= 100),
    monto_comision_pts  NUMERIC(18,2) NOT NULL CHECK (monto_comision_pts >= 0),
    estado              VARCHAR(20) NOT NULL DEFAULT 'pendiente',
    fecha_pago          DATE,
    pagado_por_id       UUID REFERENCES admin(id),
    metodo_pago         VARCHAR(20),
    liquidacion_id      UUID,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_comision_origen CHECK (origen_tipo IN ('jugado', 'recarga')),
    CONSTRAINT chk_comision_estado CHECK (estado IN ('pendiente', 'pagada', 'cancelada'))
);

CREATE INDEX idx_comision_cajero ON comision_cajero(cajero_id);
CREATE INDEX idx_comision_estado ON comision_cajero(estado);
CREATE INDEX idx_comision_created_at ON comision_cajero(created_at);
CREATE INDEX idx_comision_periodo ON comision_cajero(periodo_desde, periodo_hasta);
COMMENT ON TABLE comision_cajero IS 'Comisiones del cajero; origen_tipo = jugado (total_jugado x %) o recarga (por recarga).';

-- -----------------------------------------------------------------------------
-- liquidacion_semanal: liquidación por cajero y período
-- -----------------------------------------------------------------------------
CREATE TABLE liquidacion_semanal (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cajero_id                   UUID NOT NULL REFERENCES cajero(id) ON DELETE RESTRICT,
    periodo_desde               DATE NOT NULL,
    periodo_hasta               DATE NOT NULL,
    dia_cierre                  SMALLINT NOT NULL CHECK (dia_cierre >= 0 AND dia_cierre <= 6),
    hora_corte                  TIME NOT NULL,
    tipo_liquidacion            VARCHAR(20) NOT NULL DEFAULT 'semanal',
    total_recargado_pts         NUMERIC(18,2) NOT NULL DEFAULT 0,
    total_jugado_pts            NUMERIC(18,2) NOT NULL DEFAULT 0,
    ventas_quiniela_pts         NUMERIC(18,2) NOT NULL DEFAULT 0,
    ventas_pale_pts             NUMERIC(18,2) NOT NULL DEFAULT 0,
    ventas_tripleta_pts         NUMERIC(18,2) NOT NULL DEFAULT 0,
    ventas_superpale_pts        NUMERIC(18,2) NOT NULL DEFAULT 0,
    premios_pagados_pts         NUMERIC(18,2) NOT NULL DEFAULT 0,
    comision_generada_pts       NUMERIC(18,2) NOT NULL DEFAULT 0,
    comision_pagada_pts         NUMERIC(18,2) NOT NULL DEFAULT 0,
    comision_pendiente_pts      NUMERIC(18,2) NOT NULL DEFAULT 0,
    ajustes_pts                 NUMERIC(18,2) NOT NULL DEFAULT 0,
    balance_por_entregar_pts    NUMERIC(18,2) NOT NULL DEFAULT 0,
    porcentaje_comision_aplicado NUMERIC(5,2) NOT NULL DEFAULT 0,
    diferencia_caja_pts         NUMERIC(18,2),
    saldo_caja_declarado_pts    NUMERIC(18,2),
    estado                      VARCHAR(20) NOT NULL DEFAULT 'borrador',
    congelada                   BOOLEAN NOT NULL DEFAULT FALSE,
    cerrada_por_id              UUID REFERENCES admin(id),
    fecha_cierre                TIMESTAMPTZ,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_liq_estado CHECK (estado IN ('borrador', 'pendiente', 'cerrada', 'pagada', 'parcial', 'vencida', 'reabierta')),
    CONSTRAINT chk_liq_periodo CHECK (periodo_hasta >= periodo_desde)
);

CREATE INDEX idx_liquidacion_cajero ON liquidacion_semanal(cajero_id);
CREATE INDEX idx_liquidacion_estado ON liquidacion_semanal(estado);
CREATE INDEX idx_liquidacion_periodo ON liquidacion_semanal(periodo_desde, periodo_hasta);
COMMENT ON TABLE liquidacion_semanal IS 'Liquidación semanal por cajero; métricas congeladas al cerrar.';

-- -----------------------------------------------------------------------------
-- liquidacion_pago: pagos registrados contra una liquidación
-- -----------------------------------------------------------------------------
CREATE TABLE liquidacion_pago (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    liquidacion_id      UUID NOT NULL REFERENCES liquidacion_semanal(id) ON DELETE CASCADE,
    monto_pts           NUMERIC(18,2) NOT NULL CHECK (monto_pts > 0),
    metodo              VARCHAR(50),
    nota                TEXT,
    registrado_por_id   UUID REFERENCES admin(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_liq_pago_liquidacion ON liquidacion_pago(liquidacion_id);
COMMENT ON TABLE liquidacion_pago IS 'Pagos realizados contra una liquidación semanal.';

-- -----------------------------------------------------------------------------
-- liquidacion_ajuste: ajustes aplicados a una liquidación
-- -----------------------------------------------------------------------------
CREATE TABLE liquidacion_ajuste (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    liquidacion_id      UUID NOT NULL REFERENCES liquidacion_semanal(id) ON DELETE CASCADE,
    monto_pts           NUMERIC(18,2) NOT NULL,
    motivo              TEXT NOT NULL,
    usuario_admin_id    UUID REFERENCES admin(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_liq_ajuste_liquidacion ON liquidacion_ajuste(liquidacion_id);
COMMENT ON TABLE liquidacion_ajuste IS 'Ajustes (positivos o negativos) sobre una liquidación.';

-- -----------------------------------------------------------------------------
-- conciliacion: conciliación diaria (saldo esperado vs real)
-- -----------------------------------------------------------------------------
CREATE TABLE conciliacion (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fecha_conciliacion      DATE NOT NULL,
    saldo_inicial_pts       NUMERIC(18,2) NOT NULL,
    ventas_pts              NUMERIC(18,2) NOT NULL DEFAULT 0,
    recargas_pts            NUMERIC(18,2) NOT NULL DEFAULT 0,
    premios_pagados_pts     NUMERIC(18,2) NOT NULL DEFAULT 0,
    comisiones_pagadas_pts  NUMERIC(18,2) NOT NULL DEFAULT 0,
    ajustes_pts             NUMERIC(18,2) NOT NULL DEFAULT 0,
    saldo_esperado_pts      NUMERIC(18,2) NOT NULL,
    saldo_real_pts          NUMERIC(18,2),
    diferencia_pts          NUMERIC(18,2),
    estado                  VARCHAR(20) NOT NULL DEFAULT 'borrador',
    observaciones           TEXT,
    cerrada_por_id          UUID REFERENCES admin(id),
    fecha_cierre            TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_conciliacion_estado CHECK (estado IN (
        'borrador', 'pendiente', 'conciliado', 'con_diferencia', 'aprobado', 'reabierto', 'rechazado'
    ))
);

CREATE UNIQUE INDEX idx_conciliacion_fecha ON conciliacion(fecha_conciliacion);
CREATE INDEX idx_conciliacion_estado ON conciliacion(estado);
COMMENT ON TABLE conciliacion IS 'Conciliación diaria; saldo esperado vs saldo real declarado.';


-- =============================================================================
-- MÓDULO 4: RIESGO (exposición y restricciones)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- restriccion_exposicion: límites por jugada/combinación
-- -----------------------------------------------------------------------------
CREATE TABLE restriccion_exposicion (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo_jugada         VARCHAR(20) NOT NULL,
    jugada              VARCHAR(50) NOT NULL,
    loteria_id          UUID REFERENCES loteria(id) ON DELETE CASCADE,
    limite_venta_pts     NUMERIC(18,2) NOT NULL CHECK (limite_venta_pts >= 0),
    limite_exposicion_pts NUMERIC(18,2) NOT NULL CHECK (limite_exposicion_pts >= 0),
    bloqueado_manual    BOOLEAN NOT NULL DEFAULT FALSE,
    aplicacion          VARCHAR(30) NOT NULL DEFAULT 'global',
    horario_desde       TIME,
    horario_hasta       TIME,
    cajero_id           UUID REFERENCES cajero(id) ON DELETE CASCADE,
    fecha_inicio        DATE NOT NULL,
    fecha_fin           DATE,
    estado              VARCHAR(30) NOT NULL DEFAULT 'disponible',
    creado_por_id       UUID REFERENCES admin(id),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_restriccion_tipo CHECK (tipo_jugada IN ('quiniela', 'pale', 'tripleta', 'superpale')),
    CONSTRAINT chk_restriccion_aplicacion CHECK (aplicacion IN ('global', 'por_loteria', 'por_horario', 'por_cajero')),
    CONSTRAINT chk_restriccion_estado CHECK (estado IN (
        'disponible', 'atencion', 'cerca_del_limite',
        'bloqueado_por_venta', 'bloqueado_por_exposicion', 'bloqueado_manualmente'
    ))
);

CREATE INDEX idx_restriccion_tipo_jugada ON restriccion_exposicion(tipo_jugada, jugada);
CREATE INDEX idx_restriccion_loteria ON restriccion_exposicion(loteria_id);
CREATE INDEX idx_restriccion_cajero ON restriccion_exposicion(cajero_id);
COMMENT ON TABLE restriccion_exposicion IS 'Límites de venta y exposición por jugada; bloqueo manual y por umbral.';

-- -----------------------------------------------------------------------------
-- umbral_riesgo: configuración de umbrales para alertas (global o por tipo)
-- -----------------------------------------------------------------------------
CREATE TABLE umbral_riesgo (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre                  VARCHAR(100) NOT NULL,
    apuesta_individual_max_pts  NUMERIC(18,2) CHECK (apuesta_individual_max_pts >= 0),
    ticket_max_pts          NUMERIC(18,2) CHECK (ticket_max_pts >= 0),
    pago_potencial_max_pts  NUMERIC(18,2) CHECK (pago_potencial_max_pts >= 0),
    exposicion_numero_max_pts NUMERIC(18,2) CHECK (exposicion_numero_max_pts >= 0),
    limite_riesgo_pct       SMALLINT CHECK (limite_riesgo_pct IS NULL OR (limite_riesgo_pct >= 0 AND limite_riesgo_pct <= 100)),
    activo                  BOOLEAN NOT NULL DEFAULT TRUE,
    creado_por_id           UUID REFERENCES admin(id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE umbral_riesgo IS 'Umbrales para alertas de riesgo (70%, 90%, 100% del límite).';


-- =============================================================================
-- MÓDULO 5: CONFIGURACIÓN
-- =============================================================================

-- -----------------------------------------------------------------------------
-- tipo_apuesta_config: parámetros por tipo (cantidad números, montos min/max)
-- -----------------------------------------------------------------------------
CREATE TABLE tipo_apuesta_config (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo_apuesta    VARCHAR(20) NOT NULL,
    nombre          VARCHAR(100) NOT NULL,
    cantidad_numeros SMALLINT NOT NULL CHECK (cantidad_numeros > 0),
    largo_numero    SMALLINT NOT NULL DEFAULT 2,
    monto_minimo_pts NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (monto_minimo_pts >= 0),
    monto_maximo_pts NUMERIC(18,2) NOT NULL CHECK (monto_maximo_pts >= monto_minimo_pts),
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_tipo_apuesta CHECK (tipo_apuesta IN ('quiniela', 'pale', 'tripleta', 'superpale'))
);

CREATE UNIQUE INDEX idx_tipo_apuesta_config_tipo ON tipo_apuesta_config(tipo_apuesta);
COMMENT ON TABLE tipo_apuesta_config IS 'Configuración por tipo de apuesta: cantidad de números y límites de monto.';

-- -----------------------------------------------------------------------------
-- config_pago: multiplicadores de pago por tipo/variante/lotería/cajero
-- -----------------------------------------------------------------------------
CREATE TABLE config_pago (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo_jugada         VARCHAR(20) NOT NULL,
    variante            VARCHAR(30) NOT NULL,
    pago_por_peso       NUMERIC(10,2) NOT NULL CHECK (pago_por_peso >= 0),
    loteria_id          UUID REFERENCES loteria(id) ON DELETE CASCADE,
    cajero_id           UUID REFERENCES cajero(id) ON DELETE CASCADE,
    estado              VARCHAR(20) NOT NULL DEFAULT 'activo',
    vigencia_desde      DATE NOT NULL,
    vigencia_hasta      DATE,
    creado_por          VARCHAR(255),
    modificado_por      VARCHAR(255),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_config_pago_tipo CHECK (tipo_jugada IN ('quiniela', 'pale', 'tripleta', 'superpale', 'especial')),
    CONSTRAINT chk_config_pago_estado CHECK (estado IN ('activo', 'inactivo')),
    CONSTRAINT chk_config_pago_vigencia CHECK (vigencia_hasta IS NULL OR vigencia_hasta >= vigencia_desde)
);

CREATE INDEX idx_config_pago_tipo_variante ON config_pago(tipo_jugada, variante);
CREATE INDEX idx_config_pago_loteria ON config_pago(loteria_id);
CREATE INDEX idx_config_pago_cajero ON config_pago(cajero_id);
CREATE INDEX idx_config_pago_vigencia ON config_pago(vigencia_desde, vigencia_hasta);
COMMENT ON TABLE config_pago IS 'Multiplicadores de pago por tipo, variante, lotería y opcionalmente cajero; prioridad cajero+loteria > loteria > global.';

-- -----------------------------------------------------------------------------
-- historial_config_pago: auditoría de cambios en config_pago
-- -----------------------------------------------------------------------------
CREATE TABLE historial_config_pago (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_pago_id  UUID NOT NULL REFERENCES config_pago(id) ON DELETE CASCADE,
    campo           VARCHAR(50) NOT NULL,
    valor_anterior  JSONB,
    valor_nuevo     JSONB,
    usuario_id      UUID,
    usuario_nombre  VARCHAR(255),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_historial_config_pago ON historial_config_pago(config_pago_id);
COMMENT ON TABLE historial_config_pago IS 'Historial de cambios en configuración de pagos.';

-- -----------------------------------------------------------------------------
-- limite_configuracion: límites globales o por entidad (monto min/max, límite diario)
-- -----------------------------------------------------------------------------
CREATE TABLE limite_configuracion (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo            VARCHAR(30) NOT NULL,
    entidad_id      UUID,
    monto_minimo_pts NUMERIC(18,2),
    monto_maximo_pts NUMERIC(18,2),
    limite_diario_pts NUMERIC(18,2),
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    creado_por_id   UUID REFERENCES admin(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_limite_config_tipo CHECK (tipo IN ('global', 'loteria', 'jugador', 'tipo_apuesta'))
);

CREATE INDEX idx_limite_config_tipo ON limite_configuracion(tipo);
CREATE INDEX idx_limite_config_entidad ON limite_configuracion(entidad_id);
COMMENT ON TABLE limite_configuracion IS 'Límites configurables por tipo de entidad (global, lotería, jugador, tipo apuesta).';


-- =============================================================================
-- MÓDULO 6: AUDITORÍA
-- =============================================================================

-- -----------------------------------------------------------------------------
-- audit_log: registro inmutable de acciones sensibles
-- -----------------------------------------------------------------------------
CREATE TABLE audit_log (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_tipo        VARCHAR(20) NOT NULL,
    usuario_id          UUID NOT NULL,
    accion              VARCHAR(100) NOT NULL,
    modulo              VARCHAR(100),
    entidad_tipo        VARCHAR(100) NOT NULL,
    entidad_id          UUID,
    cambios_anteriores   JSONB,
    cambios_nuevos      JSONB,
    monto_pts           NUMERIC(18,2),
    ip_address          INET,
    user_agent          TEXT,
    observacion         TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_audit_usuario_tipo CHECK (usuario_tipo IN ('admin', 'cajero', 'jugador'))
);

CREATE INDEX idx_audit_log_usuario ON audit_log(usuario_tipo, usuario_id);
CREATE INDEX idx_audit_log_entidad ON audit_log(entidad_tipo, entidad_id);
CREATE INDEX idx_audit_log_accion ON audit_log(accion);
CREATE INDEX idx_audit_log_created_at ON audit_log(created_at);
COMMENT ON TABLE audit_log IS 'Registro inmutable de todas las acciones sensibles; quién, qué, cuándo, antes/después.';

-- -----------------------------------------------------------------------------
-- historial_restriccion_exposicion: auditoría de cambios en restricciones
-- -----------------------------------------------------------------------------
CREATE TABLE historial_restriccion_exposicion (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restriccion_id  UUID NOT NULL REFERENCES restriccion_exposicion(id) ON DELETE CASCADE,
    campo           VARCHAR(50) NOT NULL,
    valor_anterior   JSONB,
    valor_nuevo      JSONB,
    usuario_id      UUID,
    usuario_nombre  VARCHAR(255),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_historial_restriccion ON historial_restriccion_exposicion(restriccion_id);
COMMENT ON TABLE historial_restriccion_exposicion IS 'Historial de cambios en restricciones de exposición.';


-- =============================================================================
-- FK adicional: comision_cajero.liquidacion_id -> liquidacion_semanal
-- (definida después de crear liquidacion_semanal)
-- =============================================================================
ALTER TABLE comision_cajero
    ADD CONSTRAINT fk_comision_liquidacion
    FOREIGN KEY (liquidacion_id) REFERENCES liquidacion_semanal(id) ON DELETE SET NULL;

-- -----------------------------------------------------------------------------
-- Trigger para updated_at (ejemplo en banca; repetir patrón en otras tablas)
-- =============================================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_banca_updated_at BEFORE UPDATE ON banca FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_admin_updated_at BEFORE UPDATE ON admin FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_cajero_updated_at BEFORE UPDATE ON cajero FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_jugador_updated_at BEFORE UPDATE ON jugador FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_loteria_updated_at BEFORE UPDATE ON loteria FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_sorteo_updated_at BEFORE UPDATE ON sorteo FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_ticket_updated_at BEFORE UPDATE ON ticket FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_resultado_sorteo_updated_at BEFORE UPDATE ON resultado_sorteo FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_comision_cajero_updated_at BEFORE UPDATE ON comision_cajero FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_liquidacion_semanal_updated_at BEFORE UPDATE ON liquidacion_semanal FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_conciliacion_updated_at BEFORE UPDATE ON conciliacion FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_restriccion_exposicion_updated_at BEFORE UPDATE ON restriccion_exposicion FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_umbral_riesgo_updated_at BEFORE UPDATE ON umbral_riesgo FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_tipo_apuesta_config_updated_at BEFORE UPDATE ON tipo_apuesta_config FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_config_pago_updated_at BEFORE UPDATE ON config_pago FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER tr_limite_configuracion_updated_at BEFORE UPDATE ON limite_configuracion FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
