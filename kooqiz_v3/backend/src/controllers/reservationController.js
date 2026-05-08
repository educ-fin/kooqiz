/**
 * src/controllers/reservationController.js
 * Création et gestion des réservations — public + admin
 */

const Reservation = require('../models/Reservation');
const { sendSuccess, sendError, paginationMeta } = require('../utils/apiResponse');
const logger      = require('../utils/logger');

/* ============================================================
   POST /reservations  — Créer une réservation (public)
   ============================================================ */
exports.createReservation = async (req, res, next) => {
  try {
    const {
      customer, date, time, guests,
      occasion, tablePreference,
      specialRequests, duration,
      isPrivateEvent, source,
    } = req.body;

    /* Vérifier les conflits de créneaux (même date, même heure, statut actif) */
    const reservationDate = new Date(date);
    const dayStart = new Date(reservationDate.setHours(0,  0,  0,   0));
    const dayEnd   = new Date(reservationDate.setHours(23, 59, 59, 999));

    const existing = await Reservation.countDocuments({
      date:   { $gte: dayStart, $lte: dayEnd },
      time,
      status: { $in: ['en-attente', 'confirmee'] },
    });

    /* Capacité max : 8 réservations par créneau horaire */
    if (existing >= 8) {
      return sendError(res, 409,
        `Le créneau ${time} est complet pour cette date. Veuillez choisir un autre horaire.`
      );
    }

    const reservation = await Reservation.create({
      customer: { ...customer, userId: req.user?._id || null },
      date: new Date(date),
      time,
      guests,
      occasion:        occasion        || 'aucune',
      tablePreference: tablePreference || 'aucune',
      specialRequests,
      duration:        duration        || 90,
      isPrivateEvent:  isPrivateEvent  || false,
      source:          source          || 'web',
    });

    /* Notifier les admins via Socket.io */
    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('reservation:new', {
        id:              reservation._id,
        referenceNumber: reservation.referenceNumber,
        customer:        reservation.customer.name,
        date:            reservation.date,
        time:            reservation.time,
        guests:          reservation.guests,
        occasion:        reservation.occasion,
      });
    }

    logger.info(`Nouvelle réservation : ${reservation.referenceNumber} — ${customer.name} — ${date} ${time} (${guests} pers.)`);

    sendSuccess(res, 201, 'Réservation enregistrée avec succès', {
      referenceNumber: reservation.referenceNumber,
      date:            reservation.date,
      time:            reservation.time,
      guests:          reservation.guests,
      status:          reservation.status,
      _id:             reservation._id,
    });
  } catch (err) { next(err); }
};

/* ============================================================
   GET /reservations/slots  — Créneaux disponibles (public)
   Paramètre query : ?date=2024-12-25
   ============================================================ */
exports.getAvailableSlots = async (req, res, next) => {
  try {
    const { date } = req.query;
    if (!date) return sendError(res, 400, 'Le paramètre "date" est requis.');

    const target   = new Date(date);
    const dayOfWeek = target.getDay(); // 0=dimanche, 6=samedi

    /* Horaires selon le jour */
    const openingHour  = dayOfWeek === 0 || dayOfWeek === 6 ? 8 : 7;
    const closingHour  = dayOfWeek === 0 || dayOfWeek === 6 ? 22 : 21;

    /* Générer tous les créneaux de 30 min */
    const allSlots = [];
    for (let h = openingHour; h < closingHour; h++) {
      allSlots.push(`${String(h).padStart(2,'0')}:00`);
      allSlots.push(`${String(h).padStart(2,'0')}:30`);
    }

    /* Récupérer les réservations existantes ce jour */
    const dayStart = new Date(target); dayStart.setHours(0,  0,  0,   0);
    const dayEnd   = new Date(target); dayEnd.setHours(23, 59, 59, 999);

    const existing = await Reservation.find({
      date:   { $gte: dayStart, $lte: dayEnd },
      status: { $in: ['en-attente', 'confirmee'] },
    }).select('time').lean();

    /* Compter par créneau */
    const counts = {};
    existing.forEach(r => {
      counts[r.time] = (counts[r.time] || 0) + 1;
    });

    /* Construire la réponse */
    const now    = new Date();
    const slots  = allSlots.map(slot => {
      const [h, m]     = slot.split(':').map(Number);
      const slotDate   = new Date(target);
      slotDate.setHours(h, m, 0, 0);

      return {
        time:      slot,
        available: (counts[slot] || 0) < 8,
        remaining: Math.max(0, 8 - (counts[slot] || 0)),
        isPast:    slotDate < now,
      };
    });

    sendSuccess(res, 200, 'Créneaux récupérés', { date, slots });
  } catch (err) { next(err); }
};

/* ============================================================
   GET /admin/reservations  — Liste admin avec filtres
   ============================================================ */
exports.getReservations = async (req, res, next) => {
  try {
    const {
      status, date, dateFrom, dateTo,
      page = 1, limit = 20, search,
    } = req.query;

    const filter = {};
    if (status) filter.status = status;

    /* Filtre par date exacte */
    if (date) {
      const d     = new Date(date);
      const start = new Date(d); start.setHours(0,  0,  0,   0);
      const end   = new Date(d); end.setHours(23, 59, 59, 999);
      filter.date = { $gte: start, $lte: end };
    } else if (dateFrom || dateTo) {
      filter.date = {};
      if (dateFrom) filter.date.$gte = new Date(dateFrom);
      if (dateTo)   filter.date.$lte = new Date(new Date(dateTo).setHours(23,59,59));
    }

    if (search) {
      filter.$or = [
        { referenceNumber:   { $regex: search, $options: 'i' } },
        { 'customer.name':   { $regex: search, $options: 'i' } },
        { 'customer.phone':  { $regex: search, $options: 'i' } },
      ];
    }

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await Reservation.countDocuments(filter);

    const reservations = await Reservation.find(filter)
      .sort({ date: 1, time: 1 })
      .skip(skip)
      .limit(Number(limit))
      .lean({ virtuals: true });

    sendSuccess(res, 200, 'Réservations récupérées', reservations, paginationMeta(total, page, limit));
  } catch (err) { next(err); }
};

/* ============================================================
   GET /admin/reservations/calendar  — Vue calendrier (par jour)
   Paramètre : ?month=2024-12
   ============================================================ */
exports.getCalendar = async (req, res, next) => {
  try {
    const { month } = req.query;
    if (!month) return sendError(res, 400, 'Le paramètre "month" est requis (format YYYY-MM).');

    const [year, m] = month.split('-').map(Number);
    const start     = new Date(year, m - 1, 1);
    const end       = new Date(year, m,     0, 23, 59, 59);

    const reservations = await Reservation.find({
      date:   { $gte: start, $lte: end },
      status: { $ne: 'annulee' },
    })
    .select('date time guests status customer.name occasion referenceNumber')
    .sort({ date: 1, time: 1 })
    .lean();

    /* Regrouper par date (YYYY-MM-DD) */
    const calendar = {};
    reservations.forEach(r => {
      const key = r.date.toISOString().slice(0, 10);
      if (!calendar[key]) calendar[key] = { date: key, count: 0, totalGuests: 0, reservations: [] };
      calendar[key].count++;
      calendar[key].totalGuests += r.guests;
      calendar[key].reservations.push(r);
    });

    sendSuccess(res, 200, 'Calendrier récupéré', Object.values(calendar));
  } catch (err) { next(err); }
};

/* ============================================================
   GET /admin/reservations/:id  — Détail
   ============================================================ */
exports.getReservation = async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id)
      .populate('customer.userId', 'name email phone')
      .lean({ virtuals: true });

    if (!reservation) return sendError(res, 404, 'Réservation introuvable');
    sendSuccess(res, 200, 'Réservation récupérée', reservation);
  } catch (err) { next(err); }
};

/* ============================================================
   PATCH /admin/reservations/:id/status  — Changer le statut
   ============================================================ */
exports.updateReservationStatus = async (req, res, next) => {
  try {
    const { status, adminNote, cancelReason, assignedTable } = req.body;

    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) return sendError(res, 404, 'Réservation introuvable');

    reservation.status = status;
    if (adminNote)     reservation.adminNote    = adminNote;
    if (cancelReason)  reservation.cancelReason = cancelReason;
    if (assignedTable) reservation.assignedTable = assignedTable;

    await reservation.save();

    /* Notifier via Socket.io */
    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('reservation:updated', {
        id:     reservation._id,
        ref:    reservation.referenceNumber,
        status: reservation.status,
      });
      /* Notifier le client s'il suit sa réservation */
      io.to(`reservation:${reservation._id}`).emit('reservation:status', {
        status:    reservation.status,
        updatedAt: new Date(),
      });
    }

    logger.info(`Réservation ${reservation.referenceNumber} → ${status} (par ${req.user.email})`);
    sendSuccess(res, 200, `Statut mis à jour : ${status}`, reservation);
  } catch (err) { next(err); }
};

/* ============================================================
   DELETE /admin/reservations/:id  — Supprimer
   ============================================================ */
exports.deleteReservation = async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) return sendError(res, 404, 'Réservation introuvable');

    await reservation.deleteOne();
    logger.info(`Réservation supprimée : ${reservation.referenceNumber} (par ${req.user.email})`);
    sendSuccess(res, 200, 'Réservation supprimée');
  } catch (err) { next(err); }
};
