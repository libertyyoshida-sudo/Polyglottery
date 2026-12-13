// Neon serverless SQL over HTTPS. The Worker connects only as the restricted role app_api,
// which can EXECUTE api.* functions and nothing else (see sql/roles.sql).
export const API_ROLE = 'app_api';
const ERR = { invalid: 400, forbidden: 403, not_found: 404, conflict: 409, limit: 429, budget: 503 };
export const errorStatus = (code) => (Object.hasOwn(ERR, code ?? '') ? ERR[code] : null);

function parse(connectionString) {
  const uri = new URL(String(connectionString ?? '').trim());
  if (uri.protocol !== 'postgresql:' || !uri.hostname.endsWith('.neon.tech') || uri.username !== API_ROLE || !uri.password) {
    throw Error('invalid database configuration');
  }
  return uri;
}

async function post(uri, sql, params, fetcher, timeoutMs) {
  return fetcher('https://' + uri.hostname + '/sql', {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': uri.href, 'Neon-Raw-Text-Output': 'false', 'Neon-Array-Mode': 'false' },
    body: JSON.stringify({ query: sql, params }),
    signal: AbortSignal.timeout(timeoutMs),
  });
}

// Returns query(sql, params) -> rows. Errors raised by api.fail('<code>') keep their code.
export function createQuery(connectionString, fetcher = globalThis.fetch) {
  const uri = parse(connectionString);
  return async (sql, params = []) => {
    const res = await post(uri, sql, params, fetcher, 10000);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const code = body?.message;
      throw Object.assign(Error('database error'), errorStatus(code) ? { code } : {});
    }
    const data = await res.json();
    if (!Array.isArray(data.rows)) throw Error('invalid rows');
    return data.rows;
  };
}

// GET /v1/health diagnostics: says what is wrong without echoing the password or the URL.
export async function dbHealth(connectionString, fetcher = globalThis.fetch) {
  if (!connectionString) return { db: 'not_configured', hint: 'DATABASE_URL secret is not set' };
  let uri;
  try { uri = parse(connectionString); } catch {
    return { db: 'config_invalid', hint: `use the ${API_ROLE} role with its password on a *.neon.tech host (postgresql://...)` };
  }
  try {
    const res = await post(uri, 'SELECT 1 AS ok', [], fetcher, 8000);
    if (res.ok) return { db: 'ok' };
    const body = await res.json().catch(() => null);
    const message = String(body?.message || '').replace(/postgres(ql)?:\/\/\S+/gi, '[redacted]').slice(0, 160);
    return { db: 'error', status: res.status, message };
  } catch (e) {
    return { db: 'unreachable', message: String(e?.message || '').slice(0, 120) };
  }
}
