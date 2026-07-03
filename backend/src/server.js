const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const path = require('path');

const env = require('./config/env');
const { logger } = require('./utils/logger');
const corsMiddleware = require('./middleware/cors');
const errorHandler = require('./middleware/errorHandler');
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const publicRoutes = require('./routes/public.routes');
const configRoutes = require('./routes/config.routes');
const { mountAdminRoutes } = require('./routes/admin.routes');

const app = express();

// ─── Seguridad ───────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));

// ─── CORS ────────────────────────────────────────────────
app.use(corsMiddleware);

// ─── Body parsing ────────────────────────────────────────
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// ─── Cookies HttpOnly ────────────────────────────────────
app.use(cookieParser(env.cookie.secret));

// ─── Archivos estáticos (uploads) ────────────────────────
const DANGEROUS_EXTENSIONS = /\.(php|exe|bat|cmd|sh|pl|cgi|asp|aspx|jsp|py|rb|msi|scr|jar)$/i;
const VALID_IMAGE_EXTENSIONS = /\.(jpg|jpeg|png|webp)$/i;

app.use('/api/uploads', (req, res, next) => {
  const decodedPath = decodeURIComponent(req.path);

  if (decodedPath.includes('..') || decodedPath.includes('~')) {
    return res.status(403).json({ error: 'Path traversal detectado.' });
  }

  const basename = path.basename(decodedPath);

  if (basename.startsWith('.')) {
    return res.status(403).json({ error: 'Archivos ocultos no permitidos.' });
  }

  if (DANGEROUS_EXTENSIONS.test(basename)) {
    return res.status(403).json({ error: 'Tipo de archivo no permitido.' });
  }

  if (basename.includes('.') && !VALID_IMAGE_EXTENSIONS.test(basename)) {
    return res.status(403).json({ error: 'Solo imágenes (jpg, jpeg, png, webp).' });
  }

  next();
}, express.static(path.resolve(env.uploads.path)));

// ─── Rutas ───────────────────────────────────────────────
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/admin/config', configRoutes);
mountAdminRoutes(app);

// ─── 404 ─────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// ─── Error handler global ────────────────────────────────
app.use(errorHandler);

// ─── Inicio del servidor ────────────────────────────────
app.listen(env.port, env.host, () => {
  logger.info(`Servidor iniciado en http://${env.host}:${env.port}`);
  logger.info(`Entorno: ${env.nodeEnv}`);
  logger.info(`Health check: http://${env.host}:${env.port}/api/health`);
});

process.on('SIGINT', () => {
  logger.info('Servidor detenido por señal SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Servidor detenido por señal SIGTERM');
  process.exit(0);
});

process.on('uncaughtException', (err) => {
  logger.error('Excepción no capturada:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Promesa rechazada sin capturar:', reason);
});

module.exports = app;
