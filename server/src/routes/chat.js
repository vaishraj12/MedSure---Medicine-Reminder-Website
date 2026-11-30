import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { chatCompletion } from '../ai/llm.js';
import { buildSystemPrompt } from '../ai/prompt.js';
import { handleInstant } from '../ai/intents.js';
import { snapshot } from '../ai/queries.js';
import * as R from '../ai/replies.js';

const router = Router();
router.use(requireAuth);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// The name comes from the database via the login token, never from the browser
async function getFirstName(userId) {
  const [rows] = await pool.query('SELECT name FROM users WHERE id = ?', [userId]);
  const first = (rows[0]?.name || '').replace(/\s+/g, ' ').trim().split(' ')[0];
  return (first || 'there').slice(0, 30);
}

router.post('/', async (req, res) => {
  const { message, history, date, time } = req.body;

  if (typeof message !== 'string' || !message.trim() || message.length > 1000) {
    return res.status(400).json({ error: 'Message must be 1 to 1000 characters.' });
  }
  if (!DATE_RE.test(date) || !TIME_RE.test(time)) {
    return res.status(400).json({ error: 'date and time are required.' });
  }

  // Only plain user/assistant text is accepted from the browser
  const cleanHistory = (Array.isArray(history) ? history : [])
    .filter((h) => h && ['user', 'assistant'].includes(h.role) && typeof h.content === 'string')
    .slice(-6)
    .map((h) => ({ role: h.role, content: h.content.slice(0, 1000) }));

  const started = Date.now();
  const send = (source, body) => res.json({ source, tookMs: Date.now() - started, refresh: false, ...body });

  try {
    const firstName = await getFirstName(req.userId);
    const ctx = { userId: req.userId, date, time, firstName };
    const text = message.trim();

    // 1) Instant: plain code and SQL, no model
    const instant = await handleInstant(text, ctx, cleanHistory);
    if (instant) return send('instant', instant);

    // 2) AI: one call, answering from a snapshot of the user's real data
    const messages = [
      { role: 'system', content: buildSystemPrompt(ctx, await snapshot(req.userId, ctx)) },
      ...cleanHistory.slice(-4),
      { role: 'user', content: text },
    ];
    const reply = await chatCompletion({ messages });
    send('ai', { reply: (reply.content || '').trim() || R.unsupported(ctx) });
  } catch (err) {
  console.error('Chat error:', err.message);

  let error = 'Our AI assistant is temporarily unavailable. Please try again later.';

  if (err.message.includes('LLM error 503')) {
    error = "I'm experiencing high demand right now. Please try again in a little while.";
  } else if (err.name === 'TimeoutError') {
    error = 'The AI assistant took too long to respond. Please try again.';
  } else if (err.cause?.code === 'ECONNREFUSED' || err.message === 'fetch failed') {
    error = 'Unable to connect to the AI service right now.';
  }

  res.status(503).json({ error });
}
});

export default router;