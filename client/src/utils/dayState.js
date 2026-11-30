import { toDateStr } from './dateUtils';

// Returns 'none' | 'upcoming' | 'complete' | 'missed' | 'pending'
export function getDayState(date, getMedicinesForDate, logs, todayStr = toDateStr(new Date())) {
    const dateStr = toDateStr(date);
    const scheduled = getMedicinesForDate(date);
    if (scheduled.length === 0) return 'none';
    if (dateStr > todayStr) return 'upcoming';

    let taken = 0;
    let skipped = 0;
    scheduled.forEach((m) => {
        const status = logs.find((l) => l.medicineId === m.id && l.scheduledDate === dateStr)?.status;
        if (status === 'TAKEN') taken += 1;
        if (status === 'SKIPPED') skipped += 1;
    });
    const unlogged = scheduled.length - taken - skipped;

    if (taken === scheduled.length) return 'complete';
    if (skipped > 0 || (dateStr < todayStr && unlogged > 0)) return 'missed';
    return 'pending'; // today, doses still left
}