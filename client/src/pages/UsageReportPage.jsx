import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  CalendarRange,
  AlertCircle,
  TrendingUp,
  CalendarCheck2,
  Layers,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { fetchUsageReport } from '../services/reportService';
import { getApiErrorMessage } from '../services/api';
import {
  SLOTS_PER_DAY,
  countDaysInclusive,
  formatCompactDate,
  getTodayIST,
  shiftDate,
} from '../utils/dateUtils';

export default function UsageReportPage() {
  const { user } = useAuth();
  const today = useMemo(() => getTodayIST(), []);

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [appliedRange, setAppliedRange] = useState({ from: today, to: today });
  const [report, setReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const runReport = useCallback(async (from, to) => {
    setError('');

    if (!from || !to) {
      setError('Please select both a start date and an end date.');
      return;
    }

    if (from > to) {
      setError('Start date ("From") cannot be after the end date ("To").');
      return;
    }

    setLoading(true);
    try {
      const data = await fetchUsageReport(from, to);
      setReport(Array.isArray(data) ? data : []);
      setAppliedRange({ from, to });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not generate usage report.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runReport(today, today);
  }, [runReport, today]);

  const handleSubmit = (event) => {
    event.preventDefault();
    runReport(fromDate, toDate);
  };

  const applyPreset = (from, to) => {
    setFromDate(from);
    setToDate(to);
    runReport(from, to);
  };

  const summary = useMemo(() => {
    const days = countDaysInclusive(appliedRange.from, appliedRange.to);
    const availablePerRoom = days * SLOTS_PER_DAY;
    const totalBooked = report.reduce((acc, row) => acc + row.bookedSlots, 0);
    const totalAvailable = report.length * availablePerRoom;
    const avgUtilisation =
      totalAvailable > 0
        ? Math.round((totalBooked / totalAvailable) * 1000) / 10
        : 0;

    return {
      days,
      availablePerRoom,
      totalBooked,
      roomCount: report.length,
      avgUtilisation,
    };
  }, [report, appliedRange]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              <Building2 className="h-3.5 w-3.5" />
              {user?.organisation?.name}
            </span>
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600">
              Admin only
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Usage Report
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track active booking counts and room utilisation across any date range
            (cancelled bookings are excluded).
          </p>
        </div>

        {/* Filter Card */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
          noValidate
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:max-w-lg">
              <div>
                <label
                  htmlFor="report-from"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  From date
                </label>
                <input
                  id="report-from"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div>
                <label
                  htmlFor="report-to"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  To date
                </label>
                <input
                  id="report-to"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => applyPreset(today, today)}
              >
                Today
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => applyPreset(shiftDate(today, -6), today)}
              >
                Last 7 days
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => applyPreset(today, shiftDate(today, 6))}
              >
                Next 7 days
              </Button>
              <Button type="submit" loading={loading}>
                <BarChart3 className={`h-4 w-4 ${loading ? 'hidden' : ''}`} />
                Generate Report
              </Button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Active Bookings
              </p>
              <CalendarCheck2 className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">
              {loading ? '—' : summary.totalBooked}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Avg Utilisation
              </p>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">
              {loading ? '—' : `${summary.avgUtilisation.toFixed(1)}%`}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Rooms Tracked
              </p>
              <Layers className="h-4 w-4 text-sky-600" />
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">
              {loading ? '—' : summary.roomCount}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Days in Range
              </p>
              <CalendarRange className="h-4 w-4 text-slate-500" />
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">
              {summary.days}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {summary.availablePerRoom} slots per room
            </p>
          </div>
        </div>

        {/* Report Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
          <div className="flex flex-col gap-1 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Room Utilisation Breakdown
            </h2>
            <p className="text-xs text-slate-500">
              {formatCompactDate(appliedRange.from)} –{' '}
              {formatCompactDate(appliedRange.to)} · sorted by booked slots
            </p>
          </div>

          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-12 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : report.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <Building2 className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-700">
                No rooms found for your organisation
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add rooms to begin tracking utilisation.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th scope="col" className="px-6 py-3.5">
                      Room
                    </th>
                    <th scope="col" className="px-6 py-3.5 text-right">
                      Booked Slots
                    </th>
                    <th scope="col" className="px-6 py-3.5 text-right">
                      Available Slots
                    </th>
                    <th scope="col" className="w-64 px-6 py-3.5">
                      Utilisation
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.map((row) => {
                    const pct = Math.min(100, Math.max(0, Number(row.utilisation) || 0));
                    return (
                      <tr
                        key={row.roomId}
                        className="transition-colors hover:bg-slate-50/60"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                              <Building2 className="h-4 w-4" />
                            </div>
                            <span className="text-sm font-semibold text-slate-900">
                              {row.roomName}
                            </span>
                          </div>
                        </td>
                        <td className="tabular-nums px-6 py-4 text-right text-sm font-semibold text-slate-900">
                          {row.bookedSlots}
                        </td>
                        <td className="tabular-nums px-6 py-4 text-right text-sm text-slate-500">
                          {summary.availablePerRoom}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="tabular-nums w-12 text-right text-sm font-semibold text-slate-800">
                              {Number(row.utilisation).toFixed(1)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
