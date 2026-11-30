import { parseDay, DAY_TOKEN_SRC } from './parse.js';

const GREETING_RE =
  /^(hi+|hello+|hey+|hiya|namaste|good\s+(morning|afternoon|evening))(\s+(medi|there))?[\s!.,?]*$/i;
const THANKS_RE = /^(thanks?|thank\s*you|thx|ty)(\s+(so much|a lot|medi))?[\s!.,?]*$/i;
const NAME_RE = /\b(what('?s| is) my name|who am i)\b/i;

// Safety first: these are answered with fixed text, never by the AI
const CRISIS_RE = /\b(suicid\w*|kill myself|want to die|end my life|hurt myself|self[- ]?harm)\b/i;
const URGENT_RE =
  /\b(chest pain|can'?t breathe|cannot breathe|trouble breathing|difficulty breathing|short(?:ness)? of breath|allergic reaction|anaphyla\w*|swelling (?:of|in) (?:the )?(?:face|lips|tongue|throat)|passed out|fainted|unconscious|seizure|overdosed|(?:took|taken) too (?:many|much))\b/i;
const MEDICAL_ALWAYS_RE =
  /\b(side[- ]?effects?|interact(?:s|ion|ions)?|overdose|double(?:\s+up)?\s+(?:on\s+)?(?:the\s+|my\s+)?dose|extra dose|pregnan\w*|breast\s?feeding|contraindicat\w*|withdrawal|miss(?:ed)?\s+a\s+dose)\b/i;
const MEDICAL_Q_RE =
  /\b(?:with|without|before|after)\s+(?:food|meals?|breakfast|lunch|dinner|milk|water|coffee|tea|alcohol)\b|\bempty stomach\b|\bsafe\b|\b(?:can|could|may)\s+i\s+(?:take|mix|combine|drink|have)\b|\bshould\s+i\s+(?:stop|increase|decrease|reduce|double)\b|\bstop\s+taking\b|\bhow\s+(?:much|many)\s+(?:should|can|do)\s+i\b|\bwhich\s+is\s+better\b|\bwhat\s+happens\s+if\b/i;

const QUESTION_RE = /^\s*(what|which|when|how|why|who|do|does|did|is|are|am|can|could|should|will|any|show|tell|list|give)\b|\?\s*$/i;
export const ADD_RE =
  /^\s*(?:please\s+)?(?:(?:can|could|would)\s+you\s+)?(?:i\s+(?:want|need|would\s+like)\s+to\s+)?(?:add|schedule|create|set\s+up|remind\s+me\s+(?:to\s+take|about))\b/i;
const SCHEDULE_NOUN_RE = /^\s*(?:my\s+)?schedule\s+(?:for|of|on)\b|^\s*(?:my\s+)?schedule\s*(?:today|tomorrow)?\s*\??\s*$/i;
const STATUS_Q_RE =
  /^\s*(?:did|have|has|do|does|was|were)\s+(?:i|we)\b[^?]*\b(?:take|took|taken|skip|skipped|miss|missed|log|logged|have|had)\b/i;
const SKIP_RE = /\b(skip|skipped|skipping)\b/i;
const TOOK_RE = /\b(took|taken|had|finished|swallowed|done)\b/i;
const SCHEDULE_RE =
  /\b(due|schedule|scheduled|left|remaining|pending|need to take|have to take|supposed to take|to be taken|doses?)\b/i;
const LIST_RE = /\b(list|show|what|which)\b.*\b(medicines|medications|meds|pills|vitamins)\b/i;
const ADHERENCE_RE =
  /\b(adherence|streak|progress|how\s+(am\s+i|are\s+we|have\s+i\s+been|did\s+i|was\s+my)|how\s+many\s+doses|my\s+(week|month)|miss(?:ed)?\s+(?:any\s+)?doses?)\b/i;

export const GENERIC_RE = /\b(everything|all|anything|any|my (?:medicines|medications|meds|pills|doses))\b/i;
const GENERIC_NAME_RE = /^(?:it|them|that|this|everything|all|anything|any|my medicines|medicines?|meds|pills|doses?|medications?)$/i;

// What does the message mean? Returns { type, ... } (type null = "ask the AI").
export function classify(raw, today) {
  const t = raw.trim();
  if (GREETING_RE.test(t)) return { type: 'greeting' };
  if (THANKS_RE.test(t)) return { type: 'thanks' };
  if (NAME_RE.test(t)) return { type: 'name' };

  if (CRISIS_RE.test(t)) return { type: 'crisis' };
  if (URGENT_RE.test(t)) return { type: 'urgent' };
  if (MEDICAL_ALWAYS_RE.test(t)) return { type: 'medical' };

  if (ADD_RE.test(t) && !SCHEDULE_NOUN_RE.test(t)) return { type: 'add' };

  const isQuestion = QUESTION_RE.test(t);
  if (isQuestion && MEDICAL_Q_RE.test(t)) return { type: 'medical' };

  const day = parseDay(t, today);
  if (STATUS_Q_RE.test(t)) return { type: 'status', day };

  const status = !isQuestion && SKIP_RE.test(t) ? 'skipped' : !isQuestion && TOOK_RE.test(t) ? 'taken' : null;
  if (status) return { type: 'log', status, day };

  if (!day && ADHERENCE_RE.test(t)) return { type: 'adherence', days: /\b(month|30)\b/i.test(t) ? 30 : 7 };

  if ((day && (isQuestion || SCHEDULE_RE.test(t))) || (isQuestion && SCHEDULE_RE.test(t))) {
    return { type: 'schedule', day };
  }
  if (LIST_RE.test(t)) return { type: 'list' };
  return { type: null };
}

// "did I take vitamin E?" -> "vitamin E"  (null when the question is about "everything" etc.)
export function extractAskedName(text) {
  const m = text.match(
    /\b(?:take|took|taken|skip|skipped|miss|missed|log|logged)\s+(?:my\s+|the\s+|any\s+)?(.+?)(?:\s+(?:today|yesterday|tomorrow|tonight|yet|already|this\s+\w+)\b|[?.!]|$)/i
  );
  const name = m?.[1]?.trim();
  if (!name || name.length > 60 || GENERIC_NAME_RE.test(name)) return null;
  return name;
}

/* ---------- follow-ups: "and tomorrow?", "okay do it for today" ---------- */

const DAY_WORD_RE = new RegExp(`\\b(?:${DAY_TOKEN_SRC})\\b`, 'i');
const FILLER_RE =
  /\b(?:for|on|the|and|also|then|ok|okay|yes|yeah|sure|please|same|what about|how about|do it|do that|go ahead)\b|[\s,.!?]/gi;

// If the message is just a short follow-up with a day in it, re-use the previous
// user message with that day swapped in. Returns the rewritten text, or null.
export function rewriteFollowUp(text, history) {
  const t = text.trim();
  const dayMatch = t.match(DAY_WORD_RE);
  if (!dayMatch || t.length > 40) return null;
  if (t.replace(DAY_WORD_RE, '').replace(FILLER_RE, '').length > 0) return null; // more than a follow-up

  const lastUser = [...history].reverse().find((h) => h.role === 'user');
  if (!lastUser || ADD_RE.test(lastUser.content)) return null;

  const prev = lastUser.content;
  return DAY_WORD_RE.test(prev)
    ? prev.replace(DAY_WORD_RE, dayMatch[0])
    : `${prev.replace(/[?.!]+$/, '')} ${dayMatch[0]}`;
}