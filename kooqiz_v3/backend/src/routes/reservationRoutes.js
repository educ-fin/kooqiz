/**
 * src/routes/reservationRoutes.js
 * Routes réservations publiques
 */

const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/reservationController');
const { optionalAuth }      = require('../middlewares/auth');
const { validate, schemas } = require('../middlewares/validate');

/* Public */
router.post('/',         optionalAuth, validate(schemas.createReservation), ctrl.createReservation);
router.get( '/slots',    ctrl.getAvailableSlots);

module.exports = router;
