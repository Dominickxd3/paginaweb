const { logger } = require('../utils/logger');

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'No autenticado.' });
    }

    if (!allowedRoles.includes(req.user.rol)) {
      logger.warn(`Acceso denegado: usuario ${req.user.id} con rol ${req.user.rol} intentó acceder a ${req.originalUrl}`);
      return res.status(403).json({ error: 'No tiene permisos para realizar esta acción.' });
    }

    next();
  };
}

module.exports = authorize;
