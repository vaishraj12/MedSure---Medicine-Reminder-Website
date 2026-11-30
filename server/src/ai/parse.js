import { addDays } from '../schedule.js';
import { validateDose } from '../doses.js';

const isRealDate = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};

// "9:30 AM", "9 pm", "21:30", "9" -> "HH:MM" (or null)
export function normalizeTime(input) {
  const m = String(input ?? '')
    .trim()
    .toLowerCase()
    .replace(/\./g, '')
    .match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let hour = Number(m[1]);
  const minute = Number(m[2] ?? 0);
  const suffix = m[3];
  if (minute > 59) return null;
  if (suffix) {
    if (hour < 1 || hour > 12) return null;
    if (suffix === 'pm' && hour < 12) hour += 12;
    if (suffix === 'am' && hour === 12) hour = 0;
  } else if (hour > 23) {
    return null;
  }
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/* ---------- days ---------- */

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH_SRC =
  'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const ORD = '(?:st|nd|rd|th)?';
const DM_SRC = `\\d{1,2}${ORD}\\s*(?:of\\s+)?(?:${MONTH_SRC})(?:,?\\s*\\d{4})?`; // 1 dec, 1st of december 2026
const MD_SRC = `(?:${MONTH_SRC})\\.?\\s*\\d{1,2}${ORD}(?:,?\\s*\\d{4})?`; // dec 1, december 1st
const SLASH_SRC = '\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?'; // 1/12 (day first, as in India)

// Every way a day can be written. Shared with the other parsers.
export const DAY_TOKEN_SRC = [
  'day after tomorrow',
  'tomorrow',
  'yesterday',
  'today',
  'tonight',
  '\\d{4}-\\d{2}-\\d{2}',
  DM_SRC,
  MD_SRC,
  SLASH_SRC,
  WEEKDAYS.join('|'),
].join('|');

const weekdayOf = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

export const prettyDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
};

// day + month (0-11) + optional year -> { date, label } or null
function buildDate(day, month, yearStr, today) {
  const make = (y) => `${y}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  let year = yearStr ? (yearStr.length === 2 ? 2000 + Number(yearStr) : Number(yearStr)) : Number(today.slice(0, 4));
  let date = make(year);
  // "3 jan" said in December means next January, not 11 months ago
  if (!yearStr && isRealDate(date) && date < addDays(today, -180)) date = make(year + 1);
  return isRealDate(date) ? { date, label: prettyDate(date) } : null;
}

const monthIndex = (word) => MONTHS.indexOf(word.slice(0, 3).toLowerCase());

// "tomorrow", "1 dec", "dec 1st", "1/12", "2026-12-05", "friday"  ->  { date, label }  (or null)
export function parseDay(text, today) {
  const t = String(text).toLowerCase();
  if (/\bday after tomorrow\b/.test(t)) return { date: addDays(today, 2), label: 'the day after tomorrow' };
  if (/\btomorrow\b/.test(t)) return { date: addDays(today, 1), label: 'tomorrow' };
  if (/\byesterday\b/.test(t)) return { date: addDays(today, -1), label: 'yesterday' };
  if (/\b(today|tonight|this (morning|afternoon|evening))\b/.test(t)) return { date: today, label: 'today' };

  const iso = t.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (iso && isRealDate(iso[1])) return { date: iso[1], label: prettyDate(iso[1]) };

  let m = t.match(new RegExp(`\\b(\\d{1,2})${ORD}\\s*(?:of\\s+)?(${MONTH_SRC})\\b(?:,?\\s*(\\d{4}))?`));
  if (m) return buildDate(Number(m[1]), monthIndex(m[2]), m[3], today);

  m = t.match(new RegExp(`\\b(${MONTH_SRC})\\.?\\s*(\\d{1,2})${ORD}\\b(?:,?\\s*(\\d{4}))?`));
  if (m) return buildDate(Number(m[2]), monthIndex(m[1]), m[3], today);

  m = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (m) return buildDate(Number(m[1]), Number(m[2]) - 1, m[3], today);

  for (let i = 0; i < 7; i++) {
    if (new RegExp(`\\b${WEEKDAYS[i]}\\b`).test(t)) {
      const diff = (i - weekdayOf(today) + 7) % 7 || 7; // the next one, never today
      const date = addDays(today, diff);
      return { date, label: prettyDate(date) };
    }
  }
  return null;
}

/* ---------- medicine names ---------- */

// Which of the user's medicines does the text mention? (longest name wins: "Vitamin B12" beats "Vitamin B")
export function findMentioned(text, meds) {
  const t = text.toLowerCase();
  const hits = meds.filter((m) => t.includes(m.name.toLowerCase()));
  return hits.filter(
    (a) => !hits.some((b) => b !== a && b.name.length > a.name.length && b.name.toLowerCase().includes(a.name.toLowerCase()))
  );
}

/* ---------- "add a medicine" in plain English ---------- */

const UNIT_MAP = {
  tablet: 'tablet', tablets: 'tablet', tab: 'tablet', tabs: 'tablet', pill: 'tablet', pills: 'tablet',
  capsule: 'capsule', capsules: 'capsule', cap: 'capsule', caps: 'capsule',
  mg: 'mg', mcg: 'mcg', g: 'g', ml: 'ml', iu: 'iu',
  drop: 'drop', drops: 'drop', puff: 'puff', puffs: 'puff', sachet: 'sachet', sachets: 'sachet',
};
const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, half: 0.5 };

const DOSAGE_RE =
  /\b(\d+(?:\.\d+)?\s?(?:mg|mcg|g|ml|iu|tablets?|tabs?|capsules?|caps?|pills?|drops?|puffs?|sachets?)|(?:one|two|three|four|half)\s+(?:tablets?|capsules?|pills?))\b/i;
const TIME_AT_RE = /\bat\s+(\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?)/i;
const TIME_AMPM_RE = /\b(\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?))(?![a-z])/i;
const DAY_PHRASE_RE = new RegExp(
  `(?:\\b(?:starting|starts?|beginning|begin|from|on)\\b\\s+)*\\b(?:${DAY_TOKEN_SRC})\\b`,
  'i'
);

// "schedule Vitamin C 500 mg starting tomorrow every other day at 9:30 am"
//   -> { name, doseAmount, doseUnit, frequency, time, startDate, ambiguous }
// doseAmount is '' when no valid dose was given (the confirm card asks for it).
// Returns null when no name can be found.
export function parseAdd(text, today) {
  let s = ` ${text} `;
  s = s.replace(
    /^\s*(?:please\s+)?(?:(?:can|could|would)\s+you\s+)?(?:i\s+(?:want|need|would\s+like)\s+to\s+)?(?:add|schedule|create|set\s+up|remind\s+me\s+(?:to\s+take|about))\s+/i,
    ' '
  );
  s = s.replace(/^\s*(?:a|an|the|new)\s+/i, ' ').replace(/^\s*(?:medicine|medication|reminder|pill)\s+(?:called|named|for)?\s*/i, ' ');

  // take(): find a pattern, remove it from the text, return the match
  const take = (re) => {
    const m = s.match(re);
    if (m) s = s.replace(re, ' ');
    return m;
  };

  const timeMatch = take(TIME_AT_RE) || take(TIME_AMPM_RE);
  const time = timeMatch ? normalizeTime(timeMatch[1]) : null;

  const dayMatch = take(DAY_PHRASE_RE);
  const startDate = (dayMatch && parseDay(dayMatch[0], today)?.date) || today;

  let frequency = 'daily';
  let ambiguous = false;
  if (take(/\b(?:every\s+other\s+day|alternate\s+days?|every\s+(?:2|two)\s+days)\b/i)) frequency = 'every_other_day';
  else if (take(/\b(?:every\s+(?:2|two)\s+weeks|fortnightly|once\s+a\s+fortnight)\b/i)) frequency = 'every_2_weeks';
  else if (take(/\bbi-?weekly\b/i)) {
    frequency = 'every_2_weeks'; // "biweekly" is ambiguous, so we pick one and tell the user
    ambiguous = true;
  } else if (take(/\b(?:every\s+week|weekly|once\s+a\s+week|each\s+week)\b/i)) frequency = 'weekly';
  else take(/\b(?:every\s+(?:single\s+)?day|everyday|daily|once\s+a\s+day|each\s+day)\b/i);

  let doseAmount = '';
  let doseUnit = 'tablet';
  const doseMatch = take(DOSAGE_RE);
  if (doseMatch) {
    const m = doseMatch[1].toLowerCase().match(/^(\d+(?:\.\d+)?|one|two|three|four|half)\s*([a-z]+)$/);
    const unit = m && UNIT_MAP[m[2]];
    const amount = m && (NUMBER_WORDS[m[1]] ?? Number(m[1]));
    if (unit && !validateDose(amount, unit)) {
      doseAmount = amount;
      doseUnit = unit;
    }
  }

  const name = s
    .replace(/\b(?:starting|starts?|from|at|on|for|every|each|please|and|take|taking)\b/gi, ' ')
    .replace(/\b(?:medicine|medication|tablet|tablets|pill|pills|capsule|capsules)\b\s*$/i, ' ')
    .replace(/[^\p{L}\p{M}\p{N}\s().+'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\p{L}/gu, (c) => c.toUpperCase());

  if (!name || name.length > 100) return null;
  return { name, doseAmount, doseUnit, frequency, time: time || '09:00', startDate, ambiguous };
}