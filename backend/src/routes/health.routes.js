const { Router } = require('express');
const { testConnection } = require('../config/db');

const router = Router();

router.get('/', async (_req, res) => {
  const dbStatus = await testConnection();

  const health = {
    status: dbStatus.connected ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    nodeVersion: process.version,
    environment: process.env.NODE_ENV || 'development',
    database: dbStatus,
  };

  const httpStatus = dbStatus.connected ? 200 : 503;
  res.status(httpStatus).json(health);
});

module.exports = router;
