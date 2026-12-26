const handler = require('../api/contact.js');

const ENV = {
  TURNSTILE_SECRET: 'test-secret',
  TURNSTILE_HOSTNAMES: 'www.alicemillage.cv, alicemillage.cv',
  RESEND_API_KEY: 're_test',
};

const goodBody = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  message: 'Hello there',
  'cf-turnstile-response': 'tok',
};

function mockRes() {
  const res = { statusCode: 0, body: undefined, headers: {} };
  res.status = jest.fn((c) => { res.statusCode = c; return res; });
  res.json = jest.fn((b) => { res.body = b; return res; });
  res.setHeader = jest.fn((k, v) => { res.headers[k] = v; });
  return res;
}

// What a browser sends when the page's own script posts the form.
const browserHeaders = {
  host: 'www.alicemillage.cv',
  origin: 'https://www.alicemillage.cv',
  'sec-fetch-site': 'same-origin',
  'content-type': 'application/x-www-form-urlencoded;charset=UTF-8',
  'x-forwarded-for': '203.0.113.7, 10.0.0.1',
};
const req = (body, extra) => ({
  method: 'POST',
  headers: browserHeaders,
  body,
  ...extra,
});
const withHeaders = (over) => ({ headers: { ...browserHeaders, ...over } });
const sentEmail = () => JSON.parse(fetch.mock.calls[1][1].body);

const json = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const verified = (over) => json(200, { success: true, action: 'contact', hostname: 'www.alicemillage.cv', ...over });

let savedEnv;
beforeEach(() => {
  savedEnv = { ...process.env };
  Object.assign(process.env, ENV);
  delete process.env.CONTACT_TO;
  delete process.env.CONTACT_FROM;
  global.fetch = jest.fn();
  handler.resetRateLimit();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'info').mockImplementation(() => {});
});
afterEach(() => {
  process.env = savedEnv;
  jest.restoreAllMocks();
});

test('rejects non-POST requests with 405', async () => {
  const res = mockRes();
  await handler(req(undefined, { method: 'GET' }), res);
  expect(res.statusCode).toBe(405);
  expect(res.headers.Allow).toBe('POST');
  expect(fetch).not.toHaveBeenCalled();
});

test('verifies the token, then emails the message via Resend', async () => {
  fetch.mockResolvedValueOnce(verified()).mockResolvedValueOnce(json(200, { id: 'e1' }));
  const res = mockRes();
  await handler(req(goodBody), res);

  expect(res.statusCode).toBe(200);
  expect(res.body).toEqual({ ok: true });

  const [vUrl, vInit] = fetch.mock.calls[0];
  expect(vUrl).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
  const params = new URLSearchParams(vInit.body);
  expect(params.get('secret')).toBe('test-secret');
  expect(params.get('response')).toBe('tok');
  expect(params.get('remoteip')).toBe('203.0.113.7');

  const [eUrl, eInit] = fetch.mock.calls[1];
  expect(eUrl).toBe('https://api.resend.com/emails');
  expect(eInit.headers.Authorization).toBe('Bearer re_test');
  const email = JSON.parse(eInit.body);
  expect(email.to).toEqual(['alice.millage@gmail.com']);
  expect(email.reply_to).toBe('ada@example.com');
  expect(email.subject).toBe('Portfolio inquiry from Ada Lovelace');
  expect(email.text).toContain('Hello there');
  expect(res.headers['Cache-Control']).toBe('no-store');
});

test('honours CONTACT_TO and CONTACT_FROM', async () => {
  process.env.CONTACT_TO = 'inbox@example.com';
  process.env.CONTACT_FROM = 'Site <hi@example.com>';
  fetch.mockResolvedValueOnce(verified()).mockResolvedValueOnce(json(200, {}));
  await handler(req(goodBody), mockRes());
  const email = JSON.parse(fetch.mock.calls[1][1].body);
  expect(email.to).toEqual(['inbox@example.com']);
  expect(email.from).toBe('Site <hi@example.com>');
});

test.each([
  ['siteverify says no', verified({ success: false })],
  ['wrong action', verified({ action: 'signup' })],
  ['hostname not allowed', verified({ hostname: 'localhost' })],
  ['siteverify HTTP error', json(500, {})],
])('returns 403 and sends nothing when %s', async (_label, verifyResponse) => {
  fetch.mockResolvedValueOnce(verifyResponse);
  const res = mockRes();
  await handler(req(goodBody), res);
  expect(res.statusCode).toBe(403);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test('fails closed when siteverify is unreachable', async () => {
  fetch.mockRejectedValueOnce(new Error('network down'));
  const res = mockRes();
  await handler(req(goodBody), res);
  expect(res.statusCode).toBe(403);
});

test.each([
  ['the token is missing', { ...goodBody, 'cf-turnstile-response': undefined }, ENV],
  ['the token is too long', { ...goodBody, 'cf-turnstile-response': 'x'.repeat(2049) }, ENV],
  ['TURNSTILE_HOSTNAMES is empty', goodBody, { ...ENV, TURNSTILE_HOSTNAMES: ' ' }],
])('returns 403 without calling siteverify when %s', async (_label, body, env) => {
  Object.assign(process.env, env);
  const res = mockRes();
  await handler(req(body), res);
  expect(res.statusCode).toBe(403);
  expect(fetch).not.toHaveBeenCalled();
});

test.each([
  ['a bad email', { email: 'not-an-email' }],
  ['an empty message', { message: '   ' }],
  ['an overlong message', { message: 'x'.repeat(5001) }],
])('returns 400 for %s after verification', async (_label, over) => {
  fetch.mockResolvedValueOnce(verified());
  const res = mockRes();
  await handler(req({ ...goodBody, ...over }), res);
  expect(res.statusCode).toBe(400);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test('strips line breaks from the name used in the subject', async () => {
  fetch.mockResolvedValueOnce(verified()).mockResolvedValueOnce(json(200, {}));
  await handler(req({ ...goodBody, name: 'Eve\r\nBcc: x@example.com' }), mockRes());
  expect(JSON.parse(fetch.mock.calls[1][1].body).subject).toBe('Portfolio inquiry from Eve Bcc: x@example.com');
});

test('returns 502 when Resend rejects the email', async () => {
  fetch.mockResolvedValueOnce(verified()).mockResolvedValueOnce(json(403, { message: 'nope' }));
  const res = mockRes();
  await handler(req(goodBody), res);
  expect(res.statusCode).toBe(502);
  expect(res.body).toEqual({ ok: false, error: 'send_failed' });
});

test('returns 500 when RESEND_API_KEY is missing', async () => {
  delete process.env.RESEND_API_KEY;
  fetch.mockResolvedValueOnce(verified());
  const res = mockRes();
  await handler(req(goodBody), res);
  expect(res.statusCode).toBe(500);
});

describe('honeypot', () => {
  test.each([
    ['text', 'https://spam.example'],
    ['a non-string value', ['x']],
  ])('a filled website field (%s) gets a silent 200 and nothing is verified or sent', async (_label, value) => {
    const res = mockRes();
    await handler(req({ ...goodBody, website: value }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(fetch).not.toHaveBeenCalled();
    expect(console.info).toHaveBeenCalledWith('contact: honeypot hit, dropped');
  });

  test.each([
    ['empty', ''],
    ['whitespace only', '   '],
  ])('an %s website field is treated as a person', async (_label, value) => {
    fetch.mockResolvedValueOnce(verified()).mockResolvedValueOnce(json(200, {}));
    const res = mockRes();
    await handler(req({ ...goodBody, website: value }), res);
    expect(res.statusCode).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(console.info).not.toHaveBeenCalled();
  });

  test.each([
    ['ticked', 'on'],
    ['given any value', '1'],
  ])('a %s newsletter box gets the same silent 200', async (_label, value) => {
    const res = mockRes();
    await handler(req({ ...goodBody, newsletter: value }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(fetch).not.toHaveBeenCalled();
    expect(console.info).toHaveBeenCalledWith('contact: honeypot hit, dropped');
  });
});

// A form on another site, or a script on one, must not be able to post through a visitor's browser.
describe('where the request comes from', () => {
  test.each([
    ['another site (Origin)', { origin: 'https://evil.example', 'sec-fetch-site': undefined }],
    ['another site (Sec-Fetch-Site)', { 'sec-fetch-site': 'cross-site' }],
    ['a sibling subdomain', { origin: 'https://blog.alicemillage.cv', 'sec-fetch-site': 'same-site' }],
    ['a sandboxed or file page (Origin: null)', { origin: 'null', 'sec-fetch-site': undefined }],
    ['the right host on another port', { origin: 'https://www.alicemillage.cv:8443', 'sec-fetch-site': undefined }],
  ])('refuses a post from %s with 403, before anything is verified', async (_label, over) => {
    const res = mockRes();
    await handler(req(goodBody, withHeaders(over)), res);
    expect(res.statusCode).toBe(403);
    expect(res.body).toEqual({ ok: false, error: 'forbidden' });
    expect(fetch).not.toHaveBeenCalled();
  });

  test.each([
    ['the page itself', {}],
    ['the host Vercel forwards', { host: 'portfolio-abc.vercel.app', 'x-forwarded-host': 'www.alicemillage.cv' }],
    ['a client that names no origin (it still needs a valid token)', { origin: undefined, 'sec-fetch-site': undefined }],
  ])('accepts a post from %s', async (_label, over) => {
    fetch.mockResolvedValueOnce(verified()).mockResolvedValueOnce(json(200, {}));
    const res = mockRes();
    await handler(req(goodBody, withHeaders(over)), res);
    expect(res.statusCode).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe('request shape', () => {
  test.each([
    ['JSON', 'application/json'],
    ['a file upload', 'multipart/form-data; boundary=x'],
    ['plain text', 'text/plain'],
    ['no type at all', undefined],
  ])('answers 415 to %s: only the form\'s own encoding is read', async (_label, type) => {
    const res = mockRes();
    await handler(req(goodBody, withHeaders({ 'content-type': type })), res);
    expect(res.statusCode).toBe(415);
    expect(fetch).not.toHaveBeenCalled();
  });

  test('answers 413 to a body far larger than the form can produce, without reading it', async () => {
    const res = mockRes();
    const big = { method: 'POST', headers: { ...browserHeaders, 'content-length': String(64 * 1024 + 1) } };
    Object.defineProperty(big, 'body', { get: () => { throw new Error('the body was read'); } });
    await handler(big, res);
    expect(res.statusCode).toBe(413);
    expect(fetch).not.toHaveBeenCalled();
  });

  test('the largest honest message fits', async () => {
    fetch.mockResolvedValueOnce(verified()).mockResolvedValueOnce(json(200, {}));
    const res = mockRes();
    await handler(req({ ...goodBody, message: '\u6f22'.repeat(5000) }, withHeaders({ 'content-length': '47500' })), res);
    expect(res.statusCode).toBe(200);
  });

  test('answers 400 when the body cannot be parsed', async () => {
    const res = mockRes();
    const broken = { method: 'POST', headers: browserHeaders };
    Object.defineProperty(broken, 'body', { get: () => { throw new Error('Invalid body'); } });
    await handler(broken, res);
    expect(res.statusCode).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('rate limit', () => {
  const post = async (ip) => {
    const res = mockRes();
    await handler(req({ ...goodBody, 'cf-turnstile-response': undefined }, withHeaders({ 'x-forwarded-for': ip })), res);
    return res;
  };

  test('the seventh try from one address in ten minutes gets 429 and a Retry-After; other addresses are unaffected', async () => {
    for (let i = 0; i < 6; i += 1) expect((await post('198.51.100.1')).statusCode).toBe(403);
    const limited = await post('198.51.100.1');
    expect(limited.statusCode).toBe(429);
    expect(limited.body).toEqual({ ok: false, error: 'rate_limited' });
    expect(Number(limited.headers['Retry-After'])).toBeGreaterThan(0);
    expect(Number(limited.headers['Retry-After'])).toBeLessThanOrEqual(600);
    expect((await post('198.51.100.2')).statusCode).toBe(403);
  });

  test('a limited address is stopped before the token is checked or anything is sent', async () => {
    for (let i = 0; i < 6; i += 1) await post('198.51.100.3');
    const res = mockRes();
    await handler(req(goodBody, withHeaders({ 'x-forwarded-for': '198.51.100.3' })), res);
    expect(res.statusCode).toBe(429);
    expect(fetch).not.toHaveBeenCalled();
  });

  test('the count starts again once the ten minutes have passed', async () => {
    const start = Date.now();
    const now = jest.spyOn(Date, 'now').mockReturnValue(start);
    for (let i = 0; i < 7; i += 1) await post('198.51.100.4');
    expect((await post('198.51.100.4')).statusCode).toBe(429);
    now.mockReturnValue(start + 10 * 60_000);
    expect((await post('198.51.100.4')).statusCode).toBe(403);
  });
});

describe('what reaches the inbox', () => {
  const deliver = async (over) => {
    fetch.mockResolvedValueOnce(verified()).mockResolvedValueOnce(json(200, {}));
    const res = mockRes();
    await handler(req({ ...goodBody, ...over }), res);
    expect(res.statusCode).toBe(200);
    return sentEmail();
  };

  test('the message is sent as plain text only, so markup in it is shown, never run', async () => {
    const email = await deliver({ name: 'Ada <b>L</b>', message: '<script>alert(1)</script> <img src=x onerror=alert(2)>' });
    expect(email).not.toHaveProperty('html');
    expect(Object.keys(email).sort()).toEqual(['from', 'reply_to', 'subject', 'text', 'to']);
    expect(email.text).toContain('<script>alert(1)</script> <img src=x onerror=alert(2)>');
    expect(email.subject).toBe('Portfolio inquiry from Ada <b>L</b>');
  });

  test('control characters are removed; tabs and line breaks in the message are kept', async () => {
    const email = await deliver({ name: 'A\u0000da\u0007\tLovelace\u009b', message: 'one\u0000\u001b[31m\r\n\ttwo\u007f\rthree' });
    expect(email.subject).toBe('Portfolio inquiry from Ada Lovelace');
    expect(email.text.startsWith('one[31m\n\ttwo\nthree\n\n')).toBe(true);
  });

  test('characters that hide or reverse text are removed', async () => {
    const email = await deliver({ name: 'Ada\u202e\u200b Lovelace\u2066', message: 'invoice\u202Efdp.exe \ufeffsee\u2060 it' });
    expect(email.subject).toBe('Portfolio inquiry from Ada Lovelace');
    expect(email.text.startsWith('invoicefdp.exe see it\n\n')).toBe(true);
  });

  test('a 5,000-character message is accepted however its line breaks are sent', async () => {
    const lines = Array(1000).fill('abcd').join('\r\n'); // 4,999 characters once CRLF counts as one
    expect((await deliver({ message: lines + 'e' })).text).toContain('abcd\nabcd');
  });

  test.each([
    ['plus tags and subdomains', 'ada.l+site@mail.example.co.uk'],
  ])('an address with %s is accepted and used as the reply address', async (_label, email) => {
    expect((await deliver({ email })).reply_to).toBe(email);
  });

  test.each([
    ['two addresses', 'ada@example.com,eve@example.com'],
    ['a comma in the name part', 'ada,eve@example.com'],
    ['a display name', 'Ada <ada@example.com>'],
    ['quotes', '"ada"@example.com'],
    ['a space', 'ada @example.com'],
    ['a header on a second line', 'ada@example.com\r\nBcc: eve@example.com'],
    ['no dot in the domain', 'ada@localhost'],
    ['more than 254 characters', 'a'.repeat(243) + '@example.com'],
  ])('an address with %s is refused with 400', async (_label, email) => {
    fetch.mockResolvedValueOnce(verified());
    const res = mockRes();
    await handler(req({ ...goodBody, email }), res);
    expect(res.statusCode).toBe(400);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('a field sent twice (an array) or as an object counts as empty', async () => {
    for (const over of [{ name: ['Ada', 'Eve'] }, { message: { toString: 'x' } }, { email: ['ada@example.com'] }]) {
      fetch.mockResolvedValueOnce(verified());
      const res = mockRes();
      await handler(req({ ...goodBody, ...over }), res);
      expect(res.statusCode).toBe(400);
    }
    expect(fetch).toHaveBeenCalledTimes(3);
  });
});
