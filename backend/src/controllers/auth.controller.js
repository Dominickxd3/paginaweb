const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { getPool } = require('../config/db');
const { logger, auditLogger } = require('../utils/logger');

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: 'strict',
  path: '/',
  maxAge: 8 * 60 * 60 * 1000,
};

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son requeridos.' });
    }

    const pool = await getPool();
    const result = await pool.request()
      .input('email', email.toLowerCase().trim())
      .query('SELECT * FROM usuarios WHERE email = @email AND activo = 1');

    const user = result.recordset[0];

    if (!user) {
      auditLogger.info('Intento de login fallido: usuario no encontrado', { email });
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    if (user.bloqueado_hasta && new Date(user.bloqueado_hasta) > new Date()) {
      const minutos = Math.ceil((new Date(user.bloqueado_hasta) - new Date()) / 60000);
      return res.status(423).json({
        error: `Cuenta bloqueada. Intente de nuevo en ${minutos} minuto(s).`,
      });
    }

    const passwordValido = await bcrypt.compare(password, user.password_hash);

    if (!passwordValido) {
      const nuevosIntentos = user.intentos_fallidos + 1;
      auditLogger.info('Intento de login fallido: contraseña incorrecta', {
        email,
        intentos: nuevosIntentos,
      });

      if (nuevosIntentos >= 5) {
        const bloqueo = new Date(Date.now() + 15 * 60 * 1000);
        await pool.request()
          .input('intentos', nuevosIntentos)
          .input('bloqueo', bloqueo)
          .input('email', email)
          .query('UPDATE usuarios SET intentos_fallidos = @intentos, bloqueado_hasta = @bloqueo WHERE email = @email');
        logger.warn(`Cuenta bloqueada por 15 min: ${email}`);
        return res.status(423).json({
          error: 'Demasiados intentos fallidos. Cuenta bloqueada por 15 minutos.',
        });
      }

      await pool.request()
        .input('intentos', nuevosIntentos)
        .input('email', email)
        .query('UPDATE usuarios SET intentos_fallidos = @intentos WHERE email = @email');

      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    const token = jwt.sign(
      { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol },
      env.jwt.secret,
      { expiresIn: env.jwt.expiresIn }
    );

    await pool.request()
      .input('id', user.id)
      .query('UPDATE usuarios SET ultimo_login_at = GETDATE(), intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = @id');

    res.cookie('token', token, COOKIE_OPTIONS);

    auditLogger.info('Login exitoso', { usuarioId: user.id, email: user.email, rol: user.rol });

    res.json({
      message: 'Login exitoso',
      user: { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol },
    });
  } catch (error) {
    next(error);
  }
}

function logout(_req, res) {
  res.clearCookie('token', { path: '/' });
  res.json({ message: 'Sesión cerrada exitosamente.' });
}

function verify(req, res) {
  res.json({
    user: req.user,
  });
}

module.exports = { login, logout, verify };
