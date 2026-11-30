const headers = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${process.env.LLM_API_KEY}`,
});

// The only file that knows which AI provider we use.
export async function chatCompletion({ messages }) {
  const started = Date.now();
  const res = await fetch(`${process.env.LLM_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      model: process.env.LLM_MODEL,
      messages,
      temperature: 0.2,
      max_tokens: 160, // short answers are also faster answers
    }),
    signal: AbortSignal.timeout(120_000),
  });

  if (!res.ok) throw new Error(`LLM error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  console.log(`[llm] answered in ${((Date.now() - started) / 1000).toFixed(1)}s`, data.usage ?? '');
  return data.choices[0].message;
}

// Loads (or keeps) the model in memory so the next AI question isn't slow
export async function warmUp(quiet = false) {
  try {
    await fetch(`${process.env.LLM_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        model: process.env.LLM_MODEL,
        messages: [{ role: 'user', content: 'hi' }],
        max_tokens: 1,
      }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!quiet) console.log('[llm] model is warm');
  } catch {
    if (!quiet) console.log('[llm] warm-up skipped (is Ollama running?)');
  }
}