
const headers = () => ({
  'Content-Type': 'application/json',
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
      max_tokens: 160,
    }),
    signal: AbortSignal.timeout(120_000),
  });

  if (!res.ok) {
    throw new Error(`LLM error ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();

  console.log(
    `[llm] answered in ${((Date.now() - started) / 1000).toFixed(1)}s`
  );

  return data.choices[0].message;
}
