/**
 * src/models/Reservation.js
 * Réservations de tables Kooqiz
 */

const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema({

  referenceNumber: {
    type:   String,
    unique: true,
    index:  true,
  },

  /* Informations client */
  customer: {
    userId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    name:    { type: String, required: [true, 'Le nom est obligatoire'], trim: true },
    phone:   { type: String, required: [true, 'Le téléphone est obligatoire'] },
    email:   { type: String },
  },

  /* Date et heure */
  date: {
    type:     Date,
    required: [true, 'La date est obligatoire'],
    validate: {
      validator: function (v) { return v > new Date(); },
      message:   'La date de réservation doit être dans le futur',
    },
    index: true,
  },

  time: {
    type:    String,
    required:[true, 'L\'heure est obligatoire'],
    match:   [/^\d{2}:\d{2}$/, 'Format d\'heure invalide (HH:MM)'],
  },

  duration: {
    type:    Number,  // minutes
    default: 90,
    min:     30,
    max:     360,
  },

  guests: {
    type:    Number,
    required:[true, 'Le nombre de convives est obligatoire'],
    min:     [1,  'Minimum 1 convive'],
    max:     [50, 'Maximum 50 convives pour une réservation standard'],
  },

  occasion: {
    type: String,
    enum: ['aucune', 'anniversaire', 'saint-valentin', 'affaires', 'amis', 'famille', 'autre'],
    default: 'aucune',
  },

  tablePreference: {
    type: String,
    enum: ['interieur', 'terrasse', 'vip', 'aucune'],
    default: 'aucune',
  },

  /* Table assignée par l'admin */
  assignedTable: {
    number: Number,
    zone:   String, // "salle principale", "terrasse", "vip"
  },

  specialRequests: {
    type:     String,
    maxlength:[500, 'Trop long (max 500 caractères)'],
  },

  adminNote: {
    type:     String,
    maxlength:[500],
  },

  /* Statut */
  status: {
    type:    String,
    enum:    ['en-attente', 'confirmee', 'annulee', 'no-show', 'terminee'],
    default: 'en-attente',
    index:   true,
  },

  /* Rappels envoyés */
  reminders: {
    sent24h: { type: Boolean, default: false },
    sent2h:  { type: Boolean, default: false },
  },

  confirmedAt: Date,
  cancelledAt: Date,
  cancelReason:String,

  /* Source */
  source: {
    type:    String,
    enum:    ['web', 'telephone', 'whatsapp', 'sur-place'],
    default: 'web',
  },

  isPrivateEvent: {
    type:    Boolean,
    default: false,
  },

}, {
  timestamps: true,
  toJSON:  { virtuals: true },
  toObject:{ virtuals: true },
});

/* ============================================================
   INDEXES
   ============================================================ */
reservationSchema.index({ date: 1, status: 1 });
reservationSchema.index({ 'customer.phone': 1 });

/* ============================================================
   VIRTUAL
   ============================================================ */
reservationSchema.virtual('dateTimeStr').get(function () {
  return `${this.date?.toISOString().slice(0, 10)} à ${this.time}`;
});

reservationSchema.virtual('endsAt').get(function () {
  if (!this.date || !this.time) return null;
  const [h, m] = this.time.split(':').map(Number);
  const d = new Date(this.date);
  d.setHours(h, m + this.duration);
  return d;
});

/* ============================================================
   PRE-SAVE : génération de la référence
   ============================================================ */
reservationSchema.pre('save', function (next) {
  if (this.isNew) {
    const prefix = 'RES';
    const date   = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    this.referenceNumber = `${prefix}-${date}-${suffix}`;
  }
  if (this.isModified('status')) {
    if (this.status === 'confirmee') this.confirmedAt = new Date();
    if (this.status === 'annulee')   this.cancelledAt = new Date();
  }
  next();
});

/* ============================================================
   MÉTHODES STATIQUES
   ============================================================ */

/** Vérifier les créneaux disponibles sur une date donnée */
reservationSchema.statics.getAvailableSlots = async function (date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  const reservations = await this.find({
    date:   { $gte: start, $lte: end },
    status: { $in: ['en-attente', 'confirmee'] },
  }).lean();

  return reservations;
};

/** Stats du mois */
reservationSchema.statics.getMonthlyStats = async function (year, month) {
  const start = new Date(year, month - 1, 1);
  const end   = new Date(year, month, 0, 23, 59, 59);

  return this.aggregate([
    { $match: { date: { $gte: start, $lte: end } } },
    { $group: {
      _id:       '$status',
      count:     { $sum: 1 },
      totalGuests:{ $sum: '$guests' },
    }},
  ]);
};

module.exports = mongoose.model('Reservation', reservationSchema);
