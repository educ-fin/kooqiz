/**
 * src/controllers/authController.js
 * Inscription, connexion, refresh token, profil
 */

const User      = require('../models/User');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const logger    = require('../utils/logger');

/* ---- Helpers ---- */
const sendTokens = (res, user, statusCode = 200, message = 'Succès') => {
  const accessToken  = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  // Sauvegarder refresh token (hashé idéalement en prod)
  user.refreshToken = refreshToken;
  user.save({ validateBeforeSave: false });

  /* Cookie httpOnly optionnel */
  const cookieOpts = {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge:   30 * 24 * 60 * 60 * 1000, // 30 jours
  };
  res.cookie('accessToken',  accessToken,  { ...cookieOpts, maxAge: 7 * 24 * 60 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, cookieOpts);

  return sendSuccess(res, statusCode, message, {
    accessToken,
    refreshToken,
    user: user.toSafeObject(),
  });
};

/* ============================================================
   POST /auth/register
   ============================================================ */
exports.register = async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;

    const exists = await User.findOne({ email });
    if (exists) return sendError(res, 409, 'Un compte existe déjà avec cet email.');

    const user = await User.create({ name, email, phone, password, role: 'client' });
    logger.info(`Nouvel utilisateur : ${user.email}`);
    sendTokens(res, user, 201, 'Compte créé avec succès');
  } catch (err) { next(err); }
};

/* ============================================================
   POST /auth/login
   ============================================================ */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) return sendError(res, 401, 'Email ou mot de passe incorrect.');

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return sendError(res, 401, 'Email ou mot de passe incorrect.');

    if (!user.isActive) return sendError(res, 403, 'Compte désactivé.');

    user.lastLogin = new Date();
    logger.info(`Connexion : ${user.email} (${user.role})`);
    sendTokens(res, user, 200, 'Connexion réussie');
  } catch (err) { next(err); }
};

/* ============================================================
   POST /auth/refresh
   ============================================================ */
exports.refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    const token = refreshToken || req.cookies?.refreshToken;

    if (!token) return sendError(res, 401, 'Refresh token manquant.');

    const jwt     = require('jsonwebtoken');
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch {
      return sendError(res, 401, 'Refresh token invalide ou expiré.');
    }

    const user = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.refreshToken !== token) {
      return sendError(res, 401, 'Refresh token révoqué.');
    }

    sendTokens(res, user, 200, 'Token renouvelé');
  } catch (err) { next(err); }
};

/* ============================================================
   POST /auth/logout
   ============================================================ */
exports.logout = async (req, res, next) => {
  try {
    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, { refreshToken: null });
    }
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    sendSuccess(res, 200, 'Déconnexion réussie');
  } catch (err) { next(err); }
};

/* ============================================================
   GET /auth/me
   ============================================================ */
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    sendSuccess(res, 200, 'Profil récupéré', user.toSafeObject());
  } catch (err) { next(err); }
};

/* ============================================================
   PUT /auth/me  — Mise à jour du profil
   ============================================================ */
exports.updateMe = async (req, res, next) => {
  try {
    /* Empêcher la modification du mot de passe et du rôle via cette route */
    const { password, role, ...allowedFields } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: allowedFields },
      { new: true, runValidators: true }
    );
    sendSuccess(res, 200, 'Profil mis à jour', user.toSafeObject());
  } catch (err) { next(err); }
};

/* ============================================================
   PUT /auth/change-password
   ============================================================ */
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) return sendError(res, 400, 'Mot de passe actuel incorrect.');

    user.password = newPassword;
    await user.save();
    sendTokens(res, user, 200, 'Mot de passe modifié avec succès');
  } catch (err) { next(err); }
};
