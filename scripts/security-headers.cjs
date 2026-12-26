// Writes the security response headers into vercel.json, on the two rules that cover every page
// ("/" and "/(.*)") and on the API rule.
//
//   npm run render:headers      (node scripts/security-headers.cjs)
//
// The Content-Security-Policy names every place the pages may load from, and allows an inline
// <script> or <style> only by the SHA-256 hash of its exact text. So after editing an inline script
// or style in index.html or 404.html, run this again; tests/site.test.js fails when vercel.json is
// out of step. A script injected into the page matches no hash and no allowed host, so the browser
// refuses to run it. No dependencies.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const PAGES = ['index.html', '404.html'];
const PAGE_RULES = ['/', '/(.*)'];
const API_RULE = '/api/(.*)';

const TURNSTILE = 'https://challenges.cloudflare.com';   // the contact form's verification check
const AHREFS = 'https://analytics.ahrefs.com';           // Ahrefs Web Analytics
const sha256 = (text) => "'sha256-" + crypto.createHash('sha256').update(text, 'utf8').digest('base64') + "'";

/* The text of each inline <script> that runs (JSON-LD is data, not code) or each <style>, in a page. */
function inlineBlocks(html, tag) {
  const re = new RegExp('<' + tag + '\\b([^>]*)>([\\s\\S]*?)</' + tag + '>', 'g');
  return [...html.matchAll(re)]
    .filter(([, attrs]) => tag !== 'script' || (!/\bsrc=/.test(attrs) && !/\btype="application\/ld\+json"/.test(attrs)))
    .map(([, , text]) => text);
}
const hashes = (tag) => [...new Set(PAGES.flatMap((f) => inlineBlocks(read(f), tag)).map(sha256))];

function contentSecurityPolicy() {
  return [
    "default-src 'self'",
    // This site's files, its own inline scripts by hash, Turnstile and Ahrefs. No 'unsafe-inline', no eval.
    ["script-src 'self'", ...hashes('script'), TURNSTILE, AHREFS].join(' '),
    // The stylesheet, the inline styles by hash, and Google Fonts.
    ["style-src 'self'", ...hashes('style'), 'https://fonts.googleapis.com'].join(' '),
    'font-src https://fonts.gstatic.com',
    // data: is the favicon, an inline SVG.
    "img-src 'self' data:",
    // /api/contact and Vercel Web Analytics (same origin), the "Updated" dates from GitHub, Ahrefs, Turnstile.
    "connect-src 'self' https://api.github.com " + AHREFS + ' ' + TURNSTILE,
    'frame-src ' + TURNSTILE,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

const pageHeaders = () => [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy() },
  // Files are used as the type they are served with, never guessed.
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // No other site may show this one in a frame (older browsers; frame-ancestors covers the rest).
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // The page uses none of these, so nothing running in it may either.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()' },
  // A page this one opens, or that opens it, gets no handle on its window.
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];
// The API answers with JSON: nothing in a response may load or run anything.
const apiHeaders = () => [
  { key: 'Content-Security-Policy', value: "default-src 'none'; frame-ancestors 'none'" },
];

/* vercel.json's contents with the security headers set; every other header is kept as it is. */
function apply(config) {
  const out = JSON.parse(JSON.stringify(config));
  const set = (source, wanted) => {
    const rule = out.headers.find((h) => h.source === source);
    if (!rule) throw new Error('vercel.json has no headers rule for ' + source);
    const keys = wanted.map((h) => h.key);
    rule.headers = rule.headers.filter((h) => !keys.includes(h.key)).concat(wanted);
  };
  PAGE_RULES.forEach((source) => set(source, pageHeaders()));
  set(API_RULE, apiHeaders());
  return out;
}

if (require.main === module) {
  const file = path.join(root, 'vercel.json');
  const before = fs.readFileSync(file, 'utf8');
  const after = JSON.stringify(apply(JSON.parse(before)), null, 2) + '\n';
  if (after !== before) fs.writeFileSync(file, after);
  console.log(after === before ? 'vercel.json: security headers already up to date' : 'vercel.json: security headers written');
}

module.exports = { apply, contentSecurityPolicy, pageHeaders, apiHeaders, inlineBlocks, PAGES, PAGE_RULES, API_RULE };
