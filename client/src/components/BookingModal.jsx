import { useEffect, useState } from 'react';
import { Building2, Calendar, Clock, AlertCircle } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';
import { formatDisplayDate, formatSlotRange } from '../utils/dateUtils';

export default function BookingModal({
  isOpen,
  slot,
  onClose,
  onConfirm,
  submitting,
  serverError,
}) {
  const [title, setTitle] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setValidationError('');
    }
  }, [isOpen, slot?.room?.id, slot?.date, slot?.hour]);

  if (!slot) return null;

  const trimmedLength = title.trim().length;
  const activeError = validationError || serverError;

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length < 3) {
      setValidationError('Please enter a title with at least 3 characters.');
      return;
    }
    if (trimmed.length > 80) {
      setValidationError('Title must be 80 characters or fewer.');
      return;
    }
    setValidationError('');
    onConfirm(trimmed);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? () => {} : onClose}
      title="Book Meeting Room"
      subtitle="Reserve this 1-hour slot for your team."
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:grid-cols-2">
          <div className="flex items-start gap-2.5 sm:col-span-2">
            <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Room
              </p>
              <p className="text-sm font-semibold text-slate-900">
                {slot.room.name}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Date
              </p>
              <p className="text-sm font-medium text-slate-800">
                {formatDisplayDate(slot.date)}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Time (IST)
              </p>
              <p className="tabular-nums text-sm font-medium text-slate-800">
                {formatSlotRange(slot.hour)}
              </p>
            </div>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="booking-title"
              className="text-sm font-medium text-slate-700"
            >
              Meeting title
            </label>
            <span
              className={`tabular-nums text-xs ${
                trimmedLength > 80 ? 'font-medium text-rose-600' : 'text-slate-400'
              }`}
            >
              {trimmedLength}/80
            </span>
          </div>
          <input
            id="booking-title"
            type="text"
            autoFocus
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (validationError) setValidationError('');
            }}
            placeholder="e.g., Sprint planning, Design review"
            maxLength={100}
            disabled={submitting}
            className={`block w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition-colors focus:outline-none focus:ring-2 ${
              activeError
                ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
            }`}
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Between 3 and 80 characters. Visible to members of your organisation.
          </p>
        </div>

        {activeError && (
          <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{activeError}</span>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Confirm Booking
          </Button>
        </div>
      </form>
    </Modal>
  );
}
