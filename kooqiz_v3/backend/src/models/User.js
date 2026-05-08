/**
 * src/models/User.js
 * Modèle utilisateur — admin et clients
 */

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');

const userSchema = new mongoose.Schema({

  name: {
    type:     String,
    required: [true, 'Le nom est obligatoire'],
    trim:     true,
    minlength:[2,  'Le nom doit contenir au moins 2 caractères'],
    maxlength:[60, 'Le nom ne peut pas dépasser 60 caractères'],
  },

  email: {
    type:      String,
    required:  [true, 'L\'email est obligatoire'],
    unique:    true,
    lowercase: true,
    trim:      true,
    match:     [/^\S+@\S+\.\S+$/, 'Format d\'email invalide'],
  },

  phone: {
    type:  String,
    trim:  true,
    match: [/^[+]?[\d\s\-()]{8,20}$/, 'Numéro de téléphone invalide'],
  },

  password: {
    type:     String,
    required: [true, 'Le mot de passe est obligatoire'],
    minlength:[8,   'Le mot de passe doit contenir au moins 8 caractères'],
    select:   false, // jamais renvoyé par défaut dans les requêtes
  },

  role: {
    type:    String,
    enum:    ['client', 'admin', 'staff'],
    default: 'client',
  },

  avatar: {
    url:      { type: String, default: null },
    publicId: { type: String, default: null },
  },

  address: {
    street:   String,
    city:     String,
    quarter:  String,
  },

  isActive: {
    type:    Boolean,
    default: true,
  },

  isEmailVerified: {
    type:    Boolean,
    default: false,
  },

  lastLogin: Date,

  passwordChangedAt:   Date,
  passwordResetToken:  String,
  passwordResetExpires:Date,

  refreshToken: {
    type:   String,
    select: false,
  },

}, {
  timestamps: true,
  toJSON:  { virtuals: true },
  toObject:{ virtuals: true },
});

/* ============================================================
   INDEXES
   ============================================================ */
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });

/* ============================================================
   VIRTUAL
   ============================================================ */
userSchema.virtual('initials').get(function () {
  return this.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
});

/* ============================================================
   PRE-SAVE : hashage du mot de passe
   ============================================================ */
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt   = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  if (!this.isNew) this.passwordChangedAt = Date.now() - 1000;
  next();
});

/* ============================================================
   MÉTHODES D'INSTANCE
   ============================================================ */

/** Vérifier le mot de passe */
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/** Générer un JWT access token */
userSchema.methods.generateAccessToken = function () {
  return jwt.sign(
    { id: this._id, role: this.role, email: this.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/** Générer un JWT refresh token */
userSchema.methods.generateRefreshToken = function () {
  return jwt.sign(
    { id: this._id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' }
  );
};

/** Vérifier si le mot de passe a changé après émission du JWT */
userSchema.methods.changedPasswordAfter = function (jwtIssuedAt) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return jwtIssuedAt < changedTimestamp;
  }
  return false;
};

/** Supprimer les champs sensibles avant envoi JSON */
userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
