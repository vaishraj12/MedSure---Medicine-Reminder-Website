import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useMedicines } from '../context/MedicineContext';
import { useAuth } from '../context/AuthContext';
import { formatTime, toDateStr } from '../utils/dateUtils';
import { buildRows, downloadFile, formatLoggedPretty, monthlySummary, summarize, toCsv } from '../utils/report';

const STATUS_CLASS = {
    Taken: 'text-green-700',
    Skipped: 'text-amber-700',
    Missed: 'text-red-700',
    Pending: 'text-slate-500',
};

const monthName = (key) => {
    const [y, m] = key.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

export default function ReportCard() {
    const { logs, getMedicinesForDate } = useMedicines();
    const { user } = useAuth();
    const now = new Date();
    const todayStr = toDateStr(now);

    const [mode, setMode] = useState('month'); // 'month' | 'year'
    const [month, setMonth] = useState(todayStr.slice(0, 7));
    const [year, setYear] = useState(now.getFullYear());

    const [y, m] = (month || todayStr.slice(0, 7)).split('-').map(Number);
    const from = mode === 'month' ? new Date(y, m - 1, 1) : new Date(year, 0, 1);
    const to = mode === 'month' ? new Date(y, m, 0) : new Date(year, 11, 31);
    const periodLabel = mode === 'month' ? monthName(`${y}-${m}`) : String(year);

    const rows = buildRows(from, to, getMedicinesForDate, logs, todayStr);
    const sum = summarize(rows);
    const years = Array.from({ length: 6 }, (_, i) => now.getFullYear() - i);

    const handleCsv = () =>
        downloadFile(`medsure-report-${mode === 'month' ? `${y}-${String(m).padStart(2, '0')}` : year}.csv`, toCsv(rows));

    const handlePrint = () => {
        const previous = document.title;
        document.title = `MedSure report - ${periodLabel}`; // becomes the PDF file name
        window.print();
        document.title = previous;
    };

    const tab = (value, label) => (
        <button
            type="button"
            onClick={() => setMode(value)}
            aria-pressed={mode === value}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                mode === value ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
        >
            {label}
        </button>
    );

    return (
        <section className="rounded-3xl border border-slate-100 bg-white/90 p-4 shadow-sm backdrop-blur sm:p-6">
            <h2 className="text-lg font-semibold text-slate-800">Reports</h2>
            <p className="mb-4 text-sm text-slate-500">Download or print your adherence record, for example for a doctor's visit.</p>

            <div className="mb-5 flex flex-wrap items-end gap-3">
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                    {tab('month', 'Monthly')}
                    {tab('year', 'Yearly')}
                </div>

                {mode === 'month' ? (
                    <div>
                        <label htmlFor="report-month" className="mb-1 block text-xs font-medium text-slate-600">Month</label>
                        <input
                            id="report-month"
                            type="month"
                            value={month}
                            max={todayStr.slice(0, 7)}
                            onChange={(e) => e.target.value && setMonth(e.target.value)}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                    </div>
                ) : (
                    <div>
                        <label htmlFor="report-year" className="mb-1 block text-xs font-medium text-slate-600">Year</label>
                        <select
                            id="report-year"
                            value={year}
                            onChange={(e) => setYear(Number(e.target.value))}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                        >
                            {years.map((yr) => (
                                <option key={yr} value={yr}>{yr}</option>
                            ))}
                        </select>
                    </div>
                )}

                <div className="ml-auto flex gap-2">
                    <button
                        type="button"
                        onClick={handleCsv}
                        disabled={rows.length === 0}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                    >
                        <Download size={16} />
                        CSV
                    </button>
                    <button
                        type="button"
                        onClick={handlePrint}
                        disabled={rows.length === 0}
                        className="flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-primary-600/30 transition-colors hover:bg-primary-700 disabled:opacity-50"
                    >
                        <Printer size={16} />
                        Print / PDF
                    </button>
                </div>
            </div>

            {/* Everything inside #print-area is what gets printed, and what you see here is the preview */}
            <div id="print-area" className="rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 sm:p-6">
                <div className="border-b border-slate-200 pb-3">
                    <h3 className="text-xl font-bold">MedSure adherence report</h3>
                    <p className="text-sm text-slate-600">
                        {user?.name} &middot; {periodLabel}
                    </p>
                    <p className="text-xs text-slate-500">
                        Generated on {now.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                </div>

                <p className="mt-3 text-sm">
                    <strong>{sum.taken}</strong> taken, <strong>{sum.skipped}</strong> skipped, <strong>{sum.missed}</strong> missed
                    {sum.pending ? `, ${sum.pending} pending` : ''}.{' '}
                    {sum.percent !== null ? <>Adherence: <strong>{sum.percent}%</strong>.</> : 'No completed doses in this period.'}
                </p>

                {rows.length === 0 ? (
                    <p className="mt-4 rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                        No scheduled doses in this period.
                    </p>
                ) : mode === 'month' ? (
                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full min-w-[34rem] text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-300 text-xs uppercase tracking-wide text-slate-500">
                                    <th className="py-2 pr-3">Date</th>
                                    <th className="py-2 pr-3">Time</th>
                                    <th className="py-2 pr-3">Medicine</th>
                                    <th className="py-2 pr-3">Dose</th>
                                    <th className="py-2 pr-3">Status</th>
                                    <th className="py-2">Logged at</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((r) => (
                                    <tr key={`${r.date}-${r.time}-${r.medicine}`} className="border-b border-slate-100">
                                        <td className="py-1.5 pr-3 whitespace-nowrap">
                                            {new Date(`${r.date}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })}
                                        </td>
                                        <td className="py-1.5 pr-3 whitespace-nowrap">{formatTime(r.time)}</td>
                                        <td className="py-1.5 pr-3">{r.medicine}</td>
                                        <td className="py-1.5 pr-3 whitespace-nowrap">{r.dose}</td>
                                        <td className={`py-1.5 pr-3 font-semibold ${STATUS_CLASS[r.status]}`}>{r.status}</td>
                                        <td className="py-1.5 whitespace-nowrap">{formatLoggedPretty(r.loggedAt)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full min-w-[28rem] text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-300 text-xs uppercase tracking-wide text-slate-500">
                                    <th className="py-2 pr-3">Month</th>
                                    <th className="py-2 pr-3">Scheduled</th>
                                    <th className="py-2 pr-3">Taken</th>
                                    <th className="py-2 pr-3">Skipped</th>
                                    <th className="py-2 pr-3">Missed</th>
                                    <th className="py-2">Adherence</th>
                                </tr>
                            </thead>
                            <tbody>
                                {monthlySummary(rows).map((r) => (
                                    <tr key={r.month} className="border-b border-slate-100">
                                        <td className="py-1.5 pr-3">{monthName(r.month)}</td>
                                        <td className="py-1.5 pr-3">{r.total}</td>
                                        <td className="py-1.5 pr-3">{r.taken}</td>
                                        <td className="py-1.5 pr-3">{r.skipped}</td>
                                        <td className="py-1.5 pr-3">{r.missed}</td>
                                        <td className="py-1.5 font-semibold">{r.percent === null ? '-' : `${r.percent}%`}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <p className="mt-2 text-xs text-slate-500">
                            Day-by-day details with logged times are in the CSV download.
                        </p>
                    </div>
                )}

                <p className="mt-4 border-t border-slate-200 pt-3 text-[11px] leading-snug text-slate-500">
                    This report is based on the doses you logged in MedSure. Adherence = taken / (taken + skipped + missed);
                    pending doses are not counted. It is not medical advice.
                </p>
            </div>
        </section>
    );
}