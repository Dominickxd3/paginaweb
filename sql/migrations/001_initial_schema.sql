-- ============================================================
-- MIGRACIÓN 001: Creación de base de datos y usuario
-- Landing page administrable - Productos Cárnicos
-- ============================================================
-- EJECUTAR EN SQL SERVER MANAGEMENT STUDIO
-- Conectado como administrador del servidor (sa o equivalente)
-- ============================================================

-- 1. Crear base de datos
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'landing_carnicos')
BEGIN
    CREATE DATABASE landing_carnicos;
    PRINT 'Base de datos landing_carnicos creada.';
END
ELSE
    PRINT 'Base de datos landing_carnicos ya existe.';
GO

-- 2. Usar la base de datos
USE landing_carnicos;
GO

-- 3. Crear login a nivel servidor
IF NOT EXISTS (SELECT name FROM sys.server_principals WHERE name = 'landing_app_user')
BEGIN
    CREATE LOGIN landing_app_user WITH PASSWORD = 'L4nding!App2026#Secure';
    PRINT 'Login landing_app_user creado.';
END
ELSE
    PRINT 'Login landing_app_user ya existe.';
GO

-- 4. Crear usuario en la base de datos
IF NOT EXISTS (SELECT name FROM sys.database_principals WHERE name = 'landing_app_user')
BEGIN
    CREATE USER landing_app_user FOR LOGIN landing_app_user;
    PRINT 'Usuario landing_app_user creado en la BD.';
END
ELSE
    PRINT 'Usuario landing_app_user ya existe en la BD.';
GO

-- 5. Asignar permisos mínimos necesarios
-- Solo SELECT, INSERT, UPDATE, DELETE sobre todas las tablas
-- Sin permisos DDL (CREATE, ALTER, DROP) ni administrativos
EXEC sp_addrolemember 'db_datareader', 'landing_app_user';
EXEC sp_addrolemember 'db_datawriter', 'landing_app_user';
PRINT 'Permisos de lectura/escritura asignados a landing_app_user.';
GO

-- 6. Crear esquema por defecto (opcional)
IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = 'landing')
BEGIN
    CREATE SCHEMA landing;
    PRINT 'Esquema landing creado.';
END
GO

PRINT '============================================';
PRINT 'Migración 001 completada exitosamente.';
PRINT '============================================';
PRINT '';
PRINT 'USUARIO CREADO:';
PRINT '  Login:    landing_app_user';
PRINT '  Password: L4nding!App2026#Secure';
PRINT '';
PRINT 'PRÓXIMO PASO: Ejecutar migración 002 (creación de tablas)';
GO
