const express = require('express');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');
const { listRooms } = require('../controllers/roomController');

const router = express.Router();

router.get('/', authenticate, requireRole('admin', 'member'), listRooms);

module.exports = router;
