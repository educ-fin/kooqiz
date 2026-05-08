/**
 * src/controllers/menuController.js
 * CRUD complet pour les produits du menu + filtres avancés
 */

const MenuItem = require('../models/MenuItem');
const Order    = require('../models/Order');
const { deleteCloudinaryImage } = require('../config/cloudinary');
const { sendSuccess, sendError, paginationMeta } = require('../utils/apiResponse');
const logger   = require('../utils/logger');

/* ============================================================
   GET /menu  — Liste publique avec filtres
   ============================================================ */
exports.getMenu = async (req, res, next) => {
  try {
    const {
      category, search, minPrice, maxPrice,
      isAvailable, isFeatured, badge,
      page = 1, limit = 20, sort = '-createdAt',
    } = req.query;

    const filter = {};

    if (category)              filter.category    = category;
    if (badge)                 filter.badge       = badge;
    if (isAvailable !== undefined) filter.isAvailable = isAvailable === 'true';
    if (isFeatured  !== undefined) filter.isFeatured  = isFeatured === 'true';

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    /* Recherche full-text */
    if (search) {
      filter.$text = { $search: search };
    }

    /* Par défaut : uniquement les produits disponibles pour le public */
    if (!req.user || req.user.role === 'client') {
      filter.isAvailable = true;
    }

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await MenuItem.countDocuments(filter);

    const items = await MenuItem.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(Number(limit))
      .select('-__v')
      .lean({ virtuals: true });

    /* Regrouper par catégorie si pas de filtre catégorie */
    let data = items;
    if (!category) {
      const grouped = {};
      items.forEach(item => {
        if (!grouped[item.category]) grouped[item.category] = [];
        grouped[item.category].push(item);
      });
      data = grouped;
    }

    sendSuccess(res, 200, 'Menu récupéré', data, paginationMeta(total, page, limit));
  } catch (err) { next(err); }
};

/* ============================================================
   GET /menu/categories  — Liste des catégories avec comptage
   ============================================================ */
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await MenuItem.aggregate([
      { $match: { isAvailable: true } },
      { $group: {
          _id:   '$category',
          count: { $sum: 1 },
          items: { $push: { name: '$name', price: '$price', emoji: '$emoji' } },
      }},
      { $sort: { _id: 1 } },
    ]);

    const LABELS = {
      'petit-dejeuner': { label: 'Petit Déjeuner', icon: '🌅' },
      'sandwichs':      { label: 'Sandwichs',      icon: '🥪' },
      'crepes':         { label: 'Crêpes & Gaufres',icon: '🥞' },
      'dejeuner':       { label: 'Déjeuner',        icon: '🍽️' },
      'pizzas':         { label: 'Pizzas',           icon: '🍕' },
      'patisseries':    { label: 'Pâtisseries',      icon: '🎂' },
      'bubble-tea':     { label: 'Bubble Tea',       icon: '🧋' },
      'boissons':       { label: 'Boissons',         icon: '🥤' },
      'glaces':         { label: 'Glaces & Sorbets', icon: '🍦' },
    };

    const result = categories.map(c => ({
      id:    c._id,
      ...LABELS[c._id],
      count: c.count,
    }));

    sendSuccess(res, 200, 'Catégories récupérées', result);
  } catch (err) { next(err); }
};

/* ============================================================
   GET /menu/featured  — Produits mis en avant
   ============================================================ */
exports.getFeatured = async (req, res, next) => {
  try {
    const items = await MenuItem.find({ isFeatured: true, isAvailable: true })
      .sort({ sortOrder: 1, 'stats.totalOrders': -1 })
      .limit(12)
      .lean({ virtuals: true });
    sendSuccess(res, 200, 'Produits mis en avant', items);
  } catch (err) { next(err); }
};

/* ============================================================
   GET /menu/:id  — Détail d'un produit
   ============================================================ */
exports.getMenuItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id)
      .populate('createdBy', 'name email')
      .lean({ virtuals: true });

    if (!item) return sendError(res, 404, 'Produit introuvable');
    sendSuccess(res, 200, 'Produit récupéré', item);
  } catch (err) { next(err); }
};

/* ============================================================
   POST /admin/menu  — Créer un produit
   ============================================================ */
exports.createMenuItem = async (req, res, next) => {
  try {
    const data = { ...req.body, createdBy: req.user._id };

    /* Traiter les images uploadées */
    if (req.files?.length) {
      data.images = req.files.map((f, i) => ({
        url:       f.path || f.secure_url,
        publicId:  f.filename || f.public_id || null,
        alt:       req.body.name,
        isPrimary: i === 0,
      }));
    } else if (req.file) {
      data.images = [{
        url:       req.file.path || req.file.secure_url,
        publicId:  req.file.filename || req.file.public_id || null,
        alt:       req.body.name,
        isPrimary: true,
      }];
    }

    const item = await MenuItem.create(data);
    logger.info(`Produit créé : ${item.name} (${item.category}) par ${req.user.email}`);
    sendSuccess(res, 201, 'Produit créé avec succès', item);
  } catch (err) { next(err); }
};

/* ============================================================
   PUT /admin/menu/:id  — Modifier un produit
   ============================================================ */
exports.updateMenuItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return sendError(res, 404, 'Produit introuvable');

    /* Nouvelles images uploadées */
    if (req.files?.length || req.file) {
      const files = req.files?.length ? req.files : [req.file];
      const newImages = files.map((f, i) => ({
        url:       f.path || f.secure_url,
        publicId:  f.filename || f.public_id || null,
        alt:       req.body.name || item.name,
        isPrimary: i === 0 && !item.images?.length,
      }));
      req.body.images = [...(item.images || []), ...newImages];
    }

    Object.assign(item, req.body);
    await item.save();
    logger.info(`Produit mis à jour : ${item.name} par ${req.user.email}`);
    sendSuccess(res, 200, 'Produit mis à jour', item);
  } catch (err) { next(err); }
};

/* ============================================================
   DELETE /admin/menu/:id  — Supprimer un produit
   ============================================================ */
exports.deleteMenuItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return sendError(res, 404, 'Produit introuvable');

    /* Supprimer images Cloudinary */
    for (const img of item.images || []) {
      if (img.publicId) await deleteCloudinaryImage(img.publicId);
    }

    await item.deleteOne();
    logger.info(`Produit supprimé : ${item.name} par ${req.user.email}`);
    sendSuccess(res, 200, 'Produit supprimé avec succès');
  } catch (err) { next(err); }
};

/* ============================================================
   DELETE /admin/menu/:id/images/:publicId  — Supprimer une image
   ============================================================ */
exports.deleteImage = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return sendError(res, 404, 'Produit introuvable');

    const { publicId } = req.params;
    await deleteCloudinaryImage(decodeURIComponent(publicId));
    item.images = item.images.filter(img => img.publicId !== decodeURIComponent(publicId));
    await item.save();

    sendSuccess(res, 200, 'Image supprimée', item.images);
  } catch (err) { next(err); }
};

/* ============================================================
   PATCH /admin/menu/:id/toggle  — Toggle disponibilité
   ============================================================ */
exports.toggleAvailability = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return sendError(res, 404, 'Produit introuvable');
    item.isAvailable = !item.isAvailable;
    await item.save();
    sendSuccess(res, 200, `Produit ${item.isAvailable ? 'activé' : 'désactivé'}`, { isAvailable: item.isAvailable });
  } catch (err) { next(err); }
};
