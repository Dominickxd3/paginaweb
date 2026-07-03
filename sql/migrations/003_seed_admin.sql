-- ============================================================
-- MIGRACIÓN 003: Usuario administrador inicial
-- Landing page administrable - Productos Cárnicos
-- ============================================================
-- EJECUTAR DESPUÉS de la migración 002
-- ============================================================
-- NOTA: El password_hash se genera ejecutando:
--   node -e "const b=require('bcryptjs');console.log(b.hashSync('Admin2026#Secure',10))"
-- ============================================================

USE landing_carnicos;
GO

-- Insertar usuario admin inicial (password: Admin2026#Secure)
-- Hash generado con bcryptjs hashSync('Admin2026#Secure', 10)
IF NOT EXISTS (SELECT * FROM usuarios WHERE email = 'admin@landing.com')
BEGIN
    INSERT INTO usuarios (nombre, email, password_hash, rol, activo)
    VALUES (
        'Administrador',
        'admin@landing.com',
        '$2b$10$Qozho3Telwi0mz8cyycVQespsdVpiX9TGRX6et4lUf/o.XzLy1PGu',
        'admin',
        1
    );
    PRINT 'Usuario admin creado: admin@landing.com / Admin2026#Secure';
END
ELSE
    PRINT 'Usuario admin ya existe.';
GO

PRINT 'Migración 003 completada.';
GO
