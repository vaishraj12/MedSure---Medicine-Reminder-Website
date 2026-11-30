import { useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Pill } from 'lucide-react';
import { useMedicines } from '../context/MedicineContext';
import { formatTime, toDateStr } from '../utils/dateUtils';
import { getDayState } from '../utils/dayState';
import AddButton from './AddButton';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const CELL = {
    complete: 'bg-green-100 text-green-800 hover:bg-green-200',
    missed: 'bg-red-100 text-red-800 hover:bg-red-200',
    pending: 'bg-amber-100 text-amber-800 hover:bg-amber-200',
    upcoming: 'bg-primary-50 text-primary-800 hover:bg-primary-100',
    none: 'bg-slate-50 text-slate-600 hover:bg-slate-100',
};
const DOT = { complete: 'bg-green-500', missed: 'bg-red-500', pending: 'bg-amber-500', upcoming: 'bg-primary-400' };
const STATE_LABELS = {
    complete: 'all doses taken',
    missed: 'missed or skipped doses',
    pending: 'doses still pending',
    upcoming: 'doses scheduled',
};
const LEGEND = [
    ['All taken', 'bg-green-200'],
    ['Missed or skipped', 'bg-red-200'],
    ['Pending today', 'bg-amber-200'],
    ['Scheduled', 'bg-primary-100'],
];
const BADGES = {
    TAKEN: { label: 'Taken', cls: 'bg-green-100 text-green-700', bar: 'bg-green-400' },
    SKIPPED: { label: 'Skipped', cls: 'bg-red-100 text-red-700', bar: 'bg-red-400' },
    MISSED: { label: 'Missed', cls: 'bg-red-100 text-red-700', bar: 'bg-red-400' },
    PENDING: { label: 'Pending', cls: 'bg-amber-100 text-amber-700', bar: 'bg-amber-400' },
    SCHEDULED: { label: 'Scheduled', cls: 'bg-primary-100 text-primary-700', bar: 'bg-primary-300' },
};

// Small calendar for the right-hand column
function MiniMonth({ monthDate, label, stateOf, todayStr, selectedStr, onPickMonth, onPickDay }) {
    const y = monthDate.getFullYear();
    const m = monthDate.getMonth();
    const cells = [
        ...Array(new Date(y, m, 1).getDay()).fill(null),
        ...Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => i + 1),
    ];

    return (
        <section className="rounded-2xl border border-slate-100 bg-white/90 p-3 shadow-sm backdrop-blur">
            <button
                type="button"
                onClick={onPickMonth}
                className="mb-2 flex w-full items-center justify-between gap-2 rounded-lg px-1 py-0.5 text-left transition-colors hover:bg-slate-50"
            >
                <span className="text-sm font-bold text-slate-800">
                    {monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </span>
                <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-semibold text-primary-600">{label}</span>
            </button>

            <div className="grid grid-cols-7 gap-1 text-center">
                {WEEKDAYS.map((d) => (
                    <span key={d} className="text-[10px] font-semibold text-slate-400">{d.charAt(0)}</span>
                ))}
                {cells.map((day, i) => {
                    if (!day) return <span key={`e${i}`} />;
                    const date = new Date(y, m, day);
                    const dateStr = toDateStr(date);
                    const isSelected = dateStr === selectedStr;
                    return (
                        <button
                            key={day}
                            type="button"
                            onClick={() => onPickDay(date)}
                            aria-label={date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                            className={`aspect-square rounded-md text-[11px] font-medium transition-colors ${
                                isSelected ? 'bg-primary-600 font-bold text-white' : CELL[stateOf(date)]
                            } ${dateStr === todayStr && !isSelected ? 'ring-1 ring-primary-500' : ''}`}
                        >
                            {day}
                        </button>
                    );
                })}
            </div>
        </section>
    );
}

export default function CalendarView({ onAdd }) {
    const { logs, getMedicinesForDate } = useMedicines();
    const today = new Date();
    const todayStr = toDateStr(today);

    const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
    const [selectedDate, setSelectedDate] = useState(today);

    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstWeekday = new Date(year, month, 1).getDay();
    const selectedStr = toDateStr(selectedDate);

    const stateOf = (date) => getDayState(date, getMedicinesForDate, logs, todayStr);
    const logFor = (medicineId, dateStr) =>
        logs.find((l) => l.medicineId === medicineId && l.scheduledDate === dateStr);

    const summary = { complete: 0, missed: 0, upcoming: 0 };
    for (let d = 1; d <= daysInMonth; d++) {
        const s = stateOf(new Date(year, month, d));
        if (s in summary) summary[s] += 1;
    }

    const minis = [
        { label: 'Previous', date: new Date(year, month - 1, 1) },
        { label: 'Next', date: new Date(year, month + 1, 1) },
        { label: 'Upcoming', date: new Date(year, month + 2, 1) },
    ];

    const goToToday = () => {
        const t = new Date();
        setViewDate(new Date(t.getFullYear(), t.getMonth(), 1));
        setSelectedDate(t);
    };

    const cells = [
        ...Array(firstWeekday).fill(null),
        ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];

    const selectedMedicines = [...getMedicinesForDate(selectedDate)].sort((a, b) =>
        a.time.localeCompare(b.time)
    );

    const statusFor = (medicine) => {
        const log = logFor(medicine.id, selectedStr);
        if (log) return log.status;
        if (selectedStr > todayStr) return 'SCHEDULED';
        if (selectedStr < todayStr) return 'MISSED';
        return 'PENDING';
    };

    return (
        <div className="space-y-6">
            <header className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="bg-gradient-to-r from-primary-600 to-indigo-500 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl">
                        Calendar
                    </h1>
                    <p className="mt-1 text-slate-500">Review your history and upcoming doses.</p>
                </div>
                <AddButton onClick={onAdd} />
            </header>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_17.5rem]">
                {/* Left: big calendar + selected day */}
                <div className="space-y-6">
                    <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white/95 shadow-sm">
                        <div className="relative overflow-hidden bg-gradient-to-r from-primary-600 via-primary-500 to-indigo-500 px-5 py-5 text-white sm:px-6">
                            <div aria-hidden="true" className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10" />
                            <div aria-hidden="true" className="absolute -bottom-12 left-1/2 h-28 w-28 rounded-full bg-white/10" />
                            <div className="relative flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="truncate text-xs font-semibold uppercase tracking-widest text-white/75">
                                        Today, {today.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                                    </p>
                                    <h2 className="mt-1 text-2xl font-bold sm:text-3xl">
                                        {viewDate.toLocaleDateString('en-US', { month: 'long' })}{' '}
                                        <span className="font-light text-white/80">{year}</span>
                                    </h2>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                    <button type="button" onClick={goToToday} className="rounded-full bg-white/20 px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-white/30">
                                        Today
                                    </button>
                                    <button type="button" onClick={() => setViewDate(new Date(year, month - 1, 1))} aria-label="Previous month" className="rounded-full bg-white/15 p-2 transition-colors hover:bg-white/25">
                                        <ChevronLeft size={20} />
                                    </button>
                                    <button type="button" onClick={() => setViewDate(new Date(year, month + 1, 1))} aria-label="Next month" className="rounded-full bg-white/15 p-2 transition-colors hover:bg-white/25">
                                        <ChevronRight size={20} />
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 sm:p-6">
                            <div className="mb-4 flex flex-wrap gap-2">
                                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                                    {summary.complete} perfect {summary.complete === 1 ? 'day' : 'days'}
                                </span>
                                <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                                    {summary.missed} missed {summary.missed === 1 ? 'day' : 'days'}
                                </span>
                                <span className="rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold text-primary-700">
                                    {summary.upcoming} upcoming
                                </span>
                            </div>

                            <div className="mb-2 grid grid-cols-7 gap-1.5 text-center sm:gap-2">
                                {WEEKDAYS.map((d, i) => (
                                    <div key={d} className={`text-xs font-bold uppercase tracking-wider ${i === 0 || i === 6 ? 'text-rose-400' : 'text-slate-400'}`}>
                                        {d}
                                    </div>
                                ))}
                            </div>

                            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                                {cells.map((day, index) => {
                                    if (!day) return <div key={`empty-${index}`} />;
                                    const date = new Date(year, month, day);
                                    const dateStr = toDateStr(date);
                                    const state = stateOf(date);
                                    const isSelected = dateStr === selectedStr;
                                    const isToday = dateStr === todayStr;

                                    return (
                                        <button
                                            key={day}
                                            type="button"
                                            onClick={() => setSelectedDate(date)}
                                            aria-pressed={isSelected}
                                            aria-label={`${date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}${state !== 'none' ? `, ${STATE_LABELS[state]}` : ''}`}
                                            className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:rounded-2xl ${
                                                isSelected
                                                    ? 'z-10 scale-105 bg-gradient-to-br from-primary-500 to-indigo-600 font-bold text-white shadow-lg shadow-primary-600/30'
                                                    : CELL[state]
                                            } ${isToday && !isSelected ? 'ring-2 ring-primary-500 ring-offset-1' : ''}`}
                                        >
                                            <span>{day}</span>
                                            {state !== 'none' && (
                                                <span className={`absolute bottom-1 h-1.5 w-1.5 rounded-full sm:bottom-1.5 ${isSelected ? 'bg-white' : DOT[state]}`} />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                                {LEGEND.map(([label, swatch]) => (
                                    <li key={label} className="flex items-center gap-1.5">
                                        <span className={`h-3 w-3 rounded ${swatch}`} />
                                        {label}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </section>

                    <section aria-label="Schedule for the selected day">
                        <div className="mb-3 flex items-end justify-between gap-3">
                            <h2 className="bg-gradient-to-r from-primary-600 to-indigo-500 bg-clip-text text-xl font-bold text-transparent">
                                {selectedStr === todayStr
                                    ? 'Today'
                                    : selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                            </h2>
                            <span className="text-sm text-slate-500">
                                {selectedMedicines.length} {selectedMedicines.length === 1 ? 'dose' : 'doses'}
                            </span>
                        </div>

                        {selectedMedicines.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 py-8 text-center">
                                <p className="text-sm text-slate-500">No medicines scheduled for this day.</p>
                            </div>
                        ) : (
                            <ul className="space-y-3">
                                {selectedMedicines.map((medicine) => {
                                    const status = statusFor(medicine);
                                    const badge = BADGES[status];
                                    return (
                                        <li key={medicine.id} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-slate-100 bg-white p-4 pl-6 shadow-sm">
                                            <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${badge.bar}`} />
                                            <div className="flex min-w-0 items-center gap-3">
                                                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${status === 'TAKEN' ? 'bg-green-100 text-green-600' : 'bg-primary-50 text-primary-600'}`}>
                                                    <Pill size={18} />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="truncate font-semibold text-slate-800">{medicine.name}</p>
                                                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                                                        <Clock size={12} />
                                                        {formatTime(medicine.time)}
                                                        <span aria-hidden="true">&bull;</span>
                                                        <span className="truncate">{medicine.dosage}</span>
                                                    </p>
                                                </div>
                                            </div>
                                            <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${badge.cls}`}>{badge.label}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>
                </div>

                {/* Right: small calendars (previous, next, upcoming) */}
                <aside aria-label="Other months" className="grid content-start gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-1">
                    {minis.map(({ label, date }) => (
                        <MiniMonth
                            key={label}
                            monthDate={date}
                            label={label}
                            stateOf={stateOf}
                            todayStr={todayStr}
                            selectedStr={selectedStr}
                            onPickMonth={() => setViewDate(new Date(date.getFullYear(), date.getMonth(), 1))}
                            onPickDay={(d) => {
                                setViewDate(new Date(d.getFullYear(), d.getMonth(), 1));
                                setSelectedDate(d);
                            }}
                        />
                    ))}
                </aside>
            </div>
        </div>
    );
}