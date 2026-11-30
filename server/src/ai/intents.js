import { getMedicines, scheduleFor, adherence, setDose } from './queries.js';
import { findMentioned, parseAdd } from './parse.js';
import { classify, extractAskedName, rewriteFollowUp, GENERIC_RE } from './classify.js';
import * as R from './replies.js';

const todayOf = (ctx) => ({ date: ctx.date, label: 'today' });
const unresolved = (d) => d.status === 'upcoming' || d.status === 'overdue' || d.status === 'missed';

// "I took X", "skip X on 1 dec", "I took everything"
async function handleLog(text, state, day, ctx) {
  const target = day || todayOf(ctx);
  const meds = await getMedicines(ctx.userId);
  const doses = await scheduleFor(ctx.userId, target.date, ctx);

  let targets = findMentioned(text, meds);
  if (targets.length === 0 && /\b(all|everything|every)\b/i.test(text)) {
    const canSet = (d) => unresolved(d) || (state === 'skipped' && d.status === 'scheduled');
    targets = meds.filter((m) => doses.some((d) => d.id === m.id && canSet(d)));
    if (targets.length === 0) return { reply: R.nothingLeft(ctx, target.label) };
  }
  if (targets.length === 0) return null; // can't tell which medicine: let the AI answer
  if (state === 'taken' && target.date > ctx.date) return { reply: R.futureTaken(ctx, target.label) };

  const changed = [];
  const notes = [];
  for (const med of targets) {
    const dose = doses.find((d) => d.id === med.id);
    if (!dose) notes.push(R.notScheduled(ctx, [med.name], target.label));
    else if (dose.status === state) notes.push(R.already(med.name, state, target.label));
    else {
      await setDose(med.id, target.date, state);
      changed.push(med.name);
    }
  }
  const parts = [];
  if (changed.length) parts.push(R.logged(ctx, changed, state, target.label));
  parts.push(...notes);
  return { reply: parts.join('\n'), refresh: changed.length > 0 };
}

// "Did I take Vitamin D?"
async function handleStatus(text, day, ctx) {
  const target = day || todayOf(ctx);
  const meds = await getMedicines(ctx.userId);
  const doses = await scheduleFor(ctx.userId, target.date, ctx);
  const mentioned = findMentioned(text, meds);

  if (mentioned.length) {
    return { reply: mentioned.map((m) => R.status(ctx, m, doses.find((d) => d.id === m.id), target)).join('\n') };
  }
  if (GENERIC_RE.test(text)) return { reply: R.schedule(ctx, target, doses) };

  const asked = extractAskedName(text);
  if (asked) return { reply: R.unknownMedicine(ctx, asked, meds) };
  return null;
}

// Answers requests we can handle with plain code and SQL: instant, exact, free.
// Returns { reply, proposal?, refresh? } or null (= hand over to the AI).
export async function handleInstant(raw, ctx, history = []) {
  const text = rewriteFollowUp(raw, history) || raw.trim();
  const c = classify(text, ctx.date);

  switch (c.type) {
    case 'greeting':
      return { reply: R.greeting(ctx) };
    case 'thanks':
      return { reply: R.thanks(ctx) };
    case 'name':
      return { reply: `Your name is ${ctx.firstName}.` };

    case 'crisis':
      return { reply: R.crisis(ctx) };
    case 'urgent':
      return { reply: R.urgent(ctx) };
    case 'medical': {
      const meds = await getMedicines(ctx.userId);
      return { reply: R.medical(ctx, findMentioned(text, meds).map((m) => m.name)) };
    }

    case 'add': {
      const parsed = parseAdd(text, ctx.date);
      if (!parsed) return { reply: R.needDetails(ctx) };
      const { ambiguous, ...proposal } = parsed;
      const meds = await getMedicines(ctx.userId);
      const dup = meds.find((m) => m.name.toLowerCase() === proposal.name.toLowerCase());
      if (dup) return { reply: R.duplicate(ctx, dup) };
      return { reply: R.proposal(ctx, proposal, ambiguous), proposal };
    }

    case 'status':
      return handleStatus(text, c.day, ctx);
    case 'log':
      return handleLog(text, c.status, c.day, ctx);

    case 'schedule': {
      const target = c.day || todayOf(ctx);
      return { reply: R.schedule(ctx, target, await scheduleFor(ctx.userId, target.date, ctx)) };
    }
    case 'list':
      return { reply: R.list(ctx, await getMedicines(ctx.userId)) };
    case 'adherence':
      return { reply: R.adherence(ctx, await adherence(ctx.userId, c.days, ctx)) };

    default:
      return null;
  }
}