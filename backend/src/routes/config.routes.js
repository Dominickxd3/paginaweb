const { Router } = require('express');
const { getPool } = require('../config/db');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { auditLogger } = require('../utils/logger');

const router = Router();

router.get('/', authenticate, authorize('admin', 'editor'), async (req, res, next) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query('SELECT * FROM config_sitio WHERE id = 1');
    res.json(result.recordset[0] || {});
  } catch (error) {
    next(error);
  }
});

router.put('/', authenticate, authorize('admin', 'editor'), async (req, res, next) => {
  try {
    const { logo_url, empresa_nombre, seo_title, seo_description, direccion, telefono, email } = req.body;

    const pool = await getPool();
    const result = await pool.request()
      .input('logo_url', logo_url)
      .input('empresa_nombre', empresa_nombre)
      .input('seo_title', seo_title)
      .input('seo_description', seo_description)
      .input('direccion', direccion)
      .input('telefono', telefono)
      .input('email', email)
      .query(`
        MERGE config_sitio AS target
        USING (SELECT 1 AS id) AS source
        ON target.id = source.id
        WHEN MATCHED THEN
          UPDATE SET logo_url = @logo_url, empresa_nombre = @empresa_nombre,
            seo_title = @seo_title, seo_description = @seo_description,
            direccion = @direccion, telefono = @telefono, email = @email,
            updated_at = GETDATE()
        WHEN NOT MATCHED THEN
          INSERT (logo_url, empresa_nombre, seo_title, seo_description, direccion, telefono, email)
          VALUES (@logo_url, @empresa_nombre, @seo_title, @seo_description, @direccion, @telefono, @email);
        SELECT * FROM config_sitio WHERE id = 1;
      `);

    auditLogger.info('Configuración del sitio actualizada', { usuarioId: req.user?.id });

    res.json(result.recordset[0]);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
