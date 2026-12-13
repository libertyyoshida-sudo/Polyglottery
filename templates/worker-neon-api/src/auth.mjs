// Who is calling? Verifies the Neon Auth JWT (signature, issuer, audience, expiry, algorithm)
// and maps it to an application user id. Roles never come from the token, only from the database.
import { jwtVerify, createRemoteJWKSet } from 'jose';

// One setting is enough: AUTH_URL = https://<endpoint>.neonauth.<region>.aws.neon.tech/<db>/auth
// issuer = audience = its origin, JWKS = AUTH_URL + /.well-known/jwks.json (confirmed with real tokens in earlier apps).
export function authConfig(env) {
  let url;
  try { url = new URL(env.AUTH_URL); } catch { return null; }
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.neon.tech') || url.username || url.password || url.search) return null;
  const base = url.href.replace(/\/+$/, '');
  const algorithms = String(env.AUTH_ALGORITHMS || 'EdDSA').split(',').map((s) => s.trim()).filter(Boolean);
  if (!algorithms.length || algorithms.some((a) => !['EdDSA', 'ES256', 'RS256'].includes(a))) return null;
  return { base, prefix: url.pathname.replace(/\/+$/, '') + '/', issuer: url.origin, audience: url.origin, jwksUrl: base + '/.well-known/jwks.json', algorithms };
}

export function remoteVerifier(config) {
  const keys = createRemoteJWKSet(new URL(config.jwksUrl), { timeoutDuration: 5000 });
  return async (token) => (await jwtVerify(token, keys, {
    issuer: config.issuer, audience: config.audience, algorithms: config.algorithms, requiredClaims: ['sub', 'exp', 'iss', 'aud'],
  })).payload;
}

const BEARER = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/;

// Returns {subject, email, name} for a valid token with a verified email, otherwise null.
export async function readSession(request, verify) {
  const m = BEARER.exec(request.headers.get('Authorization') || '');
  if (!m || m[1].length > 16384) return null;
  try {
    const c = await verify(m[1]);
    if (typeof c?.sub !== 'string' || !c.sub || c.sub.length > 512) return null;
    if (c.emailVerified !== true) return null; // Google accounts arrive verified
    if ('banned' in c && c.banned !== false) return null;
    return {
      subject: c.sub,
      email: typeof c.email === 'string' && c.email.length <= 254 ? c.email : '',
      name: typeof c.name === 'string' ? c.name.slice(0, 100) : '',
    };
  } catch { return null; }
}

// resolve(request) -> {id} | null. Creates the user row on first sign-in (api.provision).
export function createResolver({ verify, query }) {
  return async (request) => {
    const s = await readSession(request, verify);
    if (!s) return null;
    const rows = await query('SELECT api.provision($1,$2,$3,$4) AS id', ['neon-auth', s.subject, s.email, s.name]);
    const id = rows?.[0]?.id;
    return typeof id === 'string' ? { id } : null;
  };
}
