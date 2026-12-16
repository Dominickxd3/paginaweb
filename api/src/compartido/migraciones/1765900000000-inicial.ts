import type { MigrationInterface, QueryRunner } from 'typeorm';

const esquemas = ['contenido', 'multimedia', 'seguridad', 'comercial', 'auditoria'];

export class Inicial1765900000000 implements MigrationInterface {
  async up(q: QueryRunner) {
    for (const e of esquemas) await q.query(`CREATE SCHEMA ${e}`);

    await q.query(`
CREATE TABLE seguridad.Usuario (
  Id uniqueidentifier NOT NULL CONSTRAINT PK_Usuario PRIMARY KEY,
  Correo nvarchar(120) NOT NULL CONSTRAINT UQ_Usuario_Correo UNIQUE,
  Nombre nvarchar(80) NOT NULL,
  Rol varchar(20) NOT NULL CONSTRAINT CK_Usuario_Rol CHECK (Rol IN ('administrador','publicador','editor','comercial','analista')),
  HashClave varchar(200) NOT NULL,
  DebeCambiarClave bit NOT NULL,
  SecretoTotpCifrado varchar(200) NULL,
  TotpActivo bit NOT NULL CONSTRAINT DF_Usuario_Totp DEFAULT 0,
  UltimoPasoTotp bigint NOT NULL CONSTRAINT DF_Usuario_Paso DEFAULT 0,
  IntentosFallidos int NOT NULL CONSTRAINT DF_Usuario_Intentos DEFAULT 0,
  BloqueadoHasta datetime2(3) NULL,
  Activo bit NOT NULL CONSTRAINT DF_Usuario_Activo DEFAULT 1,
  CreadoEn datetime2(3) NOT NULL CONSTRAINT DF_Usuario_Creado DEFAULT SYSUTCDATETIME(),
  UltimoAccesoEn datetime2(3) NULL
);
CREATE TABLE seguridad.Sesion (
  Id uniqueidentifier NOT NULL CONSTRAINT PK_Sesion PRIMARY KEY,
  UsuarioId uniqueidentifier NOT NULL CONSTRAINT FK_Sesion_Usuario REFERENCES seguridad.Usuario(Id),
  HashToken char(64) NOT NULL CONSTRAINT UQ_Sesion_Token UNIQUE,
  Confirmada bit NOT NULL,
  UltimoUsoEn datetime2(3) NOT NULL CONSTRAINT DF_Sesion_Uso DEFAULT SYSUTCDATETIME(),
  ExpiraEn datetime2(3) NOT NULL,
  RevocadaEn datetime2(3) NULL
);
CREATE INDEX IX_Sesion_Usuario ON seguridad.Sesion(UsuarioId);
CREATE TABLE seguridad.CodigoRecuperacion (
  Id uniqueidentifier NOT NULL CONSTRAINT PK_CodigoRecuperacion PRIMARY KEY,
  UsuarioId uniqueidentifier NOT NULL CONSTRAINT FK_Codigo_Usuario REFERENCES seguridad.Usuario(Id),
  HashCodigo char(64) NOT NULL,
  UsadoEn datetime2(3) NULL
);
CREATE INDEX IX_Codigo_Usuario ON seguridad.CodigoRecuperacion(UsuarioId);`);

    await q.query(`
CREATE TABLE contenido.Elemento (
  Id uniqueidentifier NOT NULL CONSTRAINT PK_Elemento PRIMARY KEY,
  Tipo varchar(30) NOT NULL,
  Clave varchar(60) NOT NULL,
  VersionPublicadaId uniqueidentifier NULL,
  CreadoEn datetime2(3) NOT NULL CONSTRAINT DF_Elemento_Creado DEFAULT SYSUTCDATETIME(),
  EliminadoEn datetime2(3) NULL,
  CONSTRAINT UQ_Elemento UNIQUE (Tipo, Clave)
);
CREATE TABLE contenido.Version (
  Id uniqueidentifier NOT NULL CONSTRAINT PK_Version PRIMARY KEY,
  ElementoId uniqueidentifier NOT NULL CONSTRAINT FK_Version_Elemento REFERENCES contenido.Elemento(Id),
  Numero int NOT NULL,
  Estado varchar(20) NOT NULL CONSTRAINT CK_Version_Estado CHECK (Estado IN ('borrador','vista_previa','publicado','archivado')),
  Datos nvarchar(max) NOT NULL CONSTRAINT CK_Version_Datos CHECK (ISJSON(Datos) = 1),
  CreadoPor uniqueidentifier NULL CONSTRAINT FK_Version_Usuario REFERENCES seguridad.Usuario(Id),
  ModificadoEn datetime2(3) NOT NULL CONSTRAINT DF_Version_Modificado DEFAULT SYSUTCDATETIME(),
  PublicadoEn datetime2(3) NULL,
  VersionFila rowversion NOT NULL,
  CONSTRAINT UQ_Version UNIQUE (ElementoId, Numero)
);
ALTER TABLE contenido.Elemento ADD CONSTRAINT FK_Elemento_Publicada FOREIGN KEY (VersionPublicadaId) REFERENCES contenido.Version(Id);
CREATE UNIQUE INDEX UX_Version_Borrador ON contenido.Version(ElementoId) WHERE Estado IN ('borrador','vista_previa');
CREATE TABLE contenido.Publicacion (
  Id uniqueidentifier NOT NULL CONSTRAINT PK_Publicacion PRIMARY KEY,
  Nota nvarchar(200) NOT NULL,
  PublicadoPor uniqueidentifier NULL CONSTRAINT FK_Publicacion_Usuario REFERENCES seguridad.Usuario(Id),
  PublicadoEn datetime2(3) NOT NULL CONSTRAINT DF_Publicacion_Fecha DEFAULT SYSUTCDATETIME()
);
CREATE TABLE contenido.PublicacionDetalle (
  PublicacionId uniqueidentifier NOT NULL CONSTRAINT FK_Detalle_Publicacion REFERENCES contenido.Publicacion(Id),
  VersionId uniqueidentifier NOT NULL CONSTRAINT FK_Detalle_Version REFERENCES contenido.Version(Id),
  Accion varchar(10) NOT NULL CONSTRAINT CK_Detalle_Accion CHECK (Accion IN ('publicar','retirar')),
  CONSTRAINT PK_PublicacionDetalle PRIMARY KEY (PublicacionId, VersionId)
);`);

    await q.query(`
CREATE TABLE multimedia.Recurso (
  Id uniqueidentifier NOT NULL CONSTRAINT PK_Recurso PRIMARY KEY,
  Nombre nvarchar(120) NOT NULL,
  TextoAlternativo nvarchar(250) NOT NULL,
  Procedencia varchar(30) NOT NULL CONSTRAINT CK_Recurso_Procedencia CHECK (Procedencia IN ('corporativa','marca-aliada','banco-con-licencia','generada-con-ia','marcador')),
  Licencia nvarchar(300) NOT NULL CONSTRAINT DF_Recurso_Licencia DEFAULT '',
  RevisadoPor uniqueidentifier NULL CONSTRAINT FK_Recurso_Usuario REFERENCES seguridad.Usuario(Id),
  RevisadoEn datetime2(3) NULL,
  CreadoEn datetime2(3) NOT NULL CONSTRAINT DF_Recurso_Creado DEFAULT SYSUTCDATETIME(),
  EliminadoEn datetime2(3) NULL,
  VersionFila rowversion NOT NULL
);
CREATE TABLE multimedia.VersionRecurso (
  Id uniqueidentifier NOT NULL CONSTRAINT PK_VersionRecurso PRIMARY KEY,
  RecursoId uniqueidentifier NOT NULL CONSTRAINT FK_VersionRecurso_Recurso REFERENCES multimedia.Recurso(Id),
  Numero int NOT NULL,
  HashSha256 char(64) NOT NULL,
  Ancho int NOT NULL,
  Alto int NOT NULL,
  Bytes int NOT NULL,
  CreadoPor uniqueidentifier NULL CONSTRAINT FK_VersionRecurso_Usuario REFERENCES seguridad.Usuario(Id),
  CreadoEn datetime2(3) NOT NULL CONSTRAINT DF_VersionRecurso_Creado DEFAULT SYSUTCDATETIME(),
  CONSTRAINT UQ_VersionRecurso UNIQUE (RecursoId, Numero)
);
CREATE TABLE multimedia.Variante (
  VersionRecursoId uniqueidentifier NOT NULL CONSTRAINT FK_Variante_Version REFERENCES multimedia.VersionRecurso(Id) ON DELETE CASCADE,
  Ancho int NOT NULL,
  Bytes int NOT NULL,
  CONSTRAINT PK_Variante PRIMARY KEY (VersionRecursoId, Ancho)
);
CREATE TABLE multimedia.UsoRecurso (
  VersionId uniqueidentifier NOT NULL CONSTRAINT FK_Uso_Version REFERENCES contenido.Version(Id),
  VersionRecursoId uniqueidentifier NOT NULL CONSTRAINT FK_Uso_VersionRecurso REFERENCES multimedia.VersionRecurso(Id),
  CONSTRAINT PK_UsoRecurso PRIMARY KEY (VersionId, VersionRecursoId)
);
CREATE INDEX IX_Uso_Recurso ON multimedia.UsoRecurso(VersionRecursoId);

CREATE TABLE comercial.PedidoIniciado (
  Id uniqueidentifier NOT NULL CONSTRAINT PK_PedidoIniciado PRIMARY KEY,
  Codigo char(7) NOT NULL,
  Origen varchar(20) NOT NULL CONSTRAINT CK_Pedido_Origen CHECK (Origen IN ('pedido','corte','asesor','provincia')),
  Negocio nvarchar(40) NULL,
  Ubicacion varchar(20) NULL,
  Producto nvarchar(80) NULL,
  AsesorId uniqueidentifier NULL CONSTRAINT FK_Pedido_Asesor REFERENCES contenido.Elemento(Id),
  Estado varchar(12) NOT NULL CONSTRAINT DF_Pedido_Estado DEFAULT 'iniciado' CONSTRAINT CK_Pedido_Estado CHECK (Estado IN ('iniciado','vendido','no_vendido')),
  CreadoEn datetime2(3) NOT NULL CONSTRAINT DF_Pedido_Creado DEFAULT SYSUTCDATETIME()
);
CREATE INDEX IX_Pedido_Creado ON comercial.PedidoIniciado(CreadoEn DESC);
CREATE INDEX IX_Pedido_Codigo ON comercial.PedidoIniciado(Codigo);

CREATE TABLE auditoria.Registro (
  Id bigint IDENTITY NOT NULL CONSTRAINT PK_Registro PRIMARY KEY,
  Momento datetime2(3) NOT NULL CONSTRAINT DF_Registro_Momento DEFAULT SYSUTCDATETIME(),
  UsuarioId uniqueidentifier NULL,
  Accion varchar(60) NOT NULL,
  Entidad varchar(40) NOT NULL,
  EntidadId varchar(60) NOT NULL,
  Resumen nvarchar(300) NOT NULL,
  Antes nvarchar(max) NULL,
  Despues nvarchar(max) NULL,
  IdSolicitud varchar(60) NULL
);`);

    await q.query(`
CREATE TRIGGER auditoria.ImpedirCambios ON auditoria.Registro INSTEAD OF UPDATE, DELETE AS
BEGIN
  THROW 50010, 'La auditoría no se puede modificar ni borrar.', 1;
END`);
  }

  /** Volver atrás borraría todos los datos: se restaura un respaldo. */
  async down() {
    throw new Error('La migración inicial no se revierte. Restaura un respaldo.');
  }
}
