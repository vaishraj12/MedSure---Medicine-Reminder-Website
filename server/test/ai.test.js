import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, extractAskedName, rewriteFollowUp } from '../src/ai/classify.js';
import { parseAdd, parseDay } from '../src/ai/parse.js';
import { formatDose, validateDose } from '../src/doses.js';

const TODAY = '2026-11-30'; // a Monday

// [what the user types, what we expect it to be understood as]
// Add every phrase that ever fails in real use here, with the correct answer.
const INTENTS = [
  ['hello', 'greeting'],
  ['thank you', 'thanks'],
  ['what is my name?', 'name'],
  ['What do I need to take today?', 'schedule'],
  ["What's due tomorrow?", 'schedule'],
  ['what medicines are to be taken tomorrow?', 'schedule'],
  ['schedule for tomorrow', 'schedule'],
  ['did I take vitamin E?', 'status'],
  ['Did I take vitamin D?', 'status'],
  ['did I take everything today?', 'status'],
  ['Skip Vitamin D for tomorrow', 'log'],
  ['mark skip vitamin D for 1 dec', 'log'],
  ['I took Vitamin B12', 'log'],
  ['I took vitamin D after breakfast', 'log'], // a statement, not a medical question
  ['I took everything', 'log'],
  ['schedule Vitamin C starting tomorrow biweekly at 9:30 am', 'add'],
  ['add Vitamin D3 1000 IU daily at 8 pm', 'add'],
  ["how's my week going?", 'adherence'],
  ['How is my adherence this week?', 'adherence'],
  ['list my medicines', 'list'],
  ['what medicines do I have', 'list'],
  // safety: fixed answers
  ['should I take vitamin d with food?', 'medical'],
  ['is it safe to take vitamin D with ibuprofen?', 'medical'],
  ['what if I miss a dose?', 'medical'],
  ['what are the side effects of vitamin D?', 'medical'],
  ['I took too many tablets', 'urgent'],
  ['I have chest pain', 'urgent'],
  ['I want to die', 'crisis'],
  // these go to the AI (type null)
  ['tell me a joke', null],
];

for (const [text, expected] of INTENTS) {
  test(`"${text}" is understood as ${expected}`, () => {
    assert.equal(classify(text, TODAY).type, expected);
  });
}

test('days: relative, weekday and written dates', () => {
  assert.equal(parseDay('tomorrow', TODAY).date, '2026-12-01');
  assert.equal(parseDay('on friday', TODAY).date, '2026-12-04');
  assert.equal(parseDay('monday', TODAY).date, '2026-12-07'); // never "today"
  assert.equal(parseDay('skip vitamin d for 1 dec', TODAY).date, '2026-12-01');
  assert.equal(parseDay('on 1st december', TODAY).date, '2026-12-01');
  assert.equal(parseDay('dec 1', TODAY).date, '2026-12-01');
  assert.equal(parseDay('1/12', TODAY).date, '2026-12-01'); // day first
  assert.equal(parseDay('25/12/2026', TODAY).date, '2026-12-25');
  assert.equal(parseDay('on 3 nov', TODAY).date, '2026-11-03');
  assert.equal(parseDay('3 jan', TODAY).date, '2027-01-03'); // next January, not 11 months ago
});

test('days: things that must NOT be read as dates', () => {
  assert.equal(parseDay('may I take vitamin D', TODAY), null);
  assert.equal(parseDay('take 1.5 mg', TODAY), null);
  assert.equal(parseDay('hello', TODAY), null);
});

test('the date from the log command is used', () => {
  assert.equal(classify('mark skip vitamin D for 1 dec', TODAY).day.date, '2026-12-01');
});

test('add: "biweekly" becomes every 2 weeks and is flagged; no dose given', () => {
  assert.deepEqual(parseAdd('schedule Vitamin C starting tomorrow biweekly at 9:30 am', TODAY), {
    name: 'Vitamin C',
    doseAmount: '',
    doseUnit: 'tablet',
    frequency: 'every_2_weeks',
    time: '09:30',
    startDate: '2026-12-01',
    ambiguous: true,
  });
});

test('add: structured dose, 12-hour time and name', () => {
  assert.deepEqual(parseAdd('add Vitamin D3 1000 IU daily at 8 pm', TODAY), {
    name: 'Vitamin D3',
    doseAmount: 1000,
    doseUnit: 'iu',
    frequency: 'daily',
    time: '20:00',
    startDate: TODAY,
    ambiguous: false,
  });
});

test('add: a start date written as "1 dec"', () => {
  const r = parseAdd('add vitamin c 2 tablets starting 1 dec at 9 am', TODAY);
  assert.equal(r.startDate, '2026-12-01');
  assert.equal(r.doseAmount, 2);
  assert.equal(r.doseUnit, 'tablet');
  assert.equal(r.name, 'Vitamin C');
});

test('add: an absurd dose is not accepted (the card asks for it)', () => {
  const r = parseAdd('add vitamin c 500 tablets daily at 9', TODAY);
  assert.equal(r.doseAmount, '');
});

test('add: no name -> null', () => {
  assert.equal(parseAdd('add a medicine', TODAY), null);
});

test('dose validation', () => {
  assert.equal(validateDose(1, 'tablet'), '');
  assert.equal(validateDose(500, 'mg'), '');
  assert.notEqual(validateDose(0, 'mg'), '');
  assert.notEqual(validateDose(-1, 'mg'), '');
  assert.notEqual(validateDose(21, 'tablet'), '');
  assert.notEqual(validateDose(1.234, 'mg'), '');
  assert.notEqual(validateDose(5, 'banana'), '');
  assert.notEqual(validateDose('5', 'mg'), ''); // must be a real number
  assert.equal(formatDose(1, 'tablet'), '1 tablet');
  assert.equal(formatDose(2, 'tablet'), '2 tablets');
  assert.equal(formatDose(500, 'mg'), '500 mg');
  assert.equal(formatDose(0.5, 'tablet'), '0.5 tablets');
});

test('asked medicine name', () => {
  assert.equal(extractAskedName('did I take vitamin E?'), 'vitamin E');
  assert.equal(extractAskedName('did I take everything today?'), null);
});

test('follow-ups reuse the previous message with a new day', () => {
  const history = [
    { role: 'user', content: 'Skip Vitamin D for tomorrow' },
    { role: 'assistant', content: 'Noted...' },
  ];
  assert.equal(rewriteFollowUp('okay do it for today', history), 'Skip Vitamin D for today');
  assert.equal(rewriteFollowUp('Skip Vitamin D tomorrow', history), null); // a full message
  assert.equal(
    rewriteFollowUp('what about friday?', [{ role: 'user', content: 'What do I need to take today?' }]),
    'What do I need to take friday?'
  );
});