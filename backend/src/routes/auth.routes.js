const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const authenticate = require('../middleware/auth');
const { login, logout, verify } = require('../controllers/auth.controller');

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Demasiados intentos de inicio de sesión. Intente de nuevo en 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/login', loginLimiter, login);
router.post('/logout', logout);
router.get('/verify', authenticate, verify);

module.exports = router;
