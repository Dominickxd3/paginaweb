const { logger } = require('../utils/logger');

function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const message = err.statusCode
    ? err.message
    : 'Error interno del servidor';

  logger.error({
    message: err.message,
    stack: err.stack,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userId: req.user ? req.user.id : null,
    body: req.method !== 'GET' ? sanitizeBody(req.body) : undefined,
  });

  res.status(statusCode).json({
    error: statusCode === 500 ? 'Error interno del servidor' : message,
  });
}

function sanitizeBody(body) {
  if (!body) return {};
  const sanitized = { ...body };
  if (sanitized.password) sanitized.password = '[REDACTED]';
  if (sanitized.password_hash) sanitized.password_hash = '[REDACTED]';
  return sanitized;
}

module.exports = errorHandler;
