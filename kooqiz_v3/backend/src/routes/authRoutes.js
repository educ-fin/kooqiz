/**
 * src/routes/authRoutes.js
 */

const express    = require('express');
const router     = express.Router();
const ctrl       = require('../controllers/authController');
const { protect }           = require('../middlewares/auth');
const { validate, schemas } = require('../middlewares/validate');

/* Public */
router.post('/register', validate(schemas.register),    ctrl.register);
router.post('/login',    validate(schemas.login),       ctrl.login);
router.post('/refresh',                                  ctrl.refresh);

/* Protégées */
router.use(protect);
router.post('/logout',         ctrl.logout);
router.get( '/me',             ctrl.getMe);
router.put( '/me',             ctrl.updateMe);
router.put( '/change-password',ctrl.changePassword);

module.exports = router;
