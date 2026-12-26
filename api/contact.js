'use strict';

// Contact form endpoint (Vercel Function, Node runtime). A request passes these checks, in order:
// 1. Shape: POST only, from this site's own page (Origin / Sec-Fetch-Site), as a small urlencoded form.
// 2. Rate limit: a few tries per address in ten minutes. Kept in this instance's memory, so it is a
//    first brake, not a guarantee; a Vercel Firewall rate-limit rule covers every instance.
// 3. Honeypots: the hidden `website` field stays empty and the hidden `newsletter` box stays unticked
//    for people, so either one set means a bot. It gets a normal-looking 200 and nothing is sent.
// 4. Cloudflare Turnstile: the token is verified with siteverify (fails closed).
// 5. Fields: cleaned of control and invisible characters, then checked for type, length and a
//    strict email address.
// 6. The message is emailed to the site owner through Resend, as plain text only: nothing in it can
//    run or load anything when it is read, and the form takes no files.
//
// Env vars:
//   TURNSTILE_SECRET     Turnstile widget secret
//   TURNSTILE_HOSTNAMES  comma-separated frontend hostnames this deployment accepts
//   RESEND_API_KEY       provisioned by the Resend Vercel integration
//   CONTACT_TO           inbox that receives messages (default below)
//   CONTACT_FROM         sender; must be on a domain verified in Resend (default below)

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const RESEND_URL = 'https://api.resend.com/emails';
const EXPECTED_ACTION = 'contact';
const DEFAULT_TO = 'alice.millage@gmail.com';
const DEFAULT_FROM = 'Portfolio contact form <onboarding@resend.dev>';
const LIMITS = { name: 200, email: 254, message: 5000 };
const FORM_TYPE = 'application/x-www-form-urlencoded';
// The largest honest form: a 5,000-character message is at most 45 KB once percent-encoded.
const MAX_BODY_BYTES = 64 * 1024;
const RATE = { windowMs: 10 * 60_000, max: 6, maxKeys: 5000 };
// Hidden fields a person never sets: a text field left empty and a checkbox left unticked.
const HONEYPOT_FIELDS = ['website', 'newsletter'];
// The address rule browsers apply to <input type="email">, plus a dot in the domain. It has no room
// for spaces, commas, angle brackets or quotes, so one field can never name two recipients.
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
// Control characters, except tab and line breaks.
const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
// Characters that hide or reorder text: zero-width spaces and the bidirectional overrides and
// isolates that can make a line read differently from what it holds.
const INVISIBLE_RE = /[\u200B\u2060\uFEFF\u202A-\u202E\u2066-\u2069]/g;

const send = (res, status, body) => res.status(status).json(body);
const header = (req, name) => {
  const v = req.headers && req.headers[name];
  return typeof v === 'string' ? v : '';
};

function clientIp(req) {
  const fwd = header(req, 'x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return header(req, 'x-real-ip') || undefined;
}

// A browser says where a request comes from. One made by another site's page is refused; a client
// that sends neither header is not a browser being tricked, and still has to pass every later check.
function fromThisSite(req) {
  const site = header(req, 'sec-fetch-site');
  if (site && site !== 'same-origin') return false;
  const origin = header(req, 'origin');
  if (!origin) return true;
  const host = (header(req, 'x-forwarded-host') || header(req, 'host')).toLowerCase();
  try {
    return Boolean(host) && new URL(origin).host === host;
  } catch {
    return false; // "null" or anything that is not an origin
  }
}

// Fixed window per address. Returns 0 when the request may go on, or the seconds left to wait.
const attempts = new Map();
function secondsToWait(ip) {
  const now = Date.now();
  const key = ip || 'unknown';
  let entry = attempts.get(key);
  if (!entry || now >= entry.resetAt) {
    if (attempts.size >= RATE.maxKeys) {
      for (const [k, e] of attempts) if (now >= e.resetAt) attempts.delete(k);
      if (attempts.size >= RATE.maxKeys) attempts.clear();
    }
    entry = { count: 0, resetAt: now + RATE.windowMs };
    attempts.set(key, entry);
  }
  entry.count += 1;
  return entry.count > RATE.max ? Math.ceil((entry.resetAt - now) / 1000) : 0;
}

function readFields(body) {
  const b = body && typeof body === 'object' ? body : {};
  // Anything that is not text (a repeated field arrives as an array) counts as empty.
  const text = (v) => (typeof v === 'string' ? v.replace(CONTROL_RE, '').replace(INVISIBLE_RE, '') : '');
  const fields = {
    // One line: a line break here could not add a header (the email is sent as JSON), but the name
    // goes in the subject.
    name: text(b.name).replace(/\s+/g, ' ').trim(),
    email: text(b.email).trim(),
    // Browsers send line breaks as CRLF; count and store them as one character.
    message: text(b.message).replace(/\r\n?/g, '\n').trim(),
  };
  const valid =
    fields.name && fields.name.length <= LIMITS.name &&
    fields.email.length <= LIMITS.email && EMAIL_RE.test(fields.email) &&
    fields.message && fields.message.length <= LIMITS.message;
  const isBot = HONEYPOT_FIELDS.some((f) => {
    const trap = Object.hasOwn(b, f) ? b[f] : undefined;
    return trap !== undefined && trap !== null && String(trap).trim() !== '';
  });
  return { fields, token: b['cf-turnstile-response'], valid: Boolean(valid), isBot };
}

async function verifyTurnstile(token, remoteip) {
  const expectedHostnames = new Set(
    (process.env.TURNSTILE_HOSTNAMES || '').split(',').map((h) => h.trim()).filter(Boolean),
  );
  const secret = process.env.TURNSTILE_SECRET;
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048 ||
      expectedHostnames.size === 0 || !secret) {
    return false;
  }
  try {
    const params = { secret, response: token };
    if (remoteip) params.remoteip = remoteip;
    const r = await fetch(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams(params),
    });
    if (!r.ok) return false;
    const result = await r.json();
    return result.success === true &&
      result.action === EXPECTED_ACTION &&
      expectedHostnames.has(result.hostname);
  } catch {
    return false; // network error, timeout or bad JSON: fail closed
  }
}

async function sendEmail({ name, email, message }) {
  const r = await fetch(RESEND_URL, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.RESEND_API_KEY,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(10_000),
    // `text` only, never `html`: the message is shown as written, and markup in it stays inert.
    body: JSON.stringify({
      from: process.env.CONTACT_FROM || DEFAULT_FROM,
      to: [process.env.CONTACT_TO || DEFAULT_TO],
      reply_to: email,
      subject: 'Portfolio inquiry from ' + name,
      text: message + '\n\n— ' + name + ' (' + email + ')',
    }),
  });
  if (!r.ok) throw new Error('resend ' + r.status);
}

async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { ok: false, error: 'method_not_allowed' });
  }
  if (!fromThisSite(req)) {
    return send(res, 403, { ok: false, error: 'forbidden' });
  }
  if (header(req, 'content-type').split(';')[0].trim().toLowerCase() !== FORM_TYPE) {
    return send(res, 415, { ok: false, error: 'unsupported_media_type' });
  }
  if (Number(header(req, 'content-length')) > MAX_BODY_BYTES) {
    return send(res, 413, { ok: false, error: 'payload_too_large' });
  }

  const wait = secondsToWait(clientIp(req));
  if (wait) {
    res.setHeader('Retry-After', String(wait));
    return send(res, 429, { ok: false, error: 'rate_limited' });
  }

  let body;
  try {
    body = req.body; // parsed on first read; a malformed body throws here
  } catch {
    return send(res, 400, { ok: false, error: 'invalid_fields' });
  }
  const { fields, token, valid, isBot } = readFields(body);

  // Answer like a success so the bot has no signal to adapt to; skip siteverify and email.
  if (isBot) {
    console.info('contact: honeypot hit, dropped');
    return send(res, 200, { ok: true });
  }

  if (!(await verifyTurnstile(token, clientIp(req)))) {
    return send(res, 403, { ok: false, error: 'verification_failed' });
  }
  if (!valid) {
    return send(res, 400, { ok: false, error: 'invalid_fields' });
  }
  if (!process.env.RESEND_API_KEY) {
    console.error('contact: RESEND_API_KEY is not set');
    return send(res, 500, { ok: false, error: 'send_failed' });
  }

  try {
    await sendEmail(fields);
  } catch (err) {
    console.error('contact: email delivery failed:', err.message);
    return send(res, 502, { ok: false, error: 'send_failed' });
  }
  return send(res, 200, { ok: true });
}

module.exports = handler;
module.exports.default = handler;
// For the tests: forget every address's count.
module.exports.resetRateLimit = () => attempts.clear();
