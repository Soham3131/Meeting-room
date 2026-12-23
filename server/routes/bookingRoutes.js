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

// Endpoint 3: GET /api/bookings?date=YYYY-MM-DD
router.get('/', listBookings);

// Endpoint 4: POST /api/bookings
router.post('/', createBooking);

// Endpoint 5: PATCH /api/bookings/:id/cancel
router.patch('/:id/cancel', cancelBooking);

module.exports = router;
