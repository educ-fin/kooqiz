/**
 * src/middlewares/auth.js
 * Middlewares d'authentification et d'autorisation JWT
 */

const jwt    = require('jsonwebtoken');
const User   = require('../models/User');
const { sendError } = require('../utils/apiResponse');
const logger = require('../utils/logger');

/**
 * protect — vérifie le JWT dans le header Authorization ou le cookie
 * Attache req.user si valide
 */
const protect = async (req, res, next) => {
  try {
    let token;

    /* 1. Bearer token dans Authorization */
    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    /* 2. Cookie httpOnly (optionnel) */
    else if (req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      return sendError(res, 401, 'Accès non autorisé. Veuillez vous connecter.');
    }

    /* Vérifier le token */
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return sendError(res, 401, 'Session expirée. Veuillez vous reconnecter.');
      }
      return sendError(res, 401, 'Token invalide.');
    }

    /* Récupérer l'utilisateur (sans le mot de passe) */
    const user = await User.findById(decoded.id).select('-password -refreshToken');

    if (!user) {
      return sendError(res, 401, 'Utilisateur introuvable ou supprimé.');
    }

    if (!user.isActive) {
      return sendError(res, 403, 'Compte désactivé. Contactez l\'administrateur.');
    }

    /* Vérifier si le mot de passe a changé après l'émission du token */
    if (user.changedPasswordAfter(decoded.iat)) {
      return sendError(res, 401, 'Mot de passe modifié. Veuillez vous reconnecter.');
    }

    req.user = user;
    next();

  } catch (err) {
    logger.error('Erreur middleware protect:', err);
    sendError(res, 500, 'Erreur d\'authentification');
  }
};

/**
 * authorize — restreindre l'accès à certains rôles
 * Usage : authorize('admin', 'staff')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, 'Non authentifié.');
    }
    if (!roles.includes(req.user.role)) {
      return sendError(res, 403,
        `Accès refusé. Rôle requis : ${roles.join(' ou ')}. Votre rôle : ${req.user.role}.`
      );
    }
    next();
  };
};

/**
 * optionalAuth — récupère l'utilisateur si authentifié, sinon continue
 * Utile pour les routes publiques qui bénéficient d'un contexte user
 */
const optionalAuth = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user    = await User.findById(decoded.id).select('-password -refreshToken');
        if (user?.isActive) req.user = user;
      } catch {
        // Token invalide → on continue sans utilisateur
      }
    }
    next();
  } catch (err) {
    next();
  }
};

module.exports = { protect, authorize, optionalAuth };
