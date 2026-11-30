// Which medicines are due on a given day.
// Dates are plain "YYYY-MM-DD" strings and days are counted with UTC math,
// so the server's own timezone can never change the answer.
const dayNumber = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};

export const addDays = (dateStr, n) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

const EVERY_DAYS = { daily: 1, every_other_day: 2, weekly: 7, every_2_weeks: 14 };

export function isDue(medicine, dateStr) {
  if (medicine.start_date > dateStr) return false;
  const diff = dayNumber(dateStr) - dayNumber(medicine.start_date);
  return diff % (EVERY_DAYS[medicine.frequency] ?? 1) === 0;
}