/**
 * src/routes/menuRoutes.js
 * Routes publiques du menu
 */

const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/menuController');
const { optionalAuth }      = require('../middlewares/auth');
const { validate, schemas } = require('../middlewares/validate');

/* Toutes publiques (optionalAuth pour les admins qui veulent voir les indisponibles) */
router.get('/',           optionalAuth, validate(schemas.menuQuery, 'query'), ctrl.getMenu);
router.get('/categories', ctrl.getCategories);
router.get('/featured',   ctrl.getFeatured);
router.get('/:id',        ctrl.getMenuItem);

module.exports = router;
