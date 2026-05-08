/**
 * src/utils/logger.js
 * Winston logger : fichiers rotatifs + console colorée
 */

const winston = require('winston');
const path    = require('path');
const fs      = require('fs');

// S'assurer que le dossier logs existe
const logDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

/* ---- Format console ---- */
const consoleFormat = printf(({ level, message, timestamp, stack }) => {
  const msg = stack || message;
  return `${timestamp} [${level}] ${msg}`;
});

/* ---- Format fichier ---- */
const fileFormat = combine(timestamp(), errors({ stack: true }), json());

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), errors({ stack: true })),

  transports: [
    /* Console (dev seulement) */
    ...(process.env.NODE_ENV !== 'production' ? [
      new winston.transports.Console({
        format: combine(colorize({ all: true }), timestamp({ format: 'HH:mm:ss' }), consoleFormat),
      }),
    ] : []),

    /* Fichier erreurs */
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level:    'error',
      format:   fileFormat,
      maxsize:  10 * 1024 * 1024, // 10 MB
      maxFiles: 5,
    }),

    /* Fichier combiné */
    new winston.transports.File({
      filename: path.join(logDir, 'combined.log'),
      format:   fileFormat,
      maxsize:  20 * 1024 * 1024, // 20 MB
      maxFiles: 10,
    }),
  ],

  exceptionHandlers: [
    new winston.transports.File({ filename: path.join(logDir, 'exceptions.log') }),
  ],
});

/* Flux Morgan → Winston */
logger.stream = {
  write: (message) => logger.http(message.trim()),
};

module.exports = logger;
