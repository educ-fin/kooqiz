/**
 * src/config/database.js
 * Connexion MongoDB via Mongoose avec retry automatique
 */

const mongoose = require('mongoose');
const logger   = require('../utils/logger');

const MONGO_OPTIONS = {
  useNewUrlParser:    true,
  useUnifiedTopology: true,
  maxPoolSize:        10,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS:    45000,
  family:             4, // IPv4
};

let retryCount = 0;
const MAX_RETRIES = 5;

async function connectDB() {
  try {
    const uri  = process.env.MONGODB_URI;
    if (!uri) throw new Error('MONGODB_URI non défini dans les variables d\'environnement');

    const conn = await mongoose.connect(uri, MONGO_OPTIONS);
    retryCount = 0;
    logger.info(`✅ MongoDB connecté : ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    retryCount++;
    logger.error(`❌ Connexion MongoDB échouée (tentative ${retryCount}/${MAX_RETRIES}) : ${err.message}`);

    if (retryCount < MAX_RETRIES) {
      const delay = Math.min(retryCount * 2000, 10000);
      logger.info(`⏳ Nouvelle tentative dans ${delay / 1000}s…`);
      await new Promise(r => setTimeout(r, delay));
      return connectDB();
    }
    throw new Error(`Impossible de se connecter à MongoDB après ${MAX_RETRIES} tentatives`);
  }
}

/* ---- Événements Mongoose ---- */
mongoose.connection.on('disconnected', () => {
  logger.warn('⚠️  MongoDB déconnecté — tentative de reconnexion…');
});

mongoose.connection.on('reconnected', () => {
  logger.info('🔄 MongoDB reconnecté');
});

mongoose.connection.on('error', (err) => {
  logger.error(`MongoDB erreur : ${err.message}`);
});

/* ---- Fermeture propre ---- */
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  logger.info('MongoDB fermé (SIGINT)');
  process.exit(0);
});

module.exports = connectDB;
