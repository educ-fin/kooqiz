/**
 * src/controllers/statsController.js
 * Statistiques et tableau de bord admin
 */

const Order       = require('../models/Order');
const Reservation = require('../models/Reservation');
const MenuItem    = require('../models/MenuItem');
const User        = require('../models/User');
const { sendSuccess, sendError } = require('../utils/apiResponse');

/* ============================================================
   GET /admin/stats/dashboard  — KPIs principaux
   ============================================================ */
exports.getDashboard = async (req, res, next) => {
  try {
    const now   = new Date();
    const today = new Date(now); today.setHours(0,  0,  0,   0);
    const todayEnd = new Date(now); todayEnd.setHours(23, 59, 59, 999);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthEnd   = new Date(now.getFullYear(), now.getMonth(),     0, 23, 59, 59);

    const [todayStats] = await Order.aggregate([
      { $match: { createdAt: { $gte: today, $lte: todayEnd }, status: { $ne: 'annulee' } } },
      { $group: { _id: null, revenue: { $sum: '$total' }, count: { $sum: 1 }, avgOrder: { $avg: '$total' } } },
    ]);

    const [monthStats] = await Order.aggregate([
      { $match: { createdAt: { $gte: monthStart }, status: { $ne: 'annulee' } } },
      { $group: { _id: null, revenue: { $sum: '$total' }, count: { $sum: 1 } } },
    ]);

    const [prevMonthStats] = await Order.aggregate([
      { $match: { createdAt: { $gte: prevMonthStart, $lte: prevMonthEnd }, status: { $ne: 'annulee' } } },
      { $group: { _id: null, revenue: { $sum: '$total' }, count: { $sum: 1 } } },
    ]);

    const activeOrders = await Order.countDocuments({
      status: { $in: ['en-attente', 'confirmee', 'en-preparation', 'prete', 'en-livraison'] },
    });

    const todayReservations = await Reservation.countDocuments({
      date:   { $gte: today, $lte: todayEnd },
      status: { $in: ['en-attente', 'confirmee'] },
    });

    const pendingReservations = await Reservation.countDocuments({ status: 'en-attente' });
    const topProducts = await Order.getTopProducts(5, 30);

    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d     = new Date(now);
      d.setDate(d.getDate() - i);
      const start = new Date(d); start.setHours(0,  0,  0,   0);
      const end   = new Date(d); end.setHours(23, 59, 59, 999);

      const [day] = await Order.aggregate([
        { $match: { createdAt: { $gte: start, $lte: end }, status: { $ne: 'annulee' } } },
        { $group: { _id: null, revenue: { $sum: '$total' }, count: { $sum: 1 } } },
      ]);

      last7Days.push({
        date:    start.toISOString().slice(0, 10),
        label:   start.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }),
        revenue: day?.revenue || 0,
        orders:  day?.count   || 0,
      });
    }

    const ordersByStatus = await Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort:  { count: -1 } },
    ]);

    const ordersByType = await Order.aggregate([
      { $match: { createdAt: { $gte: monthStart } } },
      { $group: { _id: '$delivery.type', count: { $sum: 1 }, revenue: { $sum: '$total' } } },
    ]);

    const [totalProducts, totalUsers] = await Promise.all([
      MenuItem.countDocuments({ isAvailable: true }),
      User.countDocuments({ role: 'client' }),
    ]);

    const revenueVariation = prevMonthStats?.revenue
      ? (((monthStats?.revenue || 0) - prevMonthStats.revenue) / prevMonthStats.revenue * 100).toFixed(1)
      : null;

    sendSuccess(res, 200, 'Dashboard récupéré', {
      today: {
        revenue:      todayStats?.revenue  || 0,
        orders:       todayStats?.count    || 0,
        avgOrder:     Math.round(todayStats?.avgOrder || 0),
        reservations: todayReservations,
      },
      month: {
        revenue:          monthStats?.revenue     || 0,
        orders:           monthStats?.count       || 0,
        revenueVariation: revenueVariation ? `${revenueVariation > 0 ? '+' : ''}${revenueVariation}%` : null,
      },
      active: {
        orders:       activeOrders,
        reservations: pendingReservations,
      },
      totals: {
        products: totalProducts,
        clients:  totalUsers,
      },
      charts: {
        last7Days,
        ordersByStatus,
        ordersByType,
      },
      topProducts,
    });
  } catch (err) { next(err); }
};

/* ============================================================
   GET /admin/stats/revenue  — CA détaillé avec période
   ============================================================ */
exports.getRevenue = async (req, res, next) => {
  try {
    const { period = 'month', year, month } = req.query;

    let start, end, groupBy;
    const now = new Date();

    if (period === 'day') {
      const d = year && month ? new Date(year, month - 1, 1) : now;
      start   = new Date(d); start.setHours(0, 0, 0, 0);
      end     = new Date(d); end.setHours(23, 59, 59, 999);
      groupBy = { $dateToString: { format: '%H:00', date: '$createdAt' } };
    } else if (period === 'week') {
      start   = new Date(now); start.setDate(start.getDate() - 6); start.setHours(0,0,0,0);
      end     = new Date(now); end.setHours(23,59,59,999);
      groupBy = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };
    } else if (period === 'month') {
      const y = parseInt(year) || now.getFullYear();
      const m = parseInt(month) || now.getMonth() + 1;
      start   = new Date(y, m - 1, 1);
      end     = new Date(y, m, 0, 23, 59, 59);
      groupBy = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };
    } else {
      const y = parseInt(year) || now.getFullYear();
      start   = new Date(y, 0,  1);
      end     = new Date(y, 11, 31, 23, 59, 59);
      groupBy = { $dateToString: { format: '%Y-%m', date: '$createdAt' } };
    }

    const data = await Order.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end }, status: { $ne: 'annulee' } } },
      { $group: {
          _id:      groupBy,
          revenue:  { $sum: '$total' },
          orders:   { $sum: 1 },
          avgOrder: { $avg: '$total' },
      }},
      { $sort: { _id: 1 } },
    ]);

    const [totals] = await Order.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end }, status: { $ne: 'annulee' } } },
      { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
    ]);

    sendSuccess(res, 200, 'Revenus récupérés', {
      period, start, end,
      totals: { revenue: totals?.revenue || 0, orders: totals?.orders || 0 },
      data,
    });
  } catch (err) { next(err); }
};

/* ============================================================
   GET /admin/stats/products  — Performances des produits
   ============================================================ */
exports.getProductStats = async (req, res, next) => {
  try {
    const { days = 30, limit = 10 } = req.query;
    const topProducts  = await Order.getTopProducts(parseInt(limit), parseInt(days));

    const allIds       = await MenuItem.distinct('_id');
    const orderedIds   = topProducts.map(p => p._id?.toString());
    const neverOrdered = await MenuItem.find({
      _id:         { $nin: orderedIds },
      isAvailable: true,
    }).select('name category emoji createdAt').lean();

    sendSuccess(res, 200, 'Stats produits récupérées', {
      topProducts,
      neverOrdered,
      period: `${days} derniers jours`,
    });
  } catch (err) { next(err); }
};

/* ============================================================
   GET /admin/stats/reservations  — Statistiques des réservations
   ============================================================ */
exports.getReservationStats = async (req, res, next) => {
  try {
    const { period = 'month', year, month } = req.query;
    const now = new Date();

    let start, end;
    if (period === 'week') {
      start = new Date(now); start.setDate(start.getDate() - 6); start.setHours(0,0,0,0);
      end   = new Date(now); end.setHours(23,59,59,999);
    } else if (period === 'month') {
      const y = parseInt(year) || now.getFullYear();
      const m = parseInt(month) || now.getMonth() + 1;
      start = new Date(y, m - 1, 1);
      end   = new Date(y, m, 0, 23, 59, 59);
    } else {
      const y = parseInt(year) || now.getFullYear();
      start = new Date(y, 0, 1);
      end   = new Date(y, 11, 31, 23, 59, 59);
    }

    const [totals] = await Reservation.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: {
        _id:         null,
        total:       { $sum: 1 },
        totalGuests: { $sum: '$guests' },
        avgGuests:   { $avg: '$guests' },
      }},
    ]);

    const byStatus = await Reservation.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort:  { count: -1 } },
    ]);

    const byOccasion = await Reservation.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: '$occasion', count: { $sum: 1 } } },
      { $sort:  { count: -1 } },
    ]);

    const byTimeSlot = await Reservation.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: '$time', count: { $sum: 1 }, totalGuests: { $sum: '$guests' } } },
      { $sort:  { count: -1 } },
      { $limit: 10 },
    ]);

    const byDayOfWeek = await Reservation.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end }, status: { $ne: 'annulee' } } },
      { $addFields: { dayOfWeek: { $dayOfWeek: '$date' } } },
      { $group: { _id: '$dayOfWeek', count: { $sum: 1 }, totalGuests: { $sum: '$guests' } } },
      { $sort:  { _id: 1 } },
    ]);

    const dayNames = ['', 'Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    const byDayOfWeekNamed = byDayOfWeek.map(d => ({
      day:         dayNames[d._id] || `Jour ${d._id}`,
      count:       d.count,
      totalGuests: d.totalGuests,
    }));

    const pendingCount     = await Reservation.countDocuments({ status: 'en-attente' });
    const confirmedCount   = byStatus.find(s => s._id === 'confirmee')?.count || 0;
    const cancelledCount   = byStatus.find(s => s._id === 'annulee')?.count   || 0;
    const totalCount       = totals?.total || 0;
    const confirmationRate = totalCount > 0 ? ((confirmedCount / totalCount) * 100).toFixed(1) : 0;
    const cancellationRate = totalCount > 0 ? ((cancelledCount / totalCount) * 100).toFixed(1) : 0;

    const groupFmt = period === 'year'
      ? { $dateToString: { format: '%Y-%m', date: '$date' } }
      : { $dateToString: { format: '%Y-%m-%d', date: '$date' } };

    const evolution = await Reservation.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: {
        _id:         groupFmt,
        count:       { $sum: 1 },
        totalGuests: { $sum: '$guests' },
      }},
      { $sort: { _id: 1 } },
    ]);

    sendSuccess(res, 200, 'Stats réservations récupérées', {
      period, start, end,
      totals: {
        reservations:     totalCount,
        totalGuests:      totals?.totalGuests     || 0,
        avgGuestsPerRes:  Math.round(totals?.avgGuests || 0),
        pending:          pendingCount,
        confirmationRate: `${confirmationRate}%`,
        cancellationRate: `${cancellationRate}%`,
      },
      byStatus,
      byOccasion,
      byTimeSlot,
      byDayOfWeek: byDayOfWeekNamed,
      evolution,
    });
  } catch (err) { next(err); }
};

/* ============================================================
   GET /admin/stats/clients  — Statistiques clients
   ============================================================ */
exports.getClientStats = async (req, res, next) => {
  try {
    const now        = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const last30days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [totalClients, newClientsThisMonth, activeClients] = await Promise.all([
      User.countDocuments({ role: 'client' }),
      User.countDocuments({ role: 'client', createdAt: { $gte: monthStart } }),
      User.countDocuments({ role: 'client', lastLogin: { $gte: last30days } }),
    ]);

    const topClients = await Order.aggregate([
      { $match: { 'customer.userId': { $ne: null }, status: { $ne: 'annulee' } } },
      { $group: {
        _id:         '$customer.userId',
        name:        { $first: '$customer.name' },
        email:       { $first: '$customer.email' },
        orderCount:  { $sum: 1 },
        totalSpent:  { $sum: '$total' },
        avgOrder:    { $avg: '$total' },
        lastOrderAt: { $max: '$createdAt' },
      }},
      { $sort:  { totalSpent: -1 } },
      { $limit: 10 },
    ]);

    const registrations = await User.aggregate([
      { $match: {
        role:      'client',
        createdAt: { $gte: new Date(now.getFullYear() - 1, now.getMonth(), 1) },
      }},
      { $group: {
        _id:   { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
        count: { $sum: 1 },
      }},
      { $sort: { _id: 1 } },
    ]);

    const anonymousOrders = await Order.countDocuments({
      'customer.userId': null,
      status: { $ne: 'annulee' },
    });

    sendSuccess(res, 200, 'Stats clients récupérées', {
      totals: {
        clients:           totalClients,
        newThisMonth:      newClientsThisMonth,
        activeLastMonth:   activeClients,
        anonymousOrders,
      },
      topClients,
      registrations,
    });
  } catch (err) { next(err); }
};
