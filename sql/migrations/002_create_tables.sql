-- ============================================================
-- MIGRACIÓN 002: Creación de tablas del sistema
-- Landing page administrable - Productos Cárnicos
-- ============================================================
-- EJECUTAR EN SQL SERVER MANAGEMENT STUDIO
-- Conectado como administrador (sa) - luego cambiar a landing_app_user
-- ============================================================

USE landing_carnicos;
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: usuarios
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='usuarios' AND xtype='U')
BEGIN
    CREATE TABLE usuarios (
        id               INT IDENTITY(1,1) PRIMARY KEY,
        nombre           VARCHAR(150) NOT NULL,
        email            VARCHAR(255) NOT NULL UNIQUE,
        password_hash    VARCHAR(255) NOT NULL,
        rol              VARCHAR(20) NOT NULL DEFAULT 'editor',
        activo           BIT NOT NULL DEFAULT 1,
        intentos_fallidos INT NOT NULL DEFAULT 0,
        bloqueado_hasta  DATETIME2 NULL,
        ultimo_login_at  DATETIME2 NULL,
        created_by       INT NULL REFERENCES usuarios(id),
        updated_by       INT NULL REFERENCES usuarios(id),
        created_at       DATETIME2 DEFAULT GETDATE(),
        updated_at       DATETIME2 DEFAULT GETDATE()
    );
    PRINT 'Tabla usuarios creada.';
END
ELSE
    PRINT 'Tabla usuarios ya existe.';
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: config_sitio
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='config_sitio' AND xtype='U')
BEGIN
    CREATE TABLE config_sitio (
        id              INT IDENTITY(1,1) PRIMARY KEY,
        logo_url        VARCHAR(500) NULL,
        empresa_nombre  VARCHAR(255) NULL,
        seo_title       VARCHAR(255) NULL,
        seo_description VARCHAR(500) NULL,
        direccion       VARCHAR(500) NULL,
        telefono        VARCHAR(50) NULL,
        email           VARCHAR(255) NULL,
        created_at      DATETIME2 DEFAULT GETDATE(),
        updated_at      DATETIME2 DEFAULT GETDATE()
    );
    PRINT 'Tabla config_sitio creada.';
END
ELSE
    PRINT 'Tabla config_sitio ya existe.';
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: redes_sociales
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='redes_sociales' AND xtype='U')
BEGIN
    CREATE TABLE redes_sociales (
        id       INT IDENTITY(1,1) PRIMARY KEY,
        nombre   VARCHAR(100) NOT NULL,
        icono    VARCHAR(50) NULL,
        url      VARCHAR(500) NOT NULL,
        activo   BIT NOT NULL DEFAULT 1,
        posicion INT NOT NULL DEFAULT 0
    );
    PRINT 'Tabla redes_sociales creada.';
END
ELSE
    PRINT 'Tabla redes_sociales ya existe.';
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: hero_slides
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='hero_slides' AND xtype='U')
BEGIN
    CREATE TABLE hero_slides (
        id         INT IDENTITY(1,1) PRIMARY KEY,
        titulo     VARCHAR(255) NULL,
        subtitulo  VARCHAR(500) NULL,
        imagen_url VARCHAR(500) NULL,
        boton_texto VARCHAR(100) NULL,
        boton_url  VARCHAR(500) NULL,
        activo     BIT NOT NULL DEFAULT 1,
        posicion   INT NOT NULL DEFAULT 0
    );
    PRINT 'Tabla hero_slides creada.';
END
ELSE
    PRINT 'Tabla hero_slides ya existe.';
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: trayectoria
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='trayectoria' AND xtype='U')
BEGIN
    CREATE TABLE trayectoria (
        id          INT IDENTITY(1,1) PRIMARY KEY,
        anios       INT NULL,
        titulo      VARCHAR(255) NULL,
        descripcion VARCHAR(MAX) NULL,
        activo      BIT NOT NULL DEFAULT 1
    );
    PRINT 'Tabla trayectoria creada.';
END
ELSE
    PRINT 'Tabla trayectoria ya existe.';
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: nosotros
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='nosotros' AND xtype='U')
BEGIN
    CREATE TABLE nosotros (
        id          INT IDENTITY(1,1) PRIMARY KEY,
        titulo      VARCHAR(255) NULL,
        descripcion VARCHAR(MAX) NULL,
        imagen_url  VARCHAR(500) NULL,
        activo      BIT NOT NULL DEFAULT 1,
        posicion    INT NOT NULL DEFAULT 0
    );
    PRINT 'Tabla nosotros creada.';
END
ELSE
    PRINT 'Tabla nosotros ya existe.';
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: categorias
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='categorias' AND xtype='U')
BEGIN
    CREATE TABLE categorias (
        id          INT IDENTITY(1,1) PRIMARY KEY,
        nombre      VARCHAR(255) NOT NULL,
        descripcion VARCHAR(MAX) NULL,
        imagen_url  VARCHAR(500) NULL,
        activo      BIT NOT NULL DEFAULT 1,
        posicion    INT NOT NULL DEFAULT 0
    );
    PRINT 'Tabla categorias creada.';
END
ELSE
    PRINT 'Tabla categorias ya existe.';
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: productos
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='productos' AND xtype='U')
BEGIN
    CREATE TABLE productos (
        id              INT IDENTITY(1,1) PRIMARY KEY,
        categoria_id    INT NOT NULL REFERENCES categorias(id),
        nombre          VARCHAR(255) NOT NULL,
        descripcion     VARCHAR(MAX) NULL,
        imagen_url      VARCHAR(500) NULL,
        precio_opcional DECIMAL(10,2) NULL,
        destacado       BIT NOT NULL DEFAULT 0,
        activo          BIT NOT NULL DEFAULT 1,
        posicion        INT NOT NULL DEFAULT 0
    );
    PRINT 'Tabla productos creada.';
END
ELSE
    PRINT 'Tabla productos ya existe.';
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: abastecemos_items
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='abastecemos_items' AND xtype='U')
BEGIN
    CREATE TABLE abastecemos_items (
        id          INT IDENTITY(1,1) PRIMARY KEY,
        titulo      VARCHAR(255) NOT NULL,
        descripcion VARCHAR(MAX) NULL,
        icono_url   VARCHAR(500) NULL,
        activo      BIT NOT NULL DEFAULT 1,
        posicion    INT NOT NULL DEFAULT 0
    );
    PRINT 'Tabla abastecemos_items creada.';
END
ELSE
    PRINT 'Tabla abastecemos_items ya existe.';
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: banner_distribucion
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='banner_distribucion' AND xtype='U')
BEGIN
    CREATE TABLE banner_distribucion (
        id          INT IDENTITY(1,1) PRIMARY KEY,
        titulo      VARCHAR(255) NULL,
        descripcion VARCHAR(MAX) NULL,
        imagen_url  VARCHAR(500) NULL,
        boton_texto VARCHAR(100) NULL,
        boton_url   VARCHAR(500) NULL,
        activo      BIT NOT NULL DEFAULT 1
    );
    PRINT 'Tabla banner_distribucion creada.';
END
ELSE
    PRINT 'Tabla banner_distribucion ya existe.';
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: contactos
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='contactos' AND xtype='U')
BEGIN
    CREATE TABLE contactos (
        id               INT IDENTITY(1,1) PRIMARY KEY,
        nombre           VARCHAR(255) NOT NULL,
        cargo            VARCHAR(255) NULL,
        foto_url         VARCHAR(500) NULL,
        telefono         VARCHAR(50) NULL,
        whatsapp_numero  VARCHAR(50) NULL,
        whatsapp_mensaje VARCHAR(500) NULL,
        activo           BIT NOT NULL DEFAULT 1,
        posicion         INT NOT NULL DEFAULT 0
    );
    PRINT 'Tabla contactos creada.';
END
ELSE
    PRINT 'Tabla contactos ya existe.';
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: marcas_aliadas
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='marcas_aliadas' AND xtype='U')
BEGIN
    CREATE TABLE marcas_aliadas (
        id        INT IDENTITY(1,1) PRIMARY KEY,
        nombre    VARCHAR(255) NOT NULL,
        logo_url  VARCHAR(500) NULL,
        url_sitio VARCHAR(500) NULL,
        activo    BIT NOT NULL DEFAULT 1,
        posicion  INT NOT NULL DEFAULT 0
    );
    PRINT 'Tabla marcas_aliadas creada.';
END
ELSE
    PRINT 'Tabla marcas_aliadas ya existe.';
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: auditoria
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='auditoria' AND xtype='U')
BEGIN
    CREATE TABLE auditoria (
        id              INT IDENTITY(1,1) PRIMARY KEY,
        usuario_id      INT NOT NULL REFERENCES usuarios(id),
        accion          VARCHAR(50) NOT NULL,
        tabla           VARCHAR(100) NOT NULL,
        registro_id     INT NULL,
        valor_anterior  NVARCHAR(MAX) NULL,
        valor_nuevo     NVARCHAR(MAX) NULL,
        ip_origen       VARCHAR(45) NULL,
        user_agent      VARCHAR(500) NULL,
        created_at      DATETIME2 DEFAULT GETDATE()
    );
    PRINT 'Tabla auditoria creada.';
END
ELSE
    PRINT 'Tabla auditoria ya existe.';
GO

-- ═══════════════════════════════════════════════════════════
-- TABLA: imagenes_eliminadas
-- ═══════════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='imagenes_eliminadas' AND xtype='U')
BEGIN
    CREATE TABLE imagenes_eliminadas (
        id              INT IDENTITY(1,1) PRIMARY KEY,
        ruta_original   VARCHAR(500) NOT NULL,
        nombre_archivo  VARCHAR(255) NOT NULL,
        subcarpeta      VARCHAR(50) NULL,
        tamano_bytes    INT NULL,
        eliminado_por   INT NULL REFERENCES usuarios(id),
        created_at      DATETIME2 DEFAULT GETDATE()
    );
    PRINT 'Tabla imagenes_eliminadas creada.';
END
ELSE
    PRINT 'Tabla imagenes_eliminadas ya existe.';
GO

PRINT '============================================';
PRINT 'Migración 002 completada exitosamente.';
PRINT 'Total de tablas creadas: 14';
PRINT '============================================';
GO
