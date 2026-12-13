// Small HTTP helpers shared by every module. No dependencies.
export const SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

export function json(status, data, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...SECURITY_HEADERS, ...extra },
  });
}

// Reads a JSON object body with a size limit. Returns {data} or {status, error}.
export async function readJson(request, maxBytes = 16384) {
  const type = request.headers.get('Content-Type') || '';
  if (!/^application\/json(;|$)/i.test(type)) return { status: 415, error: 'unsupported_media_type' };
  const declared = Number(request.headers.get('Content-Length') || 0);
  if (declared > maxBytes) return { status: 413, error: 'body_too_large' };
  let text = '';
  if (request.body) {
    const reader = request.body.getReader();
    const dec = new TextDecoder();
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) { await reader.cancel(); return { status: 413, error: 'body_too_large' }; }
      text += dec.decode(value, { stream: true });
    }
    text += dec.decode();
  }
  try {
    const data = JSON.parse(text);
    if (data && typeof data === 'object' && !Array.isArray(data)) return { data };
  } catch { /* fall through */ }
  return { status: 400, error: 'invalid_body' };
}

// Adds security headers to static asset responses (the frontend served from ./public).
export function withPageHeaders(response, csp) {
  const r = new Response(response.body, response);
  r.headers.set('X-Content-Type-Options', 'nosniff');
  r.headers.set('Referrer-Policy', 'no-referrer');
  r.headers.set('X-Frame-Options', 'DENY');
  r.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  if (csp && (r.headers.get('Content-Type') || '').startsWith('text/html')) r.headers.set('Content-Security-Policy', csp);
  return r;
}
