// Allowed dose units and a sanity limit for each (these catch typos like "1000 tablets";
// they are not medical limits). Keep in sync with server/src/doses.js and the database CHECK.
export const DOSE_UNITS = [
    { value: 'tablet', label: 'tablet(s)', max: 20 },
    { value: 'capsule', label: 'capsule(s)', max: 20 },
    { value: 'mg', label: 'mg', max: 5000 },
    { value: 'mcg', label: 'mcg', max: 5000 },
    { value: 'g', label: 'g', max: 20 },
    { value: 'ml', label: 'mL', max: 500 },
    { value: 'iu', label: 'IU', max: 100000 },
    { value: 'drop', label: 'drop(s)', max: 50 },
    { value: 'puff', label: 'puff(s)', max: 20 },
    { value: 'sachet', label: 'sachet(s)', max: 10 },
];

const BY_UNIT = Object.fromEntries(DOSE_UNITS.map((u) => [u.value, u]));
export const doseMax = (unit) => BY_UNIT[unit]?.max ?? 0;

const COUNTABLE = new Set(['tablet', 'capsule', 'drop', 'puff', 'sachet']);
const SHORT = { mg: 'mg', mcg: 'mcg', g: 'g', ml: 'mL', iu: 'IU' };

export const formatDose = (amount, unit) => {
    const n = Number(amount);
    const text = Number.isInteger(n) ? String(n) : String(parseFloat(n.toFixed(2)));
    return COUNTABLE.has(unit) ? `${text} ${unit}${n === 1 ? '' : 's'}` : `${text} ${SHORT[unit] ?? unit}`;
};

// Returns '' when valid, otherwise a message
export function validateDose(amount, unit) {
    const n = Number(amount);
    if (amount === '' || amount == null || !Number.isFinite(n) || n <= 0) return 'Enter a dose greater than 0.';
    if (!BY_UNIT[unit]) return 'Choose a unit.';
    if (Math.abs(n * 100 - Math.round(n * 100)) > 1e-6) return 'Use at most 2 decimal places.';
    if (n > BY_UNIT[unit].max) {
        return `That dose is too high for ${BY_UNIT[unit].label} (maximum accepted: ${BY_UNIT[unit].max}). Please check it.`;
    }
    return '';
}

const NAME_RE = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ()+.,'&/-]{0,99}$/u;
export function validateName(name) {
    return NAME_RE.test(name.trim().replace(/\s+/g, ' '))
        ? ''
        : "Name must be 1 to 100 characters: letters, numbers, spaces and - ( ) + . , ' & /";
}