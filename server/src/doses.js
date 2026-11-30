// Allowed dose units and a sanity limit for each (these catch typos like "1000 tablets";
// they are not medical limits). Keep in sync with the database CHECK and client/src/utils/validation.js.
export const DOSE_UNITS = {
  tablet: 20,
  capsule: 20,
  mg: 5000,
  mcg: 5000,
  g: 20,
  ml: 500,
  iu: 100000,
  drop: 50,
  puff: 20,
  sachet: 10,
};

const COUNTABLE = new Set(['tablet', 'capsule', 'drop', 'puff', 'sachet']);
const SHORT = { mg: 'mg', mcg: 'mcg', g: 'g', ml: 'mL', iu: 'IU' };

// Returns '' when valid, otherwise a message
export function validateDose(amount, unit) {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    return 'The dose must be a number greater than 0.';
  }
  if (typeof unit !== 'string' || !Object.hasOwn(DOSE_UNITS, unit)) return 'Choose a valid dose unit.';
  if (Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-6) return 'Use at most 2 decimal places in the dose.';
  if (amount > DOSE_UNITS[unit]) {
    return `That dose is too high for ${unit} (maximum accepted: ${DOSE_UNITS[unit]}). Please check it.`;
  }
  return '';
}

// 1 + 'tablet' -> "1 tablet", 2 + 'tablet' -> "2 tablets", 500 + 'mg' -> "500 mg"
export function formatDose(amount, unit) {
  const n = Number(amount);
  const text = Number.isInteger(n) ? String(n) : String(parseFloat(n.toFixed(2)));
  return COUNTABLE.has(unit) ? `${text} ${unit}${n === 1 ? '' : 's'}` : `${text} ${SHORT[unit] ?? unit}`;
}