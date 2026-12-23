import { AlertTriangle, Building2, Calendar, Clock, User } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';
import { formatDisplayDate, formatSlotRange } from '../utils/dateUtils';

export default function ConfirmCancelModal({
  isOpen,
  booking,
  onClose,
  onConfirm,
  submitting,
}) {
  if (!booking) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? () => {} : onClose}
      title="Cancel Booking"
      subtitle="This will release the time slot so anyone in your organisation can book it."
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            Are you sure you want to cancel{' '}
            <span className="font-semibold text-amber-950">"{booking.title}"</span>?
            The cancelled record will be preserved for history.
          </p>
        </div>

        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-sm">
          <div className="flex items-center gap-2.5 text-slate-700">
            <Building2 className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="font-medium text-slate-900">{booking.roomName}</span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-700">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{formatDisplayDate(booking.date)}</span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-700">
            <Clock className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="tabular-nums">{formatSlotRange(booking.hour)} IST</span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-700">
            <User className="h-4 w-4 shrink-0 text-slate-400" />
            <span>
              Booked by <span className="font-medium text-slate-900">{booking.bookedBy?.name}</span>
              {booking.bookedBy?.email ? ` (${booking.bookedBy.email})` : ''}
            </span>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Keep Booking
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={submitting}>
            Yes, Cancel Booking
          </Button>
        </div>
      </div>
    </Modal>
  );
}
