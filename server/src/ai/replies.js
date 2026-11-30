export const FREQ = {
  daily: 'every day',
  every_other_day: 'every other day',
  weekly: 'every week',
  every_2_weeks: 'every 2 weeks',
};
// Small status icons are kept because they carry information. Swap them for words if you prefer.
const ICON = { taken: '✅', skipped: '⏭️', overdue: '⚠️', upcoming: '⏰', scheduled: '🗓️', missed: '❌' };
const WORD = {
  taken: 'taken',
  skipped: 'skipped',
  overdue: 'overdue',
  upcoming: 'coming up',
  scheduled: 'scheduled',
  missed: 'missed',
};

export const fmt12 = (t) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const joinNames = (names) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

const partOfDay = (time) => {
  const h = Number(time.slice(0, 2));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

export const greeting = ({ firstName, time }) =>
  `${partOfDay(time)}, ${firstName}. I'm Medi, your MedSure assistant. I can check your schedule, log a dose, or add a medicine. How can I help?`;

export const thanks = ({ firstName }) => `You're welcome, ${firstName}. Let me know if you need anything else.`;

export const unsupported = ({ firstName }) =>
  `I'm not sure how to help with that, ${firstName}. I can check your schedule, summarise your week, log a dose, or help you add a medicine.`;

export const needDetails = ({ firstName }) =>
  `Of course, ${firstName}. Tell me the medicine and when to take it, for example: "add Vitamin C 1 tablet daily at 9 am". You can also use the + button to fill in a form.`;

/* ---------- safety: fixed answers, never generated ---------- */

export const medical = ({ firstName }, names) =>
  `I can't give medical advice about ${names.length ? joinNames(names) : 'medicines'}, ${firstName}. Whether to take it with food, or alongside other medicines, depends on the specific product and your health, so please check the label or ask your pharmacist or doctor. I can help with your schedule, for example by changing a reminder time.`;

export const urgent = ({ firstName }) =>
  `This could be urgent, ${firstName}. Please call your local emergency number (112 in India) or get medical help right away. If you may have taken too much of a medicine, don't wait for symptoms to appear.`;

export const crisis = ({ firstName }) =>
  `I'm sorry you're going through this, ${firstName}, and I'm glad you said something. I can't help with this the way you deserve, but you don't have to handle it alone. If you are in immediate danger, please call 112 now. Otherwise, please contact a local crisis helpline or someone you trust today.`;

/* ---------- adding medicines ---------- */

export const proposal = ({ firstName }, p, ambiguous = false) => {
  const base =
    p.doseAmount === ''
      ? `I've prepared ${p.name} for you, ${firstName}. Please enter the dose below, then tap "Add medicine".`
      : `Here's what I understood, ${firstName}. Please check the details and tap "Add medicine" to confirm.`;
  const note = ambiguous
    ? `\n\nYou said "biweekly", which can mean every 2 weeks or twice a week. I chose every 2 weeks. Please change it below if you meant something else.`
    : '';
  return base + note;
};

export const duplicate = ({ firstName }, med) =>
  `You already have ${med.name} on your list, ${firstName} (${med.dosage}, ${FREQ[med.frequency]} at ${fmt12(med.time)}). To change it, open it on the dashboard and tap Edit.`;

/* ---------- schedule and status ---------- */

export function schedule(ctx, day, doses) {
  const isToday = day.date === ctx.date;
  if (doses.length === 0) {
    return isToday
      ? `Nothing is scheduled for today, ${ctx.firstName}.`
      : `Nothing is scheduled for ${day.label}, ${ctx.firstName}.`;
  }
  const lines = doses.map((d) => `${ICON[d.status]} ${fmt12(d.time)} · ${d.name} (${d.dosage}) · ${WORD[d.status]}`);
  let closing = '';
  if (isToday) {
    const left = doses.filter((d) => d.status === 'upcoming' || d.status === 'overdue').length;
    closing = left === 0 ? '\n\nAll doses for today are logged.' : `\n\nYou have ${count(left, 'dose')} left today.`;
  }
  return `Here's your schedule for ${day.label}, ${ctx.firstName}:\n${lines.join('\n')}${closing}`;
}

// "Did I take Vitamin D?"
export function status({ firstName }, med, dose, day) {
  const when = day.label;
  if (!dose) return `${med.name} isn't scheduled for ${when}, ${firstName}.`;
  switch (dose.status) {
    case 'taken':
      return `Yes, ${med.name} is marked as taken for ${when}.`;
    case 'skipped':
      return `No, ${med.name} is marked as skipped for ${when}.`;
    case 'overdue':
      return `Not yet. ${med.name} was due at ${fmt12(dose.time)} and isn't marked yet. Say "I took ${med.name}" once you've taken it.`;
    case 'upcoming':
      return `Not yet. ${med.name} is due at ${fmt12(dose.time)}.`;
    case 'missed':
      return `No, ${med.name} was missed for ${when}.`;
    default:
      return `${med.name} is scheduled for ${when} at ${fmt12(dose.time)}.`;
  }
}

export function unknownMedicine({ firstName }, asked, meds) {
  const have = meds.length ? ` Your medicines: ${meds.map((m) => m.name).join(', ')}.` : '';
  return `I couldn't find "${asked}" in your list, ${firstName}.${have} To add it, say something like "add ${asked} 1 tablet daily at 9 am".`;
}

export const notScheduled = ({ firstName }, names, label) =>
  `${joinNames(names)} ${names.length === 1 ? "isn't" : "aren't"} scheduled for ${label}, ${firstName}.`;

export function list({ firstName }, meds) {
  if (meds.length === 0) {
    return `You haven't added any medicines yet, ${firstName}. Tap the + button, or tell me, for example: "add Vitamin C 1 tablet daily at 9 am".`;
  }
  const lines = meds.map((m) => `• ${m.name} · ${m.dosage}, ${FREQ[m.frequency]} at ${fmt12(m.time)}`);
  return `You have ${count(meds.length, 'medicine')}, ${firstName}:\n${lines.join('\n')}`;
}

export function adherence({ firstName }, a) {
  const counted = a.taken + a.skipped + a.missed;
  if (counted === 0) {
    return `There are no completed doses to review yet, ${firstName}. Once you start logging, I'll summarise how you're doing.`;
  }
  const extras = [];
  if (a.skipped) extras.push(`${a.skipped} skipped`);
  if (a.missed) extras.push(`${a.missed} missed`);
  const mood =
    a.adherencePercent >= 90
      ? 'Excellent consistency.'
      : a.adherencePercent >= 70
        ? "Good progress. A few more doses and you'll be on target."
        : 'Building a routine takes time. Reminders can help.';
  let text = `Over the last ${a.periodDays} days, you took ${a.taken} of ${counted} doses (${a.adherencePercent}%)`;
  if (extras.length) text += `, with ${extras.join(' and ')}`;
  text += `, ${firstName}.\n${mood}`;
  if (a.pendingToday) text += `\nYou still have ${count(a.pendingToday, 'dose')} left today.`;
  return text;
}

/* ---------- logging doses (the date is always stated) ---------- */

export const logged = (_ctx, names, state, label) =>
  state === 'taken'
    ? `Done. I've marked ${joinNames(names)} as taken for ${label}.`
    : `Noted. I've marked ${joinNames(names)} as skipped for ${label}.`;

export const already = (name, state, label) => `${name} is already marked as ${state} for ${label}.`;
export const futureTaken = ({ firstName }, label) =>
  `I can't mark a dose as taken for ${label} because it hasn't happened yet, ${firstName}. I can mark it as skipped instead.`;
export const nothingLeft = ({ firstName }, label) => `There are no doses left to mark for ${label}, ${firstName}.`;