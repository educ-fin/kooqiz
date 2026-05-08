/**
 * src/controllers/orderController.js
 * Création et gestion des commandes — public + admin
 */

const Order    = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const { sendSuccess, sendError, paginationMeta } = require('../utils/apiResponse');
const logger   = require('../utils/logger');

/* ============================================================
   POST /orders  — Créer une commande (public)
   ============================================================ */
exports.createOrder = async (req, res, next) => {
  try {
    const { customer, items: rawItems, delivery, payment, customerNote, source } = req.body;

    /* 1. Résoudre chaque article + calculer les prix depuis la DB */
    const resolvedItems = [];
    let subtotal = 0;

    for (const raw of rawItems) {
      const menuItem = await MenuItem.findById(raw.menuItemId);
      if (!menuItem) {
        return sendError(res, 404, `Produit introuvable : ${raw.menuItemId}`);
      }
      if (!menuItem.isAvailable) {
        return sendError(res, 400, `"${menuItem.name}" n'est plus disponible.`);
      }

      /* Prix effectif (avec promo si active) */
      const unitPrice = menuItem.effectivePrice;
      const lineTotal = unitPrice * raw.quantity;
      subtotal += lineTotal;

      resolvedItems.push({
        menuItem: menuItem._id,
        name:     menuItem.name,
        emoji:    menuItem.emoji,
        price:    unitPrice,
        quantity: raw.quantity,
        note:     raw.note || '',
      });
    }

    /* 2. Frais de livraison */
    const deliveryFee = delivery.type === 'livraison' ? 500 : 0; // 500 FCFA
    const total       = subtotal + deliveryFee;

    /* 3. Créer la commande */
    const order = await Order.create({
      customer: {
        ...customer,
        userId: req.user?._id || null,
      },
      items:      resolvedItems,
      delivery,
      payment:    { ...payment, amount: total },
      subtotal,
      deliveryFee,
      total,
      customerNote,
      source:     source || 'web',
    });

    /* 4. Mettre à jour les stats des produits */
    for (const item of resolvedItems) {
      await MenuItem.findByIdAndUpdate(item.menuItem, {
        $inc: {
          'stats.totalOrders': item.quantity,
          'stats.totalRevenue': item.price * item.quantity,
        },
      });
    }

    /* 5. Émettre via Socket.io (nouveau: toute l'équipe admin est notifiée) */
    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('order:new', {
        orderId:     order._id,
        orderNumber: order.orderNumber,
        customer:    order.customer.name,
        total:       order.total,
        items:       order.items.length,
        createdAt:   order.createdAt,
      });
    }

    logger.info(`Nouvelle commande : ${order.orderNumber} — ${customer.name} — ${total} FCFA`);
    sendSuccess(res, 201, 'Commande créée avec succès', {
      orderNumber: order.orderNumber,
      total:       order.total,
      status:      order.status,
      _id:         order._id,
    });
  } catch (err) { next(err); }
};

/* ============================================================
   GET /orders/:id  — Détail commande (client ou admin)
   ============================================================ */
exports.getOrder = async (req, res, next) => {
  try {
    const query = { _id: req.params.id };
    /* Un client ne peut voir que ses propres commandes */
    if (req.user?.role === 'client') {
      query['customer.userId'] = req.user._id;
    }

    const order = await Order.findOne(query)
      .populate('items.menuItem', 'name emoji category')
      .populate('assignedTo', 'name phone')
      .lean({ virtuals: true });

    if (!order) return sendError(res, 404, 'Commande introuvable');
    sendSuccess(res, 200, 'Commande récupérée', order);
  } catch (err) { next(err); }
};

/* ============================================================
   GET /orders/track/:orderNumber  — Suivi public par numéro
   ============================================================ */
exports.trackOrder = async (req, res, next) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber })
      .select('orderNumber status statusHistory customer.name total delivery createdAt confirmedAt preparedAt deliveredAt')
      .lean();

    if (!order) return sendError(res, 404, 'Numéro de commande introuvable');
    sendSuccess(res, 200, 'Suivi récupéré', order);
  } catch (err) { next(err); }
};

/* ============================================================
   GET /admin/orders  — Liste admin avec filtres
   ============================================================ */
exports.getOrders = async (req, res, next) => {
  try {
    const {
      status, source, page = 1, limit = 20,
      dateFrom, dateTo, search,
    } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (source) filter.source = source;

    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo)   filter.createdAt.$lte = new Date(new Date(dateTo).setHours(23,59,59));
    }

    if (search) {
      filter.$or = [
        { orderNumber:       { $regex: search, $options: 'i' } },
        { 'customer.name':   { $regex: search, $options: 'i' } },
        { 'customer.phone':  { $regex: search, $options: 'i' } },
      ];
    }

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await Order.countDocuments(filter);

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate('assignedTo', 'name')
      .lean({ virtuals: true });

    sendSuccess(res, 200, 'Commandes récupérées', orders, paginationMeta(total, page, limit));
  } catch (err) { next(err); }
};

/* ============================================================
   PATCH /admin/orders/:id/status  — Changer le statut
   ============================================================ */
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status, kitchenNote, adminNote, cancelReason } = req.body;

    const order = await Order.findById(req.params.id);
    if (!order) return sendError(res, 404, 'Commande introuvable');

    /* Transitions de statut autorisées */
    const TRANSITIONS = {
      'en-attente':    ['confirmee', 'annulee'],
      'confirmee':     ['en-preparation', 'annulee'],
      'en-preparation':['prete'],
      'prete':         ['en-livraison', 'livree'],
      'en-livraison':  ['livree'],
      'livree':        [],
      'annulee':       [],
    };

    if (!TRANSITIONS[order.status]?.includes(status)) {
      return sendError(res, 400,
        `Transition impossible : "${order.status}" → "${status}". ` +
        `Transitions autorisées : ${TRANSITIONS[order.status]?.join(', ') || 'aucune'}`
      );
    }

    order.status = status;
    if (kitchenNote) order.kitchenNote = kitchenNote;
    if (adminNote)   order.adminNote   = adminNote;
    if (cancelReason && status === 'annulee') order.cancelReason = cancelReason;

    /* Paiement marqué à la livraison si espèces */
    if (status === 'livree' && order.payment.method === 'especes') {
      order.payment.status = 'paid';
      order.payment.paidAt = new Date();
      order.isPaid         = true;
    }

    await order.save();

    /* Notification Socket.io en temps réel */
    const io = req.app.get('io');
    if (io) {
      /* Notifier l'admin (dashboard) */
      io.to('admins').emit('order:updated', {
        orderId:     order._id,
        orderNumber: order.orderNumber,
        status:      order.status,
        updatedBy:   req.user.name,
      });

      /* Notifier la room du client si connecté */
      io.to(`order:${order._id}`).emit('order:status', {
        status:    order.status,
        updatedAt: new Date(),
      });
    }

    logger.info(`Commande ${order.orderNumber} → ${status} (par ${req.user.email})`);
    sendSuccess(res, 200, `Statut mis à jour : ${status}`, order);
  } catch (err) { next(err); }
};

/* ============================================================
   DELETE /admin/orders/:id  — Supprimer une commande
   ============================================================ */
exports.deleteOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return sendError(res, 404, 'Commande introuvable');

    if (!['annulee', 'livree'].includes(order.status)) {
      return sendError(res, 400, 'Seules les commandes annulées ou livrées peuvent être supprimées.');
    }

    await order.deleteOne();
    logger.info(`Commande supprimée : ${order.orderNumber} (par ${req.user.email})`);
    sendSuccess(res, 200, 'Commande supprimée');
  } catch (err) { next(err); }
};
