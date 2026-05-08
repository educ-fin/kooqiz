/**
 * src/routes/index.js
 * Point d'entrée central de toutes les routes API
 */

const express = require('express');
const router  = express.Router();

router.use('/auth',         require('./authRoutes'));
router.use('/menu',         require('./menuRoutes'));
router.use('/orders',       require('./orderRoutes'));
router.use('/reservations', require('./reservationRoutes'));
router.use('/admin',        require('./adminRoutes'));

/* Route healthcheck */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Kooqiz API is running',
    version: process.env.API_VERSION || 'v1',
    env:     process.env.NODE_ENV,
    uptime:  `${Math.floor(process.uptime())}s`,
    time:    new Date().toISOString(),
  });
});

module.exports = router;
