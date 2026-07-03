const { Router } = require('express');
const { getPool } = require('../config/db');

const router = Router();

const PUBLIC_QUERIES = {
  config: 'SELECT * FROM config_sitio WHERE id = 1',
  hero: 'SELECT * FROM hero_slides WHERE activo = 1 ORDER BY posicion ASC',
  trayectoria: 'SELECT * FROM trayectoria WHERE activo = 1',
  nosotros: 'SELECT * FROM nosotros WHERE activo = 1 ORDER BY posicion ASC',
  categorias: `
    SELECT c.*, (
      SELECT p.id, p.nombre, p.descripcion, p.imagen_url, p.precio_opcional, p.destacado, p.posicion
      FROM productos p
      WHERE p.categoria_id = c.id AND p.activo = 1
      ORDER BY p.posicion ASC
      FOR JSON PATH
    ) AS productos
    FROM categorias c
    WHERE c.activo = 1
    ORDER BY c.posicion ASC
  `,
  productos: `
    SELECT p.*, c.nombre AS categoria_nombre
    FROM productos p
    JOIN categorias c ON p.categoria_id = c.id
    WHERE p.activo = 1 AND c.activo = 1
    ORDER BY p.posicion ASC
  `,
  abastecemos: 'SELECT * FROM abastecemos_items WHERE activo = 1 ORDER BY posicion ASC',
  banner: 'SELECT * FROM banner_distribucion WHERE activo = 1',
  contactos: 'SELECT * FROM contactos WHERE activo = 1 ORDER BY posicion ASC',
  marcas: 'SELECT * FROM marcas_aliadas WHERE activo = 1 ORDER BY posicion ASC',
  redes: 'SELECT * FROM redes_sociales WHERE activo = 1 ORDER BY posicion ASC',
};

router.get('/home', async (_req, res, next) => {
  try {
    const pool = await getPool();
    const keys = Object.keys(PUBLIC_QUERIES);
    const promises = keys.map((key) => pool.request().query(PUBLIC_QUERIES[key]));
    const results = await Promise.all(promises);

    const data = {};
    keys.forEach((key, i) => {
      const rows = results[i].recordset;
      if (key === 'config' || key === 'banner') {
        data[key] = rows[0] || null;
      } else if (key === 'categorias') {
        data[key] = rows.map((r) => ({
          ...r,
          productos: r.productos ? JSON.parse(r.productos) : [],
        }));
      } else {
        data[key] = rows;
      }
    });

    res.json(data);
  } catch (error) {
    next(error);
  }
});

const SINGLE_ROW_KEYS = ['config', 'banner'];

Object.keys(PUBLIC_QUERIES).forEach((key) => {
  if (key === 'home') return;

  router.get(`/${key}`, async (_req, res, next) => {
    try {
      const pool = await getPool();
      const result = await pool.request().query(PUBLIC_QUERIES[key]);

      if (SINGLE_ROW_KEYS.includes(key)) {
        return res.json(result.recordset[0] || null);
      }

      if (key === 'categorias') {
        const rows = result.recordset.map((r) => ({
          ...r,
          productos: r.productos ? JSON.parse(r.productos) : [],
        }));
        return res.json(rows);
      }

      res.json(result.recordset);
    } catch (error) {
      next(error);
    }
  });
});

module.exports = router;
