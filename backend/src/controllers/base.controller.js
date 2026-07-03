const { getPool } = require('../config/db');
const { logger, auditLogger } = require('../utils/logger');

function createCrudController(tableName, options = {}) {
  const {
    allowedColumns = '*',
    orderBy = 'posicion ASC, id ASC',
    idColumn = 'id',
    softDelete = true,
  } = options;

  async function getAll(req, res, next) {
    try {
      const pool = await getPool();
      const result = await pool.request()
        .query(`SELECT ${allowedColumns} FROM ${tableName} ORDER BY ${orderBy}`);
      res.json(result.recordset);
    } catch (error) {
      next(error);
    }
  }

  async function getById(req, res, next) {
    try {
      const pool = await getPool();
      const result = await pool.request()
        .input('id', req.params[idColumn])
        .query(`SELECT ${allowedColumns} FROM ${tableName} WHERE ${idColumn} = @id`);
      if (result.recordset.length === 0) {
        return res.status(404).json({ error: 'Registro no encontrado.' });
      }
      res.json(result.recordset[0]);
    } catch (error) {
      next(error);
    }
  }

  async function create(req, res, next) {
    try {
      const columns = Object.keys(req.body);
      const params = columns.map((c) => `@${c}`);
      const values = columns.map((c) => req.body[c]);

      const pool = await getPool();
      const request = pool.request();
      columns.forEach((col, i) => {
        request.input(col, values[i]);
      });

      const result = await request.query(`
        INSERT INTO ${tableName} (${columns.join(', ')})
        OUTPUT INSERTED.*
        VALUES (${params.join(', ')})
      `);

      auditLogger.info('CRUD: registro creado', {
        tabla: tableName,
        registroId: result.recordset[0]?.[idColumn],
        usuarioId: req.user?.id,
      });

      res.status(201).json(result.recordset[0]);
    } catch (error) {
      next(error);
    }
  }

  async function update(req, res, next) {
    try {
      const columns = Object.keys(req.body).filter((c) => c !== idColumn);
      if (columns.length === 0) {
        return res.status(400).json({ error: 'No hay campos para actualizar.' });
      }

      const setClause = columns.map((c) => `${c} = @${c}`).join(', ');
      const pool = await getPool();
      const request = pool.request();
      request.input(idColumn, req.params[idColumn]);
      columns.forEach((col) => {
        request.input(col, req.body[col]);
      });

      const result = await request.query(`
        UPDATE ${tableName}
        SET ${setClause}
        OUTPUT INSERTED.*
        WHERE ${idColumn} = @${idColumn}
      `);

      if (result.recordset.length === 0) {
        return res.status(404).json({ error: 'Registro no encontrado.' });
      }

      auditLogger.info('CRUD: registro actualizado', {
        tabla: tableName,
        registroId: req.params[idColumn],
        usuarioId: req.user?.id,
      });

      res.json(result.recordset[0]);
    } catch (error) {
      next(error);
    }
  }

  async function remove(req, res, next) {
    try {
      const pool = await getPool();

      if (softDelete) {
        const result = await pool.request()
          .input('id', req.params[idColumn])
          .query(`
            UPDATE ${tableName}
            SET activo = 0
            OUTPUT INSERTED.*
            WHERE ${idColumn} = @id
          `);

        if (result.recordset.length === 0) {
          return res.status(404).json({ error: 'Registro no encontrado.' });
        }

        auditLogger.info('CRUD: registro desactivado (soft delete)', {
          tabla: tableName,
          registroId: req.params[idColumn],
          usuarioId: req.user?.id,
        });

        return res.json({ message: 'Registro desactivado exitosamente.' });
      }

      const result = await pool.request()
        .input('id', req.params[idColumn])
        .query(`DELETE FROM ${tableName} OUTPUT DELETED.* WHERE ${idColumn} = @id`);

      if (result.recordset.length === 0) {
        return res.status(404).json({ error: 'Registro no encontrado.' });
      }

      auditLogger.info('CRUD: registro eliminado', {
        tabla: tableName,
        registroId: req.params[idColumn],
        usuarioId: req.user?.id,
      });

      res.json({ message: 'Registro eliminado exitosamente.' });
    } catch (error) {
      next(error);
    }
  }

  return { getAll, getById, create, update, remove };
}

module.exports = createCrudController;
