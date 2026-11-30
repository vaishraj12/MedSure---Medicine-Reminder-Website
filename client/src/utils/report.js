import { toDateStr } from './dateUtils';

const nextDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);

// One row per scheduled dose between two dates (never in the future)
export function buildRows(from, to, getMedicinesForDate, logs, todayStr = toDateStr(new Date())) {
    const byDose = new Map(logs.map((l) => [`${l.medicineId}|${l.scheduledDate}`, l]));
    const rows = [];
    for (let d = new Date(from); d <= to; d = nextDay(d)) {
        const date = toDateStr(d);
        if (date > todayStr) break;
        const meds = [...getMedicinesForDate(d)].sort((a, b) => a.time.localeCompare(b.time));
        for (const m of meds) {
            const log = byDose.get(`${m.id}|${date}`);
            rows.push({
                date,
                time: m.time,
                medicine: m.name,
                dose: m.dosage,
                status: log ? (log.status === 'TAKEN' ? 'Taken' : 'Skipped') : date < todayStr ? 'Missed' : 'Pending',
                loggedAt: log ? log.timestamp : null,
            });
        }
    }
    return rows;
}

// Adherence = taken / (taken + skipped + missed). Pending doses (today) are not counted.
export function summarize(rows) {
    const s = { total: rows.length, taken: 0, skipped: 0, missed: 0, pending: 0, percent: null };
    rows.forEach((r) => {
        s[r.status.toLowerCase()] += 1;
    });
    const counted = s.taken + s.skipped + s.missed;
    s.percent = counted ? Math.round((s.taken / counted) * 100) : null;
    return s;
}

export function monthlySummary(rows) {
    const byMonth = new Map();
    rows.forEach((r) => {
        const key = r.date.slice(0, 7);
        byMonth.set(key, [...(byMonth.get(key) || []), r]);
    });
    return [...byMonth.entries()].map(([month, list]) => ({ month, ...summarize(list) }));
}

const pad = (n) => String(n).padStart(2, '0');
export const formatLoggedCsv = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    return `${toDateStr(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const formatLoggedPretty = (iso) =>
    iso
        ? new Date(iso).toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
          })
        : '-';

// Medicine names are typed by users, so cells that start with = + - @ could run as formulas in Excel.
// Prefixing a quote stops that ("CSV injection").
const cell = (value) => {
    let s = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
};

export function toCsv(rows) {
    const header = ['Date', 'Scheduled time', 'Medicine', 'Dose', 'Status', 'Logged at'];
    const lines = [header, ...rows.map((r) => [r.date, r.time, r.medicine, r.dose, r.status, formatLoggedCsv(r.loggedAt)])];
    return '\uFEFF' + lines.map((l) => l.map(cell).join(',')).join('\r\n'); // BOM so Excel reads UTF-8
}

export function downloadFile(filename, content, type = 'text/csv;charset=utf-8') {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}