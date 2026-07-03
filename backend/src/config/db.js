const sql = require('mssql');
const env = require('./env');
const { logger } = require('../utils/logger');

const config = {
  server: env.db.server,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

let pool = null;

async function getPool() {
  if (!pool) {
    logger.info('Creando pool de conexión a SQL Server...');
    pool = await sql.connect(config);
    logger.info('Pool de SQL Server conectado exitosamente.');
  }
  return pool;
}

async function testConnection() {
  try {
    const p = await getPool();
    await p.request().query('SELECT 1 AS result');
    return { connected: true };
  } catch (error) {
    logger.error('Error al conectar con SQL Server:', error.message);
    return { connected: false, error: error.message };
  }
}

async function closePool() {
  if (pool) {
    try {
      await pool.close();
      pool = null;
      logger.info('Pool de SQL Server cerrado.');
    } catch (error) {
      logger.error('Error al cerrar pool:', error.message);
    }
  }
}

module.exports = { getPool, testConnection, closePool, sql };
