/**
 * src/server.js
 * Point d'entrée principal — HTTP + Socket.io + MongoDB
 */

require('dotenv').config();

const http          = require('http');
const { Server }    = require('socket.io');
const app           = require('./app');
const connectDB     = require('./config/database');
const { initSocket} = require('./socket/socketHandler');
const logger        = require('./utils/logger');

const PORT = parseInt(process.env.PORT) || 5000;

/* ============================================================
   CRÉATION DU SERVEUR HTTP
   ============================================================ */
const server = http.createServer(app);

/* ============================================================
   CONFIGURATION SOCKET.IO
   ============================================================ */
const allowedOrigins = (process.env.SOCKET_CORS_ORIGIN || process.env.ALLOWED_ORIGINS || 'http://localhost:8080')
  .split(',')
  .map(o => o.trim());

const io = new Server(server, {
  cors: {
    origin:      allowedOrigins,
    methods:     ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout:  20000,
  pingInterval: 10000,
  transports:   ['websocket', 'polling'],
  /* Connexion instantanée sans attendre le polling */
  allowUpgrades: true,
});

/* Rendre io accessible dans les controllers via req.app.get('io') */
app.set('io', io);

/* Initialiser les handlers Socket.io */
initSocket(io);

/* ============================================================
   DÉMARRAGE
   ============================================================ */
async function start() {
  try {
    /* 1. Connexion à MongoDB */
    await connectDB();

    /* 2. Démarrer le serveur HTTP */
    server.listen(PORT, () => {
      const env = process.env.NODE_ENV || 'development';
      const ver = process.env.API_VERSION || 'v1';

      logger.info('');
      logger.info('╔══════════════════════════════════════════╗');
      logger.info('║       KOOQIZ BACKEND — Démarré           ║');
      logger.info('╠══════════════════════════════════════════╣');
      logger.info(`║  Environnement : ${env.padEnd(24)}║`);
      logger.info(`║  Port          : ${String(PORT).padEnd(24)}║`);
      logger.info(`║  API           : /api/${ver.padEnd(20)}║`);
      logger.info(`║  URL           : http://localhost:${PORT.toString().padEnd(9)}║`);
      logger.info('╚══════════════════════════════════════════╝');
      logger.info('');
    });

  } catch (err) {
    logger.error('❌ Impossible de démarrer le serveur :', err.message);
    process.exit(1);
  }
}

/* ============================================================
   GESTION DES ERREURS PROCESS
   ============================================================ */

/* Promesse rejetée non gérée */
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection:', reason);
  /* Fermeture gracieuse */
  server.close(() => process.exit(1));
});

/* Exception non gérée */
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});

/* Arrêt propre (Ctrl+C, kill) */
process.on('SIGTERM', () => {
  logger.info('SIGTERM reçu — Fermeture gracieuse…');
  server.close(() => {
    logger.info('Serveur fermé.');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT reçu — Arrêt…');
  server.close(() => process.exit(0));
});

start();

module.exports = { server, io };
