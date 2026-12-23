import { Building2, Ban, Clock } from 'lucide-react';
import { formatISTDateTime, formatSlotRange } from '../utils/dateUtils';

export default function CancelledBookingsSection({
  bookings,
  isAdmin,
  orgName,
  loading,
}) {
  return (
    <section
      aria-label="Cancelled bookings"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card"
    >
      <div className="flex flex-col gap-1 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
            <Ban className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Cancelled Bookings
              </h2>
              <span className="tabular-nums rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {loading ? '—' : bookings.length}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {isAdmin
                ? `All cancelled bookings in ${orgName || 'your organisation'} for the selected date.`
                : 'Your cancelled bookings for the selected date.'}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 self-start sm:self-auto">
          Slots released &amp; excluded from usage reports
        </span>
      </div>

      {loading ? (
        <div className="space-y-2.5 p-6">
          <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
        </div>
      ) : bookings.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-slate-600">
            No cancelled bookings for this date
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Cancelled reservations remain recorded here for audit history.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th scope="col" className="px-6 py-3">
                  Room
                </th>
                <th scope="col" className="px-4 py-3">
                  Slot (IST)
                </th>
                <th scope="col" className="px-4 py-3">
                  Title
                </th>
                <th scope="col" className="px-4 py-3">
                  Booked By
                </th>
                <th scope="col" className="px-4 py-3">
                  Cancelled By
                </th>
                <th scope="col" className="px-4 py-3">
                  Cancelled At
                </th>
                <th scope="col" className="px-6 py-3 text-right">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((booking) => (
                <tr
                  key={booking.id}
                  className="transition-colors hover:bg-slate-50/60"
                >
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="text-sm font-medium text-slate-800">
                        {booking.roomName}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="tabular-nums inline-flex items-center gap-1 text-sm text-slate-700">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {formatSlotRange(booking.hour)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="text-sm text-slate-600 line-through decoration-slate-300">
                      {booking.title}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="text-sm text-slate-800">
                      {booking.bookedBy?.name || 'Unknown'}
                    </div>
                    {booking.bookedBy?.email && (
                      <div className="text-xs text-slate-400">
                        {booking.bookedBy.email}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="text-sm text-slate-800">
                      {booking.cancelledByUser?.name || '—'}
                    </div>
                    {booking.cancelledByUser?.email && (
                      <div className="text-xs text-slate-400">
                        {booking.cancelledByUser.email}
                      </div>
                    )}
                  </td>
                  <td className="tabular-nums px-4 py-3.5 text-xs text-slate-500">
                    {formatISTDateTime(booking.cancelledAt)}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                      Cancelled
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

