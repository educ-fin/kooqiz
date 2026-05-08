/**
 * src/socket/socketHandler.js
 * Gestion complète Socket.io — temps réel pour commandes et réservations
 */

const jwt    = require('jsonwebtoken');
const User   = require('../models/User');
const Order  = require('../models/Order');
const logger = require('../utils/logger');

/**
 * Authentification Socket depuis le token JWT (handshake)
 */
async function authenticateSocket(socket, next) {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace('Bearer ', '');

    if (!token) {
      /* Client non authentifié → room publique uniquement */
      socket.data.user = null;
      socket.data.role = 'guest';
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await User.findById(decoded.id).select('name email role isActive');

    if (!user || !user.isActive) {
      socket.data.user = null;
      socket.data.role = 'guest';
      return next();
    }

    socket.data.user = user;
    socket.data.role = user.role;
    next();
  } catch (err) {
    /* Token invalide → guest */
    socket.data.user = null;
    socket.data.role = 'guest';
    next();
  }
}

/**
 * Initialise tous les handlers Socket.io
 * @param {import('socket.io').Server} io
 */
function initSocket(io) {

  /* ---- Middleware d'authentification ---- */
  io.use(authenticateSocket);

  /* ---- Stats de connexion ---- */
  let connectedAdmins  = 0;
  let connectedClients = 0;

  io.on('connection', async (socket) => {
    const { user, role } = socket.data;
    const isAdmin = ['admin', 'staff'].includes(role);

    /* ---- Rejoindre les rooms appropriées ---- */
    if (isAdmin) {
      socket.join('admins');
      connectedAdmins++;
      logger.info(`Admin connecté : ${user.email} (socket: ${socket.id}) — ${connectedAdmins} admins en ligne`);

      /* Informer les autres admins */
      socket.to('admins').emit('admin:connected', {
        name:      user.name,
        connectedAdmins,
      });

      /* Envoyer les commandes en attente au nouvel admin */
      try {
        const pending = await Order.find({
          status: { $in: ['en-attente', 'confirmee', 'en-preparation'] },
        })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean({ virtuals: true });

        socket.emit('orders:pending', pending);
      } catch (err) {
        logger.error('Erreur chargement commandes en attente:', err);
      }

    } else {
      connectedClients++;
      socket.join('clients');
    }

    /* ============================================================
       EVENTS CLIENTS
       ============================================================ */

    /* Client suit une commande spécifique */
    socket.on('order:subscribe', ({ orderId }) => {
      if (!orderId) return;
      socket.join(`order:${orderId}`);
      socket.emit('order:subscribed', { orderId });
      logger.debug(`Socket ${socket.id} suit la commande ${orderId}`);
    });

    socket.on('order:unsubscribe', ({ orderId }) => {
      socket.leave(`order:${orderId}`);
    });

    /* Client suit une réservation */
    socket.on('reservation:subscribe', ({ reservationId }) => {
      if (!reservationId) return;
      socket.join(`reservation:${reservationId}`);
      socket.emit('reservation:subscribed', { reservationId });
    });

    /* ============================================================
       EVENTS ADMIN
       ============================================================ */

    /* Admin change le statut d'une commande depuis le dashboard */
    socket.on('admin:order:updateStatus', async ({ orderId, status, note }) => {
      if (!isAdmin) return socket.emit('error', { message: 'Non autorisé' });

      try {
        const order = await Order.findById(orderId);
        if (!order) return socket.emit('error', { message: 'Commande introuvable' });

        order.status = status;
        if (note) order.kitchenNote = note;
        await order.save();

        /* Notifier tous les admins */
        io.to('admins').emit('order:updated', {
          orderId:     order._id,
          orderNumber: order.orderNumber,
          status:      order.status,
          updatedBy:   user.name,
          updatedAt:   new Date(),
        });

        /* Notifier le client qui suit cette commande */
        io.to(`order:${orderId}`).emit('order:status', {
          status,
          message:   getStatusMessage(status),
          updatedAt: new Date(),
        });

        logger.info(`[Socket] Commande ${order.orderNumber} → ${status} par ${user.email}`);
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    /* Admin envoie une notification à tous les clients */
    socket.on('admin:broadcast', ({ message, type = 'info' }) => {
      if (!isAdmin) return;
      io.to('clients').emit('notification', { message, type, from: 'Kooqiz', sentAt: new Date() });
      logger.info(`[Broadcast] ${user.name}: ${message}`);
    });

    /* Admin demande les stats en temps réel */
    socket.on('admin:stats:request', async () => {
      if (!isAdmin) return;
      try {
        const [pendingOrders, todayRevenue] = await Promise.all([
          Order.countDocuments({ status: { $in: ['en-attente', 'confirmee', 'en-preparation'] } }),
          Order.getDailyStats(),
        ]);
        socket.emit('admin:stats', { pendingOrders, todayRevenue });
      } catch (err) {
        logger.error('Erreur stats socket:', err);
      }
    });

    /* Ping / heartbeat */
    socket.on('ping', () => socket.emit('pong', { time: new Date() }));

    /* ============================================================
       DÉCONNEXION
       ============================================================ */
    socket.on('disconnect', (reason) => {
      if (isAdmin) {
        connectedAdmins = Math.max(0, connectedAdmins - 1);
        socket.to('admins').emit('admin:disconnected', {
          name: user?.name,
          connectedAdmins,
        });
        logger.info(`Admin déconnecté : ${user?.email} (raison: ${reason})`);
      } else {
        connectedClients = Math.max(0, connectedClients - 1);
      }
    });

    /* ---- Événement de bienvenue ---- */
    socket.emit('connected', {
      message:  `Bienvenue sur Kooqiz${user ? `, ${user.name}` : ''} !`,
      socketId: socket.id,
      role,
      time:     new Date(),
    });
  });

  /* ============================================================
     HELPERS
     ============================================================ */

  /**
   * Diffuser une mise à jour de commande depuis le HTTP controller
   * (appelé via io.to() directement dans les controllers)
   */
  io.emitOrderUpdate = (orderId, status, orderNumber) => {
    io.to(`order:${orderId}`).emit('order:status', {
      status,
      message:   getStatusMessage(status),
      updatedAt: new Date(),
    });
    io.to('admins').emit('order:updated', { orderId, orderNumber, status });
  };

  logger.info('✅ Socket.io initialisé');
  return io;
}

/* ---- Messages lisibles par statut ---- */
function getStatusMessage(status) {
  const messages = {
    'en-attente':    'Votre commande a été reçue et est en attente de confirmation.',
    'confirmee':     'Votre commande est confirmée ! Nous préparons votre commande.',
    'en-preparation':'Votre commande est en cours de préparation en cuisine.',
    'prete':         'Votre commande est prête !',
    'en-livraison':  'Votre commande est en route vers vous.',
    'livree':        'Commande livrée. Bon appétit ! Merci de votre confiance.',
    'annulee':       'Votre commande a été annulée. Contactez-nous pour plus d\'info.',
  };
  return messages[status] || 'Statut mis à jour.';
}

module.exports = { initSocket };
