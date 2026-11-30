import { toDateStr } from './dateUtils';
import { getDayState } from './dayState';

const nextDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
const doseMap = (logs) => new Map(logs.map((l) => [`${l.medicineId}|${l.scheduledDate}`, l.status]));

// Counts every scheduled dose from `from` to `to` (inclusive, never past today)
export function periodStats(from, to, getMedicinesForDate, logs, todayStr = toDateStr(new Date())) {
    const byDose = doseMap(logs);
    const s = { total: 0, taken: 0, skipped: 0, missed: 0, pending: 0, percent: 0 };

    for (let d = new Date(from); d <= to; d = nextDay(d)) {
        const dateStr = toDateStr(d);
        if (dateStr > todayStr) break;
        for (const m of getMedicinesForDate(d)) {
            s.total += 1;
            const status = byDose.get(`${m.id}|${dateStr}`);
            if (status === 'TAKEN') s.taken += 1;
            else if (status === 'SKIPPED') s.skipped += 1;
            else if (dateStr < todayStr) s.missed += 1;
            else s.pending += 1;
        }
    }
    s.percent = s.total ? Math.round((s.taken / s.total) * 100) : 0;
    return s;
}

export function perMedicineStats(from, to, medicines, getMedicinesForDate, logs, todayStr = toDateStr(new Date())) {
    const byDose = doseMap(logs);
    const rows = new Map(medicines.map((m) => [m.id, { id: m.id, name: m.name, total: 0, taken: 0 }]));

    for (let d = new Date(from); d <= to; d = nextDay(d)) {
        const dateStr = toDateStr(d);
        if (dateStr > todayStr) break;
        for (const m of getMedicinesForDate(d)) {
            const row = rows.get(m.id);
            if (!row) continue;
            row.total += 1;
            if (byDose.get(`${m.id}|${dateStr}`) === 'TAKEN') row.taken += 1;
        }
    }
    return [...rows.values()].map((r) => ({
        ...r,
        percent: r.total ? Math.round((r.taken / r.total) * 100) : 0,
    }));
}

// Streak = consecutive days where every dose was taken. Days with nothing scheduled don't break it.
export function streaks(getMedicinesForDate, logs, todayStr = toDateStr(new Date()), lookback = 90) {
    const now = new Date();
    const states = Array.from({ length: lookback }, (_, i) =>
        getDayState(
            new Date(now.getFullYear(), now.getMonth(), now.getDate() - (lookback - 1 - i)),
            getMedicinesForDate,
            logs,
            todayStr
        )
    );

    let best = 0;
    let run = 0;
    for (const s of states) {
        if (s === 'complete') {
            run += 1;
            best = Math.max(best, run);
        } else if (s === 'missed') run = 0;
    }

    let current = 0;
    for (let i = states.length - 1; i >= 0; i--) {
        if (states[i] === 'complete') current += 1;
        else if (states[i] === 'missed') break;
    }
    return { current, best };
}