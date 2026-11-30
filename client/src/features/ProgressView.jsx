import { useEffect, useState } from 'react';
import { Activity, Check, Flame, Pill, Plus, Trophy } from 'lucide-react';
import { useMedicines } from '../context/MedicineContext';
import { toDateStr } from '../utils/dateUtils';
import { perMedicineStats, periodStats, streaks } from '../utils/stats';
import AddButton from './AddButton';
import ReportCard from './ReportCard';

const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const barColor = (b) =>
    b.total === 0 ? 'bg-slate-200' : b.percent >= 80 ? 'bg-green-500' : b.percent >= 50 ? 'bg-amber-400' : 'bg-red-400';

export default function ProgressView({ onAdd }) {
    const { medicines, logs, getMedicinesForDate } = useMedicines();
    const [mounted, setMounted] = useState(false); // flips after first paint so the bars grow

    useEffect(() => {
        const t = setTimeout(() => setMounted(true), 60);
        return () => clearTimeout(t);
    }, []);

    const now = new Date();
    const todayStr = toDateStr(now);
    const days = Array.from({ length: 30 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - (29 - i)));

    const bars = days.map((d) => ({ date: d, ...periodStats(d, d, getMedicinesForDate, logs, todayStr) }));
    const month = periodStats(days[0], now, getMedicinesForDate, logs, todayStr);
    const perMedicine = perMedicineStats(days[0], now, medicines, getMedicinesForDate, logs, todayStr)
        .filter((r) => r.total > 0)
        .sort((a, b) => b.percent - a.percent);
    const { current, best } = streaks(getMedicinesForDate, logs, todayStr);

    const cards = [
        { label: '30-day adherence', value: `${month.percent}%`, icon: Activity, cls: 'bg-primary-50 text-primary-600 ring-primary-100' },
        { label: 'Current streak', value: `${current} ${current === 1 ? 'day' : 'days'}`, icon: Flame, cls: 'bg-amber-50 text-amber-600 ring-amber-100' },
        { label: 'Best streak', value: `${best} ${best === 1 ? 'day' : 'days'}`, icon: Trophy, cls: 'bg-indigo-50 text-indigo-600 ring-indigo-100' },
        { label: 'Doses taken', value: month.taken, icon: Check, cls: 'bg-green-50 text-green-600 ring-green-100' },
    ];

    return (
        <div className="space-y-6">
            <header className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="bg-gradient-to-r from-primary-600 to-indigo-500 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl">
                        Progress
                    </h1>
                    <p className="mt-1 text-slate-500">How well you are sticking to your schedule.</p>
                </div>
                <AddButton onClick={onAdd} />
            </header>

            {medicines.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-primary-200 bg-white/85 px-6 py-14 text-center backdrop-blur">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 text-primary-500">
                        <Pill size={30} />
                    </div>
                    <h2 className="font-semibold text-slate-800">Nothing to show yet</h2>
                    <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">
                        Add your medicines and log your doses, and your progress will appear here.
                    </p>
                    <button
                        type="button"
                        onClick={onAdd}
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-3 font-semibold text-white shadow-lg shadow-primary-600/20 hover:bg-primary-700"
                    >
                        <Plus size={18} />
                        Add medicine
                    </button>
                </div>
            ) : (
                <>
                    <section aria-label="Highlights" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                        {cards.map(({ label, value, icon: Icon, cls }) => (
                            <div key={label} className={`rounded-2xl p-4 shadow-sm ring-1 ${cls}`}>
                                <Icon size={20} />
                                <p className="mt-2 text-2xl font-bold text-slate-800">{value}</p>
                                <p className="text-xs font-medium text-slate-500">{label}</p>
                            </div>
                        ))}
                    </section>

                    <section className="rounded-3xl border border-slate-100 bg-white/90 p-4 shadow-sm backdrop-blur sm:p-6">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-lg font-semibold text-slate-800">Last 30 days</h2>
                            <ul className="flex gap-3 text-xs text-slate-500">
                                <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-green-500" />80%+</li>
                                <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-amber-400" />50-79%</li>
                                <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-red-400" />Under 50%</li>
                            </ul>
                        </div>
                        <div className="flex h-44 items-end gap-0.5 sm:gap-1" role="img" aria-label="Daily adherence for the last 30 days">
                            {bars.map((b, i) => (
                                <div key={toDateStr(b.date)} className="flex h-full flex-1 items-end" title={`${fmt(b.date)}: ${b.total ? `${b.percent}%` : 'nothing scheduled'}`}>
                                    <div
                                        className={`w-full rounded-t transition-[height] duration-700 ease-out ${barColor(b)}`}
                                        style={{
                                            height: mounted ? `${b.total === 0 ? 4 : Math.max(b.percent, 6)}%` : '0%',
                                            transitionDelay: `${i * 15}ms`,
                                        }}
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="mt-2 flex justify-between text-xs text-slate-400">
                            <span>{fmt(days[0])}</span>
                            <span>{fmt(days[15])}</span>
                            <span>Today</span>
                        </div>
                    </section>

                    <section className="rounded-3xl border border-slate-100 bg-white/90 p-4 shadow-sm backdrop-blur sm:p-6">
                        <h2 className="mb-4 text-lg font-semibold text-slate-800">By medicine (30 days)</h2>
                        {perMedicine.length === 0 ? (
                            <p className="rounded-xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
                                No doses scheduled in the last 30 days yet.
                            </p>
                        ) : (
                            <ul className="space-y-4">
                                {perMedicine.map((r, i) => (
                                    <li key={r.id}>
                                        <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                                            <span className="flex min-w-0 items-center gap-2 font-semibold text-slate-800">
                                                <Pill size={14} className="shrink-0 text-primary-500" />
                                                <span className="truncate">{r.name}</span>
                                            </span>
                                            <span className="shrink-0 text-slate-500">
                                                {r.taken}/{r.total} - <span className="font-semibold text-slate-800">{r.percent}%</span>
                                            </span>
                                        </div>
                                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-primary-400 to-indigo-500 transition-[width] duration-700 ease-out"
                                                style={{ width: mounted ? `${r.percent}%` : '0%', transitionDelay: `${i * 80}ms` }}
                                            />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                    <ReportCard />
                </>
            )}
        </div>
    );
}