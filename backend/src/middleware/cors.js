const cors = require('cors');
const env = require('../config/env');

const allowedOrigins = [
  env.cors.frontendUrl,
  env.cors.adminUrl,
];

if (env.nodeEnv === 'development') {
  allowedOrigins.push('http://localhost:5173');
  allowedOrigins.push('http://localhost:5174');
}

const corsMiddleware = cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      const msg = `Origen no permitido por CORS: ${origin}`;
      callback(new Error(msg));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
});

module.exports = corsMiddleware;
