/**
 * src/middlewares/validate.js
 * Validation des requêtes avec Joi — middleware générique + schémas
 */

const Joi = require('joi');
const { sendError } = require('../utils/apiResponse');

/* ============================================================
   MIDDLEWARE GÉNÉRIQUE
   ============================================================ */

/**
 * validate(schema, target?)
 * @param {Object} schema  - Schéma Joi
 * @param {string} target  - 'body' | 'query' | 'params' (défaut: 'body')
 */
const validate = (schema, target = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[target], {
      abortEarly:  false,    // collecter toutes les erreurs
      stripUnknown: true,    // supprimer les champs inconnus
      convert:     true,
    });

    if (error) {
      const errors = error.details.map(d => ({
        field:   d.path.join('.'),
        message: d.message.replace(/['"]/g, ''),
      }));
      return sendError(res, 422, 'Données invalides', errors);
    }

    req[target] = value; // remplacer par les données nettoyées
    next();
  };
};

/* ============================================================
   SCHÉMAS DE VALIDATION
   ============================================================ */

/* ---- Auth ---- */
const schemas = {

  register: Joi.object({
    name:     Joi.string().trim().min(2).max(60).required().messages({
                'string.min': 'Le nom doit contenir au moins 2 caractères',
                'any.required':'Le nom est obligatoire',
              }),
    email:    Joi.string().email().lowercase().required().messages({
                'string.email': 'Format d\'email invalide',
                'any.required': 'L\'email est obligatoire',
              }),
    phone:    Joi.string().pattern(/^[+]?[\d\s\-()]{8,20}$/).optional().messages({
                'string.pattern.base': 'Numéro de téléphone invalide',
              }),
    password: Joi.string().min(8).max(72)
                .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
                .required().messages({
                  'string.min': 'Le mot de passe doit contenir au moins 8 caractères',
                  'string.pattern.base': 'Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre',
                  'any.required': 'Le mot de passe est obligatoire',
                }),
  }),

  login: Joi.object({
    email:    Joi.string().email().lowercase().required(),
    password: Joi.string().required(),
  }),

  /* ---- Menu ---- */
  createMenuItem: Joi.object({
    name:         Joi.string().trim().min(2).max(120).required(),
    description:  Joi.string().trim().max(1000).required(),
    category:     Joi.string().valid(
                    'petit-dejeuner','sandwichs','crepes','dejeuner',
                    'pizzas','patisseries','bubble-tea','boissons','glaces'
                  ).required(),
    subCategory:  Joi.string().trim().max(60).optional(),
    price:        Joi.number().positive().required(),
    discountPrice:Joi.number().positive().less(Joi.ref('price')).optional(),
    discountEndsAt:Joi.date().greater('now').optional(),
    emoji:        Joi.string().max(10).optional(),
    badge:        Joi.string().valid(
                    'Nouveau','Populaire','Best-seller','Signature',
                    'Incontournable','N°1','Piquant','Sur cmd'
                  ).optional().allow(null),
    allergens:    Joi.array().items(Joi.string()).optional(),
    tags:         Joi.array().items(Joi.string().lowercase()).optional(),
    isAvailable:  Joi.boolean().optional(),
    isFeatured:   Joi.boolean().optional(),
    sortOrder:    Joi.number().integer().min(0).optional(),
    nutrition:    Joi.object({
                    calories: Joi.number().optional(),
                    proteins: Joi.number().optional(),
                    carbs:    Joi.number().optional(),
                    fats:     Joi.number().optional(),
                  }).optional(),
  }),

  updateMenuItem: Joi.object({
    name:         Joi.string().trim().min(2).max(120).optional(),
    description:  Joi.string().trim().max(1000).optional(),
    category:     Joi.string().valid(
                    'petit-dejeuner','sandwichs','crepes','dejeuner',
                    'pizzas','patisseries','bubble-tea','boissons','glaces'
                  ).optional(),
    subCategory:  Joi.string().trim().max(60).optional().allow(''),
    price:        Joi.number().positive().optional(),
    discountPrice:Joi.number().positive().optional().allow(null),
    discountEndsAt:Joi.date().optional().allow(null),
    emoji:        Joi.string().max(10).optional(),
    badge:        Joi.string().valid(
                    'Nouveau','Populaire','Best-seller','Signature',
                    'Incontournable','N°1','Piquant','Sur cmd'
                  ).optional().allow(null, ''),
    allergens:    Joi.array().items(Joi.string()).optional(),
    tags:         Joi.array().items(Joi.string().lowercase()).optional(),
    isAvailable:  Joi.boolean().optional(),
    isFeatured:   Joi.boolean().optional(),
    sortOrder:    Joi.number().integer().min(0).optional(),
  }),

  /* ---- Commande ---- */
  createOrder: Joi.object({
    customer: Joi.object({
      name:  Joi.string().trim().min(2).max(60).required(),
      phone: Joi.string().pattern(/^[+]?[\d\s\-()]{8,20}$/).required(),
      email: Joi.string().email().optional().allow(''),
    }).required(),

    items: Joi.array().items(Joi.object({
      menuItemId: Joi.string().hex().length(24).required(),
      quantity:   Joi.number().integer().min(1).max(50).required(),
      variantId:  Joi.string().optional(),
      note:       Joi.string().max(200).optional().allow(''),
    })).min(1).required(),

    delivery: Joi.object({
      type:     Joi.string().valid('livraison','emporter','sur-place').required(),
      address:  Joi.when('type', {
                  is: 'livraison',
                  then: Joi.string().required(),
                  otherwise: Joi.string().optional().allow(''),
                }),
      quarter:  Joi.string().optional().allow(''),
      landmark: Joi.string().optional().allow(''),
    }).required(),

    payment: Joi.object({
      method: Joi.string().valid('especes','mobile-money','carte','en-ligne').required(),
    }).required(),

    customerNote: Joi.string().max(500).optional().allow(''),
    source:       Joi.string().valid('web','whatsapp','telephone','sur-place').optional(),
  }),

  /* ---- Réservation ---- */
  createReservation: Joi.object({
    customer: Joi.object({
      name:  Joi.string().trim().min(2).max(60).required(),
      phone: Joi.string().pattern(/^[+]?[\d\s\-()]{8,20}$/).required(),
      email: Joi.string().email().optional().allow(''),
    }).required(),

    date:   Joi.date().greater('now').required().messages({
              'date.greater': 'La date doit être dans le futur',
              'any.required': 'La date est obligatoire',
            }),
    time:   Joi.string().pattern(/^\d{2}:\d{2}$/).required(),
    guests: Joi.number().integer().min(1).max(50).required(),

    occasion:       Joi.string().valid('aucune','anniversaire','saint-valentin','affaires','amis','famille','autre').optional(),
    tablePreference:Joi.string().valid('interieur','terrasse','vip','aucune').optional(),
    specialRequests:Joi.string().max(500).optional().allow(''),
    duration:       Joi.number().integer().min(30).max(360).optional(),
    isPrivateEvent: Joi.boolean().optional(),
    source:         Joi.string().valid('web','telephone','whatsapp','sur-place').optional(),
  }),

  /* ---- Mise à jour statut commande ---- */
  updateOrderStatus: Joi.object({
    status:     Joi.string().valid(
                  'en-attente','confirmee','en-preparation','prete',
                  'en-livraison','livree','annulee'
                ).required(),
    kitchenNote:Joi.string().max(500).optional().allow(''),
    adminNote:  Joi.string().max(500).optional().allow(''),
    cancelReason:Joi.string().max(300).when('status', {
                  is: 'annulee',
                  then: Joi.optional(),
                }),
  }),

  /* ---- Mise à jour statut réservation ---- */
  updateReservationStatus: Joi.object({
    status:      Joi.string().valid('en-attente','confirmee','annulee','no-show','terminee').required(),
    adminNote:   Joi.string().max(500).optional().allow(''),
    cancelReason:Joi.string().max(300).optional().allow(''),
    assignedTable: Joi.object({
      number: Joi.number().integer().positive().optional(),
      zone:   Joi.string().optional(),
    }).optional(),
  }),

  /* ---- Pagination/filtres ---- */
  menuQuery: Joi.object({
    category:    Joi.string().valid(
                   'petit-dejeuner','sandwichs','crepes','dejeuner',
                   'pizzas','patisseries','bubble-tea','boissons','glaces'
                 ).optional(),
    search:      Joi.string().trim().max(100).optional(),
    minPrice:    Joi.number().min(0).optional(),
    maxPrice:    Joi.number().positive().optional(),
    isAvailable: Joi.boolean().optional(),
    isFeatured:  Joi.boolean().optional(),
    badge:       Joi.string().optional(),
    page:        Joi.number().integer().min(1).default(1),
    limit:       Joi.number().integer().min(1).max(100).default(20),
    sort:        Joi.string().valid('price','name','createdAt','stats.totalOrders','-price','-name','-createdAt','-stats.totalOrders').default('-createdAt'),
  }),
};

module.exports = { validate, schemas };
