/**
 * src/routes/adminRoutes.js
 * Toutes les routes du dashboard admin — protégées JWT + rôle admin/staff
 */

const express  = require('express');
const router   = express.Router();

const menuCtrl  = require('../controllers/menuController');
const orderCtrl = require('../controllers/orderController');
const resCtrl   = require('../controllers/reservationController');
const statsCtrl = require('../controllers/statsController');

const { protect, authorize }    = require('../middlewares/auth');
const { validate, schemas }     = require('../middlewares/validate');
const { uploadProduct }         = require('../config/cloudinary');

router.use(protect);
router.use(authorize('admin', 'staff'));

const adminOnly = authorize('admin');

/* ============================================================
   STATISTIQUES — uniquement admin
   ============================================================ */
router.get('/stats/dashboard',     adminOnly, statsCtrl.getDashboard);
router.get('/stats/revenue',       adminOnly, statsCtrl.getRevenue);
router.get('/stats/products',      adminOnly, statsCtrl.getProductStats);
router.get('/stats/reservations',  adminOnly, statsCtrl.getReservationStats);
router.get('/stats/clients',       adminOnly, statsCtrl.getClientStats);

/* ============================================================
   MENU — CRUD complet
   ============================================================ */
router.get(   '/menu',                        menuCtrl.getMenu);
router.post(  '/menu',
              uploadProduct.array('images', 5),
              validate(schemas.createMenuItem),
              menuCtrl.createMenuItem);

router.put(   '/menu/:id',
              uploadProduct.array('images', 5),
              validate(schemas.updateMenuItem),
              menuCtrl.updateMenuItem);

router.delete('/menu/:id',                    menuCtrl.deleteMenuItem);
router.patch( '/menu/:id/toggle',             menuCtrl.toggleAvailability);
router.delete('/menu/:id/images/:publicId',   menuCtrl.deleteImage);

/* ============================================================
   COMMANDES
   ============================================================ */
router.get(   '/orders',     orderCtrl.getOrders);
router.get(   '/orders/:id', orderCtrl.getOrder);
router.patch( '/orders/:id/status',
              validate(schemas.updateOrderStatus),
              orderCtrl.updateOrderStatus);
router.delete('/orders/:id', adminOnly, orderCtrl.deleteOrder);

/* ============================================================
   RÉSERVATIONS
   ============================================================ */
router.get(   '/reservations',           resCtrl.getReservations);
router.get(   '/reservations/calendar',  resCtrl.getCalendar);
router.get(   '/reservations/:id',       resCtrl.getReservation);
router.patch( '/reservations/:id/status',
              validate(schemas.updateReservationStatus),
              resCtrl.updateReservationStatus);
router.delete('/reservations/:id', adminOnly, resCtrl.deleteReservation);

/* ============================================================
   GESTION UTILISATEURS — admin uniquement
   ============================================================ */
const User = require('../models/User');
const { sendSuccess, sendError, paginationMeta } = require('../utils/apiResponse');

router.get('/users', adminOnly, async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role, search } = req.query;
    const filter = {};
    if (role)   filter.role = role;
    if (search) filter.$or  = [
      { name:  { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .sort({ createdAt: -1 }).skip(skip).limit(Number(limit))
      .select('-password -refreshToken -__v');

    sendSuccess(res, 200, 'Utilisateurs récupérés', users, paginationMeta(total, page, limit));
  } catch (err) { next(err); }
});

router.patch('/users/:id/toggle', adminOnly, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, 404, 'Utilisateur introuvable');
    if (user._id.toString() === req.user._id.toString()) {
      return sendError(res, 400, 'Vous ne pouvez pas désactiver votre propre compte.');
    }
    user.isActive = !user.isActive;
    await user.save();
    sendSuccess(res, 200, `Compte ${user.isActive ? 'activé' : 'désactivé'}`, { isActive: user.isActive });
  } catch (err) { next(err); }
});

module.exports = router;
