/**
 * src/routes/orderRoutes.js
 * Routes commandes publiques
 */

const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/orderController');
const { optionalAuth, protect } = require('../middlewares/auth');
const { validate, schemas }     = require('../middlewares/validate');

/* Public — créer une commande (authentification optionnelle) */
router.post('/', optionalAuth, validate(schemas.createOrder), ctrl.createOrder);

/* Suivi public par numéro de commande */
router.get('/track/:orderNumber', ctrl.trackOrder);

/* Protégé — voir ses propres commandes */
router.get('/:id', protect, ctrl.getOrder);

module.exports = router;
