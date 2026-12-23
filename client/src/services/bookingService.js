import api from './api';

export async function fetchBookingsByDate(date) {
  const response = await api.get('/bookings', { params: { date } });
  return response.data;
}

export async function fetchCancelledBookingsByDate(date) {
  const response = await api.get('/bookings', {
    params: { date, status: 'cancelled' },
  });
  return response.data;
}

export async function createBooking(payload) {
  const response = await api.post('/bookings', payload);
  return response.data;
}

export async function cancelBooking(bookingId) {
  const response = await api.patch(`/bookings/${bookingId}/cancel`);
  return response.data;
}
