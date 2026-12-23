const express = require('express');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');
const { getUsageReport } = require('../controllers/reportController');

const router = express.Router();

router.get('/usage', authenticate, requireRole('admin'), getUsageReport);

module.exports = router;
