import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  RefreshCw,
  AlertCircle,
  Building2,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import BookingGrid from '../components/BookingGrid';
import BookingModal from '../components/BookingModal';
import ConfirmCancelModal from '../components/ConfirmCancelModal';
import CancelledBookingsSection from '../components/CancelledBookingsSection';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchRooms } from '../services/roomService';
import {
  fetchBookingsByDate,
  fetchCancelledBookingsByDate,
  createBooking,
  cancelBooking,
} from '../services/bookingService';
import { getApiErrorMessage } from '../services/api';
import {
  TIME_SLOTS,
  formatDisplayDate,
  formatSlotRange,
  getCurrentISTTimeLabel,
  getTodayIST,
  isSlotPastIST,
  shiftDate,
} from '../utils/dateUtils';

export default function DayBookingsPage() {
  const { user, isAdmin } = useAuth();
  const toast = useToast();

  const [selectedDate, setSelectedDate] = useState(() => getTodayIST());
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [cancelledBookings, setCancelledBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [bookingSlot, setBookingSlot] = useState(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelSubmitting, setCancelSubmitting] = useState(false);

  // Refresh IST clock reference every 30 seconds so newly started slots lock automatically
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const loadDayData = useCallback(
    async (date, { silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const [roomsData, bookingsData, cancelledData] = await Promise.all([
          fetchRooms(),
          fetchBookingsByDate(date),
          fetchCancelledBookingsByDate(date),
        ]);
        setRooms(roomsData);
        setBookings(bookingsData);
        setCancelledBookings(cancelledData);
      } catch (err) {
        setError(
          getApiErrorMessage(err, 'Could not load rooms and bookings for this date.')
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadDayData(selectedDate);
  }, [selectedDate, loadDayData]);

  const stats = useMemo(() => {
    const total = rooms.length * TIME_SLOTS.length;
    const booked = bookings.length;
    const bookedSet = new Set(bookings.map((b) => `${b.roomId}:${b.hour}`));
    let pastUnbooked = 0;
    let available = 0;

    rooms.forEach((room) => {
      TIME_SLOTS.forEach((hour) => {
        if (bookedSet.has(`${room.id}:${hour}`)) return;
        if (isSlotPastIST(selectedDate, hour, nowMs)) {
          pastUnbooked += 1;
        } else {
          available += 1;
        }
      });
    });

    return { total, booked, available, pastUnbooked };
  }, [rooms, bookings, selectedDate, nowMs]);

  const todayIST = getTodayIST();
  const isToday = selectedDate === todayIST;

  const handleSelectFreeSlot = (room, hour) => {
    setBookingError('');
    setBookingSlot({ room, date: selectedDate, hour });
  };

  const handleConfirmBooking = async (title) => {
    if (!bookingSlot) return;
    setBookingSubmitting(true);
    setBookingError('');

    try {
      await createBooking({
        roomId: bookingSlot.room.id,
        date: bookingSlot.date,
        hour: bookingSlot.hour,
        title,
      });

      const bookedInfo = `${bookingSlot.room.name}, ${formatSlotRange(
        bookingSlot.hour
      )} IST`;
      setBookingSlot(null);
      toast.success(`Reserved ${bookedInfo}.`, 'Booking confirmed');
      await loadDayData(selectedDate, { silent: true });
    } catch (err) {
      const status = err?.response?.status;
      if (status === 409) {
        setBookingSlot(null);
        toast.warning(
          'This slot was just booked by someone else. The schedule has been refreshed.',
          'Slot no longer available'
        );
        await loadDayData(selectedDate, { silent: true });
      } else {
        setBookingError(
          getApiErrorMessage(err, 'Failed to create booking. Please try again.')
        );
      }
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelSubmitting(true);

    try {
      await cancelBooking(cancelTarget.id);
      const cancelledTitle = cancelTarget.title;
      setCancelTarget(null);
      toast.success(
        `"${cancelledTitle}" has been cancelled and the slot is now available.`,
        'Booking cancelled'
      );
      await loadDayData(selectedDate, { silent: true });
    } catch (err) {
      const status = err?.response?.status;
      if (status === 409) {
        setCancelTarget(null);
        toast.info('This booking was already cancelled.', 'Already cancelled');
        await loadDayData(selectedDate, { silent: true });
      } else {
        toast.error(
          getApiErrorMessage(err, 'Could not cancel this booking.'),
          'Cancellation failed'
        );
        setCancelTarget(null);
      }
    } finally {
      setCancelSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                <Building2 className="h-3.5 w-3.5" />
                {user?.organisation?.name}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                <Clock className="h-3 w-3 text-slate-400" />
                IST {getCurrentISTTimeLabel()}
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Day Bookings
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              View live availability and reserve hourly meeting room slots for{' '}
              <span className="font-medium text-slate-700">
                {user?.organisation?.name}
              </span>
              .
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => loadDayData(selectedDate, { silent: true })}
            loading={refreshing}
            className="self-start sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'hidden' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Date Controls & Selected Date Banner */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-base font-semibold text-slate-900">
                  {formatDisplayDate(selectedDate)}
                </p>
                {isToday && (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Today
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Slots run 09:00–18:00 IST (nine 1-hour blocks per room)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setSelectedDate((d) => shiftDate(d, -1))}
                className="rounded-md p-2 text-slate-600 transition-colors hover:bg-white hover:text-slate-900 hover:shadow-sm"
                aria-label="Previous day"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(todayIST)}
                disabled={isToday}
                className="rounded-md px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-white hover:text-slate-900 hover:shadow-sm disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:shadow-none"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate((d) => shiftDate(d, 1))}
                className="rounded-md p-2 text-slate-600 transition-colors hover:bg-white hover:text-slate-900 hover:shadow-sm"
                aria-label="Next day"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              aria-label="Select booking date"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Summary Strip & Legend */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="tabular-nums font-semibold">{stats.available}</span> Available
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-700">
              <span className="h-2 w-2 rounded-full bg-indigo-500" />
              <span className="tabular-nums font-semibold">{stats.booked}</span> Booked
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-500">
              <span className="h-2 w-2 rounded-full bg-slate-300" />
              <span className="tabular-nums font-semibold">{stats.pastUnbooked}</span> Past
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/80 bg-white px-3 py-1 text-rose-600">
              <span className="h-2 w-2 rounded-full bg-rose-400" />
              <span className="tabular-nums font-semibold">{cancelledBookings.length}</span> Cancelled
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-dashed border-slate-300 bg-white" />
              Free slot
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-indigo-200 bg-indigo-50" />
              Your booking
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-sky-200 bg-sky-50" />
              Colleague&apos;s booking
            </span>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-700 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => loadDayData(selectedDate)}
            >
              Retry
            </Button>
          </div>
        )}

        {/* Main Grid */}
        <BookingGrid
          rooms={rooms}
          bookings={bookings}
          selectedDate={selectedDate}
          currentUser={user}
          isAdmin={isAdmin}
          loading={loading}
          onSelectFreeSlot={handleSelectFreeSlot}
          onRequestCancel={(booking) => setCancelTarget(booking)}
          nowMs={nowMs}
        />

        {/* Cancelled Bookings History */}
        <CancelledBookingsSection
          bookings={cancelledBookings}
          isAdmin={isAdmin}
          orgName={user?.organisation?.name}
          loading={loading}
        />
      </div>

      <BookingModal
        isOpen={Boolean(bookingSlot)}
        slot={bookingSlot}
        onClose={() => {
          setBookingSlot(null);
          setBookingError('');
        }}
        onConfirm={handleConfirmBooking}
        submitting={bookingSubmitting}
        serverError={bookingError}
      />

      <ConfirmCancelModal
        isOpen={Boolean(cancelTarget)}
        booking={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        submitting={cancelSubmitting}
      />
    </DashboardLayout>
  );
}
