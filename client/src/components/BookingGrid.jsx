import { Building2, Plus, Trash2, Clock } from 'lucide-react';
import {
  TIME_SLOTS,
  formatHourShort,
  formatSlotRange,
  isSlotPastIST,
} from '../utils/dateUtils';

function GridSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
        <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
      </div>
      <div className="divide-y divide-slate-100 p-4">
        {[1, 2].map((row) => (
          <div key={row} className="grid grid-cols-10 gap-2 py-3">
            <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
            {TIME_SLOTS.map((hour) => (
              <div key={hour} className="h-20 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BookingGrid({
  rooms,
  bookings,
  selectedDate,
  currentUser,
  isAdmin,
  loading,
  onSelectFreeSlot,
  onRequestCancel,
  nowMs,
}) {
  if (loading) {
    return <GridSkeleton />;
  }

  if (!rooms.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          <Building2 className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-slate-900">
          No meeting rooms configured
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Your organisation does not have any meeting rooms available yet.
        </p>
      </div>
    );
  }

  const bookingMap = new Map();
  bookings.forEach((booking) => {
    bookingMap.set(`${booking.roomId}:${booking.hour}`, booking);
  });

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1060px] border-collapse table-fixed">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/90">
              <th
                scope="col"
                className="sticky left-0 z-20 w-44 border-r border-slate-200 bg-slate-50 px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Room
              </th>
              {TIME_SLOTS.map((hour) => (
                <th
                  key={hour}
                  scope="col"
                  className="border-r border-slate-200/70 px-2 py-3 text-center last:border-r-0"
                >
                  <div className="tabular-nums text-xs font-semibold text-slate-800">
                    {formatHourShort(hour)}
                  </div>
                  <div className="tabular-nums text-[11px] font-normal text-slate-400">
                    {formatHourShort(hour + 1)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rooms.map((room) => (
              <tr key={room.id} className="align-stretch">
                <th
                  scope="row"
                  className="sticky left-0 z-10 border-r border-slate-200 bg-white px-4 py-4 text-left align-middle"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {room.name}
                      </p>
                      <p className="text-xs font-normal text-slate-400">
                        9 slots / day
                      </p>
                    </div>
                  </div>
                </th>

                {TIME_SLOTS.map((hour) => {
                  const booking = bookingMap.get(`${room.id}:${hour}`);
                  const isPast = isSlotPastIST(selectedDate, hour, nowMs);

                  if (booking) {
                    const isMine = booking.bookedBy?.id === currentUser?.id;
                    const canCancel = isAdmin || isMine;

                    return (
                      <td
                        key={hour}
                        className="border-r border-slate-100 p-1.5 align-top last:border-r-0"
                      >
                        <div
                          className={`group flex h-[112px] flex-col justify-between rounded-xl border p-2.5 transition-shadow ${
                            isMine
                              ? 'border-indigo-200 bg-indigo-50/90 hover:shadow-sm'
                              : 'border-sky-200 bg-sky-50/80 hover:shadow-sm'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                                  isMine
                                    ? 'bg-indigo-100 text-indigo-700'
                                    : 'bg-sky-100 text-sky-700'
                                }`}
                              >
                                {isMine ? 'Yours' : 'Booked'}
                              </span>
                            </div>
                            <p
                              className="mt-1.5 line-clamp-2 text-xs font-semibold leading-snug text-slate-900"
                              title={booking.title}
                            >
                              {booking.title}
                            </p>
                          </div>

                          <div className="flex items-end justify-between gap-1 pt-1">
                            <p
                              className="truncate text-[11px] text-slate-600"
                              title={`${booking.bookedBy?.name || ''} (${booking.bookedBy?.email || ''})`}
                            >
                              {booking.bookedBy?.name || 'Unknown'}
                            </p>
                            {canCancel && (
                              <button
                                type="button"
                                onClick={() => onRequestCancel(booking)}
                                title="Cancel booking"
                                aria-label={`Cancel ${booking.title} in ${room.name} at ${formatSlotRange(hour)}`}
                                className="shrink-0 rounded-md p-1 text-rose-500 transition-colors hover:bg-rose-100 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </td>
                    );
                  }

                  if (isPast) {
                    return (
                      <td
                        key={hour}
                        className="border-r border-slate-100 p-1.5 align-top last:border-r-0"
                      >
                        <div
                          className="flex h-[112px] flex-col items-center justify-center rounded-xl border border-slate-100 bg-slate-50/90 text-slate-400"
                          title={`Slot ${formatSlotRange(hour)} IST has already started`}
                        >
                          <Clock className="h-3.5 w-3.5 text-slate-300" />
                          <span className="mt-1 text-[11px] font-medium">Past</span>
                        </div>
                      </td>
                    );
                  }

                  return (
                    <td
                      key={hour}
                      className="border-r border-slate-100 p-1.5 align-top last:border-r-0"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectFreeSlot(room, hour)}
                        className="group flex h-[112px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white text-slate-400 transition-all hover:border-indigo-400 hover:bg-indigo-50/50 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        aria-label={`Book ${room.name} on ${selectedDate} from ${formatSlotRange(hour)} IST`}
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition-colors group-hover:bg-indigo-100 group-hover:text-indigo-600">
                          <Plus className="h-4 w-4" />
                        </span>
                        <span className="mt-1.5 text-[11px] font-medium text-slate-500 group-hover:text-indigo-700">
                          Available
                        </span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
