const pad = (n) => String(n).padStart(2, '0');

// Local calendar date as "YYYY-MM-DD" (toISOString() uses UTC and can give the wrong day)
export const toDateStr = (date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const getTodayDateString = () => toDateStr(new Date());

// "2026-11-29" -> local-midnight Date (new Date("2026-11-29") would be UTC midnight)
export const parseDate = (value) => {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const [y, m, d] = value.split('-').map(Number);
        return new Date(y, m - 1, d);
    }
    return new Date(value);
};

export const formatDate = (value) =>
    parseDate(value).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

export const formatTime = (timeString) => {
    if (!timeString) return '';
    const [hours, minutes] = timeString.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

export const getDayOfWeek = (date) => date.toLocaleDateString('en-US', { weekday: 'long' });

const FREQUENCIES = {
    daily: { label: 'Every day', everyDays: 1 },
    every_other_day: { label: 'Every other day', everyDays: 2 },
    weekly: { label: 'Every week', everyDays: 7 },
    every_2_weeks: { label: 'Every 2 weeks', everyDays: 14 },
};
export const FREQUENCY_OPTIONS = Object.keys(FREQUENCIES);
export const frequencyLabel = (f) => FREQUENCIES[f]?.label || f;
export const frequencyEveryDays = (f) => FREQUENCIES[f]?.everyDays ?? 1;