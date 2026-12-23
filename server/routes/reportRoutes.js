const express = require('express');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');
const { getUsageReport } = require('../controllers/reportController');

const router = express.Router();

// Endpoint 6: GET /api/reports/usage?from=YYYY-MM-DD&to=YYYY-MM-DD (admin only)
router.get('/usage', authenticate, requireRole('admin'), getUsageReport);

module.exports = router;
