/**
 * src/models/MenuItem.js
 * Produits du menu Kooqiz — avec catégories, variantes, disponibilité
 */

const mongoose = require('mongoose');
const slugify  = require('slugify');

/* ---- Schéma des variantes (ex: taille S/M/L bubble tea) ---- */
const variantSchema = new mongoose.Schema({
  label: { type: String, required: true },   // ex: "Grand (500ml)"
  price: { type: Number, required: true, min: 0 },
  stock: { type: Number, default: -1 },      // -1 = illimité
}, { _id: false });

/* ---- Schéma des images ---- */
const imageSchema = new mongoose.Schema({
  url:      { type: String, required: true },
  publicId: { type: String, default: null },    // Cloudinary public_id
  alt:      { type: String, default: '' },
  isPrimary:{ type: Boolean, default: false },
}, { _id: false });

const menuItemSchema = new mongoose.Schema({

  name: {
    type:     String,
    required: [true, 'Le nom du produit est obligatoire'],
    trim:     true,
    maxlength:[120, 'Le nom ne peut pas dépasser 120 caractères'],
  },

  slug: {
    type:   String,
    unique: true,
    index:  true,
  },

  description: {
    type:     String,
    required: [true, 'La description est obligatoire'],
    maxlength:[1000, 'Description trop longue (max 1000 caractères)'],
  },

  category: {
    type:     String,
    required: [true, 'La catégorie est obligatoire'],
    enum: [
      'petit-dejeuner',
      'sandwichs',
      'crepes',
      'dejeuner',
      'pizzas',
      'patisseries',
      'bubble-tea',
      'boissons',
      'glaces',
    ],
    index: true,
  },

  subCategory: {
    type: String,
    trim: true,
  },

  price: {
    type:     Number,
    required: [true, 'Le prix est obligatoire'],
    min:      [0,    'Le prix ne peut pas être négatif'],
  },

  /* Prix réduit (promotion) */
  discountPrice: {
    type: Number,
    min:  0,
    validate: {
      validator: function (v) {
        return !v || v < this.price;
      },
      message: 'Le prix réduit doit être inférieur au prix normal',
    },
  },

  discountEndsAt: Date,

  /* Variantes (ex: tailles bubble tea) */
  variants: [variantSchema],

  /* Images */
  images: [imageSchema],

  /* Emoji pour affichage rapide (héritage du frontend) */
  emoji: {
    type:    String,
    default: '🍽️',
  },

  /* Badge affiché sur la carte */
  badge: {
    type: String,
    enum: ['Nouveau', 'Populaire', 'Best-seller', 'Signature', 'Incontournable', 'N°1', 'Piquant', 'Sur cmd', null],
    default: null,
  },

  /* Allergènes */
  allergens: [{
    type: String,
    enum: ['gluten','lactose','œufs','arachides','fruits-a-coque','poisson','soja','céleri','moutarde'],
  }],

  /* Tags pour la recherche */
  tags: [{ type: String, lowercase: true, trim: true }],

  /* Nutrition (optionnel) */
  nutrition: {
    calories:  Number,
    proteins:  Number,
    carbs:     Number,
    fats:      Number,
  },

  /* Disponibilité */
  isAvailable: {
    type:    Boolean,
    default: true,
    index:   true,
  },

  /* Mise en avant sur la page d'accueil */
  isFeatured: {
    type:    Boolean,
    default: false,
    index:   true,
  },

  /* Ordre d'affichage dans la catégorie */
  sortOrder: {
    type:    Number,
    default: 0,
  },

  /* Statistiques */
  stats: {
    totalOrders: { type: Number, default: 0 },
    totalRevenue:{ type: Number, default: 0 },
    avgRating:   { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0 },
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },

}, {
  timestamps: true,
  toJSON:  { virtuals: true },
  toObject:{ virtuals: true },
});

/* ============================================================
   INDEXES
   ============================================================ */
menuItemSchema.index({ name: 'text', description: 'text', tags: 'text' });
menuItemSchema.index({ category: 1, isAvailable: 1, sortOrder: 1 });
menuItemSchema.index({ isFeatured: 1, isAvailable: 1 });

/* ============================================================
   VIRTUALS
   ============================================================ */
menuItemSchema.virtual('effectivePrice').get(function () {
  if (this.discountPrice && (!this.discountEndsAt || this.discountEndsAt > new Date())) {
    return this.discountPrice;
  }
  return this.price;
});

menuItemSchema.virtual('primaryImage').get(function () {
  if (!this.images?.length) return null;
  return this.images.find(i => i.isPrimary) || this.images[0];
});

menuItemSchema.virtual('isOnSale').get(function () {
  return !!(this.discountPrice && (!this.discountEndsAt || this.discountEndsAt > new Date()));
});

/* ============================================================
   PRE-SAVE : génération du slug
   ============================================================ */
menuItemSchema.pre('save', function (next) {
  if (this.isModified('name') || this.isNew) {
    this.slug = slugify(`${this.name}-${Date.now()}`, {
      lower:  true,
      strict: true,
      locale: 'fr',
    });
  }
  next();
});

/* ============================================================
   MÉTHODES STATIQUES
   ============================================================ */
menuItemSchema.statics.getByCategory = function (category, options = {}) {
  const query = { category, isAvailable: true };
  return this.find(query)
    .sort({ sortOrder: 1, createdAt: -1 })
    .select(options.select || '-__v')
    .lean();
};

menuItemSchema.statics.getTopSellers = function (limit = 10) {
  return this.find({ isAvailable: true })
    .sort({ 'stats.totalOrders': -1 })
    .limit(limit)
    .lean();
};

module.exports = mongoose.model('MenuItem', menuItemSchema);
