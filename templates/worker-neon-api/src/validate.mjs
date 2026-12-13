// Shape validators for request bodies and queries. The Worker checks shape only;
// permissions and ownership are decided by api.* functions in the database.
const int = (lo, hi) => (v) => Number.isInteger(v) && v >= lo && v <= hi;
export const T = {
  text: (max) => (v) => typeof v === 'string' && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v),
  nonEmpty: (max) => (v) => T.text(max)(v) && v.trim().length > 0,
  int,
  num: (lo, hi) => (v) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi,
  bool: (v) => typeof v === 'boolean',
  enum: (...xs) => (v) => xs.includes(v),
  uuid: (v) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v),
  day: (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + 'T00:00:00Z')),
  time: (v) => typeof v === 'string' && v.length <= 40 && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(v) && !Number.isNaN(Date.parse(v)),
  code: (v) => typeof v === 'string' && /^[a-z0-9_-]{1,64}$/.test(v),
  lang: (v) => typeof v === 'string' && /^[a-z]{2,3}(-[A-Z]{2})?$/.test(v),
  array: (max, item) => (v) => Array.isArray(v) && v.length <= max && v.every(item),
  object: (shape) => (v) => valid(shape, v),
};
export const req = (f) => [f, true];
export const opt = (f) => [f, false];

// shape: { key: [check, required] }. Unknown keys are rejected.
export function valid(shape, data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  for (const k of Object.keys(data)) if (!Object.hasOwn(shape, k)) return false;
  for (const [k, [check, required]] of Object.entries(shape)) {
    if (!Object.hasOwn(data, k)) { if (required) return false; continue; }
    if (!check(data[k])) return false;
  }
  return true;
}
