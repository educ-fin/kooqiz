/**
 * src/app.js
 * Configuration complète de l'application Express
 * Séparé du server.js pour faciliter les tests
 */

require('dotenv').config();

const express         = require('express');
const cors            = require('cors');
const helmet          = require('helmet');
const morgan          = require('morgan');
const compression     = require('compression');
const rateLimit       = require('express-rate-limit');
const mongoSanitize   = require('express-mongo-sanitize');
const hpp             = require('hpp');
const path            = require('path');

const routes          = require('./routes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const logger          = require('./utils/logger');

const app = express();

/* ============================================================
   TRUST PROXY (nécessaire derrière Nginx/Heroku)
   ============================================================ */
app.set('trust proxy', 1);

/* ============================================================
   SÉCURITÉ — Helmet (headers HTTP)
   ============================================================ */
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));

/* ============================================================
   CORS
   ============================================================ */
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:8080')
  .split(',')
  .map(o => o.trim());

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      return callback(null, true);
    }
    callback(new Error(`CORS bloqué pour l'origine : ${origin}`));
  },
  credentials:     true,
  methods:         ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders:  ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders:  ['X-Total-Count'],
}));

app.options('*', cors());

/* ============================================================
   COMPRESSION
   ============================================================ */
app.use(compression());

/* ============================================================
   BODY PARSERS
   ============================================================ */
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

/* ============================================================
   SANITIZATION — NoSQL injection + XSS + HPP
   ============================================================ */
app.use(mongoSanitize());
app.use(hpp());

/* ============================================================
   RATE LIMITING
   ============================================================ */
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max:      parseInt(process.env.RATE_LIMIT_MAX)        || 100,
  message:  { success: false, message: 'Trop de requêtes. Réessayez dans quelques minutes.' },
  standardHeaders: true,
  legacyHeaders:   false,
  skip: (req) => req.path === '/api/v1/health',
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      10,
  message:  { success: false, message: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' },
  standardHeaders: true,
  legacyHeaders:   false,
});

app.use('/api', globalLimiter);
app.use('/api/v1/auth/login',    authLimiter);
app.use('/api/v1/auth/register', authLimiter);

/* ============================================================
   LOGGING — Morgan vers Winston
   ============================================================ */
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', { stream: logger.stream }));
}

/* ============================================================
   FICHIERS STATIQUES (uploads locaux)
   ============================================================ */
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

/* ============================================================
   SWAGGER — Documentation interactive
   ============================================================ */
if (process.env.NODE_ENV !== 'production' || process.env.SWAGGER_ENABLED === 'true') {
  const swaggerUi   = require('swagger-ui-express');
  const swaggerSpec = require('./config/swagger');

  const API_PREFIX = `/api/${process.env.API_VERSION || 'v1'}`;

  app.use(`${API_PREFIX}/docs`, swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'Kooqiz API Docs',
    customfavIcon:   '/favicon.ico',
    swaggerOptions: {
      persistAuthorization: true,          // garde le token entre les refreshes
      displayRequestDuration: true,        // affiche la durée des requêtes
      docExpansion: 'none',               // sections fermées par défaut
      filter: true,                        // barre de recherche
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
    customCss: `
      .swagger-ui .topbar { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); }
      .swagger-ui .topbar-wrapper img { content: url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTIwIiBoZWlnaHQ9IjMwIiB2aWV3Qm94PSIwIDAgMTIwIDMwIiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjx0ZXh0IHg9IjUiIHk9IjIyIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtd2VpZ2h0PSJib2xkIiBmb250LXNpemU9IjE4IiBmaWxsPSIjZTJiOTZlIj5Lb29xaXo8L3RleHQ+PC9zdmc+'); }
      .swagger-ui .info .title { color: #e2b96e; }
    `,
  }));

  /* Endpoint pour télécharger la spec JSON */
  app.get(`${API_PREFIX}/docs.json`, (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  logger.info(`📚 Swagger UI disponible sur ${API_PREFIX}/docs`);
}

/* ============================================================
   ROUTES API
   ============================================================ */
const API_PREFIX = `/api/${process.env.API_VERSION || 'v1'}`;
app.use(API_PREFIX, routes);

/* ============================================================
   GESTION DES ERREURS
   ============================================================ */
app.use(notFound);
app.use(errorHandler);

module.exports = app;
