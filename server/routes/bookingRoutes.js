const express = require('express');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');
const {
  listBookings,
  createBooking,
  cancelBooking,
} = require('../controllers/bookingController');

const router = express.Router();

router.use(authenticate, requireRole('admin', 'member'));

router.get('/', listBookings);
router.post('/', createBooking);
router.patch('/:id/cancel', cancelBooking);

module.exports = router;
