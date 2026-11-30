import { useState } from 'react';
import { Bell, Check, Clock, Moon, Pill, Plus, Sun, Sunrise, Sunset, X } from 'lucide-react';
import { useMedicines } from '../context/MedicineContext';
import { useAuth } from '../context/AuthContext';
import { formatTime, toDateStr } from '../utils/dateUtils';
import { periodStats } from '../utils/stats';
import { requestNotificationPermission, sendNotification } from '../utils/NotificationManager';
import MedicineDetailsModal from './MedicineDetailsModal';
import ProgressRing from './ProgressRing';
import AddButton from './AddButton';

const PERIODS = [
    { id: 'morning', label: 'Morning', icon: Sunrise, test: (t) => t < '12:00' },
    { id: 'afternoon', label: 'Afternoon', icon: Sun, test: (t) => t >= '12:00' && t < '17:00' },
    { id: 'evening', label: 'Evening', icon: Sunset, test: (t) => t >= '17:00' && t < '21:00' },
    { id: 'night', label: 'Night', icon: Moon, test: (t) => t >= '21:00' },
];

const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
};

// Small box for the Skipped / Taken lists on the right
function DoseList({ title, icon: Icon, tint, items, emptyText, onOpen }) {
    return (
        <section className="rounded-3xl border border-slate-100 bg-white/90 p-4 shadow-sm backdrop-blur sm:p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold text-slate-800">
                <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${tint}`}>
                    <Icon size={16} strokeWidth={3} />
                </span>
                {title}
                <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {items.length}
                </span>
            </h2>

            {items.length === 0 ? (
                <p className="rounded-xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">{emptyText}</p>
            ) : (
                <ul className="space-y-2">
                    {items.map((m) => (
                        <li key={m.id}>
                            <button
                                type="button"
                                onClick={() => onOpen(m.id)}
                                className="flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 text-left transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                            >
                                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tint}`}>
                                    <Icon size={16} strokeWidth={3} />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-semibold text-slate-800">{m.name}</span>
                                    <span className="block truncate text-xs text-slate-500">
                                        {formatTime(m.time)} - {m.dosage}
                                    </span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

export default function Dashboard({ onEdit, onAdd }) {
    const { medicines, logs, loading, getMedicinesForDate, getTodayLogs, logAction, deleteMedicine, clearError } =
        useMedicines();
    const { user } = useAuth();
    const [selectedId, setSelectedId] = useState(null);
    const [busyId, setBusyId] = useState(null);
    const [testMessage, setTestMessage] = useState('');

    const now = new Date();
    const todayStr = toDateStr(now);
    const nowTime = now.toTimeString().slice(0, 5);
    const firstName = user?.name?.split(' ')[0] || 'there';

    const todayLogs = getTodayLogs();
    const statusOf = (id) => todayLogs.find((l) => l.medicineId === id)?.status ?? 'PENDING';

    const todays = [...getMedicinesForDate(now)].sort((a, b) => a.time.localeCompare(b.time));
    const toTake = todays.filter((m) => statusOf(m.id) === 'PENDING');
    const taken = todays.filter((m) => statusOf(m.id) === 'TAKEN');
    const skipped = todays.filter((m) => statusOf(m.id) === 'SKIPPED');

    const stats = (from) => periodStats(from, now, getMedicinesForDate, logs, todayStr);
    const rings = [
        { label: 'Today', s: stats(now), tint: 'bg-primary-50 ring-primary-100', color: 'text-primary-500' },
        {
            label: 'This week',
            s: stats(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)),
            tint: 'bg-indigo-50 ring-indigo-100',
            color: 'text-indigo-500',
        },
        {
            label: 'This month',
            s: stats(new Date(now.getFullYear(), now.getMonth(), 1)),
            tint: 'bg-emerald-50 ring-emerald-100',
            color: 'text-emerald-500',
        },
    ];

    const nextUpcoming = toTake.find((m) => m.time >= nowTime);
    const firstOverdue = toTake.find((m) => m.time < nowTime);
    let subtitle = 'Nothing scheduled today. Enjoy your free day!';
    if (todays.length > 0 && toTake.length === 0) subtitle = 'All done for today. Great job staying on track!';
    else if (nextUpcoming) subtitle = `Next up: ${nextUpcoming.name} at ${formatTime(nextUpcoming.time)}`;
    else if (firstOverdue) subtitle = `${firstOverdue.name} is waiting for you (${formatTime(firstOverdue.time)})`;

    const grouped = Object.fromEntries(PERIODS.map((p) => [p.id, toTake.filter((m) => p.test(m.time))]));
    const selectedMedicine = medicines.find((m) => m.id === selectedId);

    const handleLog = async (id, status) => {
        setBusyId(id);
        await logAction(id, status);
        setBusyId(null);
    };

    const openDetails = (id) => {
        clearError();
        setSelectedId(id);
    };

    const handleTestNotification = async () => {
        const granted = await requestNotificationPermission();
        if (granted) {
            sendNotification('Test notification', { body: 'If you can see this, reminders are working.' });
            setTestMessage('Test notification sent. Check your system notifications.');
        } else {
            setTestMessage('Notifications are blocked or not supported in this browser.');
        }
        setTimeout(() => setTestMessage(''), 5000);
    };

    return (
        <div className="space-y-6">
            <header className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h1 className="bg-gradient-to-r from-primary-600 to-indigo-500 bg-clip-text text-2xl font-extrabold tracking-tight text-transparent sm:text-4xl">
                        {getGreeting()}, {firstName}
                    </h1>
                    <p className="mt-1 text-slate-600">{subtitle}</p>
                    <p className="text-sm text-slate-400">
                        {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                    </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    <button
                        type="button"
                        onClick={handleTestNotification}
                        aria-label="Send a test notification"
                        title="Send a test notification"
                        className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-100 bg-white text-slate-400 shadow-sm transition-all hover:bg-primary-50 hover:text-primary-500 hover:shadow-md"
                    >
                        <Bell size={22} />
                    </button>
                    <AddButton onClick={onAdd} />
                </div>
            </header>

            {testMessage && (
                <p role="status" className="rounded-xl border border-primary-100 bg-primary-50 px-4 py-3 text-sm text-primary-700">
                    {testMessage}
                </p>
            )}

            {!loading && medicines.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-primary-200 bg-white/85 px-6 py-14 text-center backdrop-blur">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 text-primary-500">
                        <Pill size={30} />
                    </div>
                    <h2 className="font-semibold text-slate-800">No medicines yet</h2>
                    <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">
                        Add one medicine, or a whole list at once, and MedSure will remind you when it is time.
                    </p>
                    <button
                        type="button"
                        onClick={onAdd}
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-3 font-semibold text-white shadow-lg shadow-primary-600/20 transition-colors hover:bg-primary-700"
                    >
                        <Plus size={18} />
                        Add medicine
                    </button>
                </div>
            ) : (
                <>
                    {/* Three animated progress rings */}
                    <section aria-label="Progress" className="grid grid-cols-3 gap-3 sm:gap-5">
                        {rings.map(({ label, s, tint, color }) => (
                            <div key={label} className={`rounded-3xl p-3 shadow-sm ring-1 sm:p-5 ${tint}`}>
                                <ProgressRing
                                    percent={s.percent}
                                    label={label}
                                    detail={`${s.taken} of ${s.total} doses`}
                                    colorClass={color}
                                />
                            </div>
                        ))}
                    </section>

                    <div className="grid gap-6 xl:grid-cols-3">
                        {/* To take today */}
                        <section
                            aria-label="To take today"
                            className="space-y-5 rounded-3xl border border-slate-100 bg-white/90 p-4 shadow-sm backdrop-blur sm:p-6 xl:col-span-2"
                        >
                            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-800">
                                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-100 text-primary-600">
                                    <Pill size={16} />
                                </span>
                                To take today
                                <span className="ml-auto rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-semibold text-primary-700">
                                    {toTake.length} left
                                </span>
                            </h2>

                            {loading && medicines.length === 0 ? (
                                <ul className="space-y-3" aria-busy="true">
                                    {[0, 1, 2].map((i) => (
                                        <li key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
                                    ))}
                                </ul>
                            ) : toTake.length === 0 ? (
                                <div className="rounded-2xl bg-slate-50 px-6 py-10 text-center">
                                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white text-primary-500 shadow-sm">
                                        <Check size={28} strokeWidth={3} />
                                    </div>
                                    <p className="text-slate-600">
                                        {todays.length === 0
                                            ? 'No medicines are due today. Enjoy the break.'
                                            : 'All done! Every dose for today is logged.'}
                                    </p>
                                </div>
                            ) : (
                                PERIODS.map((period) => {
                                    const items = grouped[period.id];
                                    if (items.length === 0) return null;
                                    const PeriodIcon = period.icon;

                                    return (
                                        <div key={period.id}>
                                            <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                <PeriodIcon size={16} className="text-primary-500" />
                                                {period.label}
                                                <span className="h-px flex-1 bg-slate-200/80" />
                                            </h3>

                                            <ul className="space-y-3">
                                                {items.map((medicine) => {
                                                    const overdue = medicine.time < nowTime;
                                                    const isNext = nextUpcoming?.id === medicine.id;
                                                    const busy = busyId === medicine.id;

                                                    return (
                                                        <li
                                                            key={medicine.id}
                                                            className={`relative overflow-hidden rounded-2xl border bg-white p-4 pl-6 shadow-sm transition-all sm:p-5 sm:pl-7 ${
                                                                isNext
                                                                    ? 'border-primary-200 shadow-md shadow-primary-500/10 ring-1 ring-primary-100'
                                                                    : 'border-slate-100 hover:shadow-md'
                                                            }`}
                                                        >
                                                            <span
                                                                aria-hidden="true"
                                                                className={`absolute inset-y-0 left-0 w-1.5 ${
                                                                    overdue ? 'bg-amber-400' : 'bg-primary-400'
                                                                }`}
                                                            />
                                                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openDetails(medicine.id)}
                                                                    aria-label={`View details for ${medicine.name}`}
                                                                    className="flex min-w-0 flex-1 items-center gap-4 rounded-xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                                                                >
                                                                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 text-white shadow-sm">
                                                                        <Pill size={24} />
                                                                    </span>
                                                                    <span className="min-w-0">
                                                                        <span className="flex items-center gap-2">
                                                                            <span className="block truncate text-base font-semibold text-slate-800 sm:text-lg">
                                                                                {medicine.name}
                                                                            </span>
                                                                            {isNext && (
                                                                                <span className="shrink-0 rounded-full bg-primary-100 px-2 py-0.5 text-[11px] font-semibold text-primary-700">
                                                                                    Next up
                                                                                </span>
                                                                            )}
                                                                        </span>
                                                                        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-500">
                                                                            <span className={`flex items-center gap-1 ${overdue ? 'font-medium text-amber-600' : ''}`}>
                                                                                <Clock size={14} />
                                                                                {formatTime(medicine.time)}
                                                                                {overdue && ' - Overdue'}
                                                                            </span>
                                                                            <span aria-hidden="true">&bull;</span>
                                                                            <span className="truncate">{medicine.dosage}</span>
                                                                        </span>
                                                                    </span>
                                                                </button>

                                                                <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                                                                    <button
                                                                        type="button"
                                                                        disabled={busy}
                                                                        onClick={() => handleLog(medicine.id, 'TAKEN')}
                                                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-primary-600/20 transition-all hover:bg-primary-700 active:scale-[0.98] disabled:opacity-60"
                                                                    >
                                                                        <Check size={16} />
                                                                        Taken
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        disabled={busy}
                                                                        onClick={() => handleLog(medicine.id, 'SKIPPED')}
                                                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
                                                                    >
                                                                        <X size={16} />
                                                                        Skip
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </div>
                                    );
                                })
                            )}
                        </section>

                        {/* Right column: Skipped on top, Taken below */}
                        <div className="grid content-start gap-6 lg:grid-cols-2 xl:grid-cols-1">
                            <DoseList
                                title="Skipped"
                                icon={X}
                                tint="bg-red-100 text-red-600"
                                items={skipped}
                                emptyText="Nothing skipped today. Keep it up!"
                                onOpen={openDetails}
                            />
                            <DoseList
                                title="Taken"
                                icon={Check}
                                tint="bg-green-100 text-green-600"
                                items={taken}
                                emptyText="Nothing taken yet today."
                                onOpen={openDetails}
                            />
                        </div>
                    </div>
                </>
            )}

            {selectedMedicine && (
                <MedicineDetailsModal
                    medicine={selectedMedicine}
                    status={statusOf(selectedMedicine.id)}
                    onClose={() => setSelectedId(null)}
                    onEdit={onEdit}
                    onAction={logAction}
                    onDelete={deleteMedicine}
                />
            )}
        </div>
    );
}