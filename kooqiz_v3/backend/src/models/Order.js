/**
 * src/models/Order.js
 * Commandes Kooqiz — livraison, emporter, sur place
 */

const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

/* ---- Sous-document : article commandé ---- */
const orderItemSchema = new mongoose.Schema({
  menuItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref:  'MenuItem',
    required: true,
  },
  name:     { type: String, required: true }, // snapshot au moment de la commande
  emoji:    { type: String, default: '🍽️' },
  price:    { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1, max: 50 },
  variant:  { label: String, price: Number },
  note:     { type: String, maxlength: 200 }, // note spéciale pour cet article
}, { _id: false });

/* ---- Sous-document : informations livraison ---- */
const deliveryInfoSchema = new mongoose.Schema({
  type:    { type: String, enum: ['livraison', 'emporter', 'sur-place'], required: true },
  address: { type: String },
  quarter: { type: String },
  city:    { type: String, default: 'Cotonou' },
  landmark:{ type: String }, // repère (ex: "à côté de la pharmacie")
  estimatedTime: { type: Number }, // minutes
}, { _id: false });

/* ---- Sous-document : paiement ---- */
const paymentSchema = new mongoose.Schema({
  method:    { type: String, enum: ['especes', 'mobile-money', 'carte', 'en-ligne'], default: 'especes' },
  status:    { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
  transactionId: String,
  paidAt:    Date,
  amount:    { type: Number, required: true },
}, { _id: false });

/* ---- Sous-document : historique des statuts ---- */
const statusHistorySchema = new mongoose.Schema({
  status:    { type: String, required: true },
  note:      String,
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedAt: { type: Date, default: Date.now },
}, { _id: false });

const orderSchema = new mongoose.Schema({

  orderNumber: {
    type:   String,
    unique: true,
    index:  true,
  },

  /* Client (peut être non enregistré) */
  customer: {
    userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    name:     { type: String, required: [true, 'Le nom du client est obligatoire'] },
    phone:    { type: String, required: [true, 'Le téléphone est obligatoire'] },
    email:    { type: String },
  },

  items: {
    type:     [orderItemSchema],
    validate: [arr => arr.length > 0, 'La commande doit contenir au moins un article'],
  },

  delivery: deliveryInfoSchema,
  payment:  paymentSchema,

  /* Statut principal */
  status: {
    type:    String,
    enum:    ['en-attente', 'confirmee', 'en-preparation', 'prete', 'en-livraison', 'livree', 'annulee'],
    default: 'en-attente',
    index:   true,
  },

  statusHistory: [statusHistorySchema],

  /* Totaux */
  subtotal:      { type: Number, required: true },
  deliveryFee:   { type: Number, default: 0 },
  discount:      { type: Number, default: 0 },
  total:         { type: Number, required: true },

  /* Notes */
  customerNote:  { type: String, maxlength: 500 },
  kitchenNote:   { type: String, maxlength: 500 }, // note interne cuisine
  adminNote:     { type: String, maxlength: 500 },

  /* Timestamps métier */
  confirmedAt:   Date,
  preparedAt:    Date,
  deliveredAt:   Date,
  cancelledAt:   Date,
  cancelReason:  String,

  /* Assignation (livreur, staff) */
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref:  'User',
    default: null,
  },

  /* Source de la commande */
  source: {
    type:    String,
    enum:    ['web', 'whatsapp', 'telephone', 'sur-place'],
    default: 'web',
  },

  isUrgent: { type: Boolean, default: false },
  isPaid:   { type: Boolean, default: false },

}, {
  timestamps: true,
  toJSON:  { virtuals: true },
  toObject:{ virtuals: true },
});

/* ============================================================
   INDEXES
   ============================================================ */
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ 'customer.phone': 1 });
orderSchema.index({ createdAt: -1 });

/* ============================================================
   VIRTUAL
   ============================================================ */
orderSchema.virtual('itemCount').get(function () {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
});

orderSchema.virtual('isActive').get(function () {
  return !['livree', 'annulee'].includes(this.status);
});

/* ============================================================
   PRE-SAVE : génération du numéro de commande
   ============================================================ */
orderSchema.pre('save', async function (next) {
  if (this.isNew) {
    const prefix = 'KQZ';
    const date   = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    this.orderNumber = `${prefix}-${date}-${suffix}`;
  }

  /* Ajouter à l'historique si le statut change */
  if (this.isModified('status')) {
    this.statusHistory.push({ status: this.status });

    const now = new Date();
    if (this.status === 'confirmee')    this.confirmedAt  = now;
    if (this.status === 'prete')        this.preparedAt   = now;
    if (this.status === 'livree')       this.deliveredAt  = now;
    if (this.status === 'annulee')      this.cancelledAt  = now;
  }

  next();
});

/* ============================================================
   MÉTHODES STATIQUES
   ============================================================ */
orderSchema.statics.getDailyStats = async function (date = new Date()) {
  const start = new Date(date.setHours(0,  0,  0, 0));
  const end   = new Date(date.setHours(23, 59, 59, 999));

  const [result] = await this.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end }, status: { $ne: 'annulee' } } },
    { $group: {
      _id:      null,
      revenue:  { $sum: '$total' },
      count:    { $sum: 1 },
      avgOrder: { $avg: '$total' },
    }},
  ]);
  return result || { revenue: 0, count: 0, avgOrder: 0 };
};

orderSchema.statics.getTopProducts = async function (limit = 10, days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return this.aggregate([
    { $match: { createdAt: { $gte: since }, status: { $ne: 'annulee' } } },
    { $unwind: '$items' },
    { $group: {
      _id:      '$items.menuItem',
      name:     { $first: '$items.name' },
      emoji:    { $first: '$items.emoji' },
      quantity: { $sum: '$items.quantity' },
      revenue:  { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
    }},
    { $sort: { quantity: -1 } },
    { $limit: limit },
  ]);
};

module.exports = mongoose.model('Order', orderSchema);
