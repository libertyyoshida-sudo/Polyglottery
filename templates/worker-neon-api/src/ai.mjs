// Workers AI with two caps that live in the database (exact, shared by all Cloudflare locations):
//   - per user per UTC day (AI_USER_DAILY), and
//   - for everyone per UTC day (AI_GLOBAL_DAILY), kept below the free 10,000 neurons/day.
// No API token is needed: the [ai] binding in wrangler.toml is the credential.
const MODEL_DEFAULT = '@cf/meta/llama-3.2-3b-instruct';

export function aiLimits(env) {
  const n = (v, d, max) => { const x = Number.parseInt(v ?? '', 10); return Number.isInteger(x) && x >= 0 && x <= max ? x : d; };
  return { user: n(env.AI_USER_DAILY, 5, 1000), global: n(env.AI_GLOBAL_DAILY, 800, 100000) };
}

// Reserves one turn. Throws {code:'limit'} (429) or {code:'budget'} (503) from api.ai_take.
export async function takeTurn(db, userId, limits) {
  const rows = await db('SELECT api.ai_take($1::uuid,$2::integer,$3::integer) AS r', [userId, limits.user, limits.global]);
  let r = rows?.[0]?.r;
  if (typeof r === 'string') r = JSON.parse(r);
  return r; // { left }
}

// system: fixed server-side instructions. history: [{role:'user'|'assistant', content}], text: the new user line.
export async function chat(env, { system, history = [], text, maxTokens = 160 }) {
  if (!env.AI) throw Object.assign(Error('ai not bound'), { code: 'budget' });
  const messages = [{ role: 'system', content: system }, ...history.map((m) => ({ role: m.role, content: m.content })), { role: 'user', content: text }];
  const out = await env.AI.run(env.AI_MODEL || MODEL_DEFAULT, { messages, max_tokens: maxTokens });
  const reply = typeof out?.response === 'string' ? out.response.trim().slice(0, 1000) : '';
  if (!reply) throw Error('empty ai response');
  return reply; // plain text; the frontend must render it with textContent
}
