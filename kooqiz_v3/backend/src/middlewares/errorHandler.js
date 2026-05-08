/**
 * src/middlewares/errorHandler.js
 * Gestionnaire d'erreurs global Express
 */

const logger = require('../utils/logger');
const { sendError } = require('../utils/apiResponse');

/**
 * notFound — Route inconnue
 */
const notFound = (req, res, next) => {
  const err = new Error(`Route introuvable : ${req.method} ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
};

/**
 * errorHandler — Gestionnaire centralisé
 */
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message    = err.message || 'Erreur serveur interne';
  let errors     = null;

  /* ---- Erreurs Mongoose ---- */
  if (err.name === 'ValidationError') {
    statusCode = 422;
    message    = 'Données invalides';
    errors     = Object.values(err.errors).map(e => ({
      field:   e.path,
      message: e.message,
    }));
  }

  /* Clé dupliquée (ex: email unique) */
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'champ';
    message = `Cette valeur pour "${field}" est déjà utilisée.`;
  }

  /* Cast ObjectId invalide */
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Identifiant invalide : ${err.value}`;
  }

  /* ---- Erreurs JWT ---- */
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message    = 'Token invalide';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message    = 'Token expiré';
  }

  /* ---- Erreurs Multer ---- */
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    message    = `Fichier trop volumineux (max ${(parseInt(process.env.MAX_FILE_SIZE) / 1024 / 1024) || 5}MB)`;
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    statusCode = 400;
    message    = 'Champ de fichier non attendu';
  }

  /* ---- Log ---- */
  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} → ${statusCode} : ${message}`, {
      stack:  err.stack,
      body:   req.body,
      params: req.params,
      user:   req.user?.id,
    });
  } else {
    logger.warn(`${req.method} ${req.originalUrl} → ${statusCode} : ${message}`);
  }

  /* Stack uniquement en dev */
  const response = { success: false, message };
  if (errors)                                   response.errors = errors;
  if (process.env.NODE_ENV === 'development')   response.stack  = err.stack;

  res.status(statusCode).json(response);
};

module.exports = { notFound, errorHandler };
