const jwt = require('jsonwebtoken');
const env = require('../config/env');

function authenticate(req, res, next) {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({ error: 'Token de autenticación no proporcionado.' });
  }

  try {
    const decoded = jwt.verify(token, env.jwt.secret);
    req.user = decoded;
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError'
      ? 'Sesión expirada. Inicie sesión nuevamente.'
      : 'Token inválido.';
    return res.status(401).json({ error: message });
  }
}

module.exports = authenticate;
