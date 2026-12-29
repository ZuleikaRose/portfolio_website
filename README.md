# Alice Millage · Portfolio

Personal portfolio at **https://www.alicemillage.cv**: About, Projects, Experience, Skills & Certifications and Contact.
A static site (HTML, CSS and vanilla JavaScript), hosted on Vercel (team `zuleika-llc`, project `portfolio-website`).
Every push to `main` deploys production.

## Run it locally

```bash
npm install
npm start        # http://localhost:5500
npm test         # Jest: project data, page metadata, SEO files
npm run render:html   # after editing js/projects.js: writes the content into index.html and llms.txt
npm run render:headers   # after editing an inline <script> or <style>: writes the security headers into vercel.json
```

## Where things live

| Path | What |
| --- | --- |
| `index.html` | The page, with sharing (Open Graph/Twitter) tags and JSON-LD for search. The projects, experience, skills, education, certifications, brands, quick answers and the JSON-LD are written into it, so it reads complete without JavaScript |
| `js/projects.js` | All content: projects, experience, skills, certifications, brands, the profile facts (`profile`) and the quick answers (`faq`). Edit text here, then run `npm run render:html` |
| `js/main.js` | Behaviour only: project filters and search, Details buttons, theme, animations, contact form |
| `scripts/render-html.cjs` | Writes the content in `js/projects.js` into `index.html`, between the `<!-- render:… -->` comments, and writes `llms.txt`. Jest tests fail when they are out of step |
| `llms.txt` | The page's facts as plain text for AI assistants and agents (the [llms.txt](https://llmstxt.org) layout). Generated; do not edit by hand |
| `css/styles.css` | Styles, light and dark themes |
| `404.html`, `robots.txt`, `sitemap.xml` | Custom not-found page and search engine files |
| `api/contact.js` | The contact form's endpoint, a Vercel Function: checks each message (see "Contact form security" below) and emails it through Resend |
| `vercel.json` | Response headers: `X-Robots-Tag` on every address (large previews), `noindex` on the 404 page, `/api/` and `llms.txt`, and the security headers (see "Security headers" below). The page's own robots meta tag allows indexing |
| `scripts/security-headers.cjs` | Writes the security headers into `vercel.json`, with the hash of each inline script and style in `index.html` and `404.html`. A Jest test fails when they are out of step |
| `.well-known/ard.json` | Agentic Resource Discovery manifest for AI agents (linked with `rel="ard"`): points to LiteraryWorm's catalog of MCP servers |
| `assets/og-image.png` | 1200×630 link preview image |
| `assets/Alice-Millage-Resume.pdf` | Downloadable résumé |
| `assets/src/` | HTML sources for the two files above |
| `scripts/render-assets.cjs` | Re-renders them with Playwright |
| `.github/workflows/ci.yml` | Runs the Jest tests on every push and pull request |

## Updating the résumé or preview image

Edit `assets/src/resume.html` or `assets/src/og-image.html`, then re-render with any Playwright install:

```bash
NODE_PATH=/path/to/a/project/node_modules node scripts/render-assets.cjs
```

Keep the résumé in step with `js/projects.js`, and update `<lastmod>` in `sitemap.xml`.

## Notes

- **Links to other sites:** links to the owner's own sites (literaryworm.net, literaryworm.com and zuleikallc.com) are
  followed and carry `rel="noopener"`; every other one carries `rel="nofollow noopener"`. That goes for the ones written
  by hand in `index.html` and the ones `scripts/render-html.cjs` writes (`FOLLOWED_SITES`). Links within the site carry
  no `nofollow`. A Jest test checks all of it.
- **Without JavaScript:** the page shows all its content (a `<noscript>` style reveals the sections and project
  descriptions), and the "At a glance" numbers are real in the HTML; with JavaScript they count up from 0.
- **Search and answer engines:** the JSON-LD is one graph (the site, this profile page, the person, the projects
  and the quick answers), written from `js/projects.js` so it cannot drift from the page. The "Quick Answers"
  section states only what the rest of the page says; a Jest test checks its dates and counts against the
  experience, education and certifications. The page's "last modified" date is the `<lastmod>` in
  `sitemap.xml`: change it when the content changes, then run `npm run render:html`.
- **Contact form check:** the Cloudflare Turnstile script is not in the page. `js/main.js` fetches it when the
  form comes within 800 pixels of the screen, or when someone moves into the form.
- **Contact form security:** `api/contact.js` passes a message on only after these checks, in order:
  1. It is a `POST` from this site's own page (`Origin` and `Sec-Fetch-Site`), in the form's own encoding, and
     no larger than 64 KB. A form or script on another site cannot post through a visitor's browser.
  2. The sender's address has made no more than 6 tries in 10 minutes. This count lives in one function
     instance's memory, so it slows a flood but does not stop one spread over many instances; a rate-limit
     rule in the Vercel Firewall (dashboard → portfolio-website → Firewall) covers all of them.
  3. Both honeypots are untouched: a hidden text field (`website`) and a hidden checkbox (`newsletter`), kept
     out of sight, out of the tab order and away from screen readers. A bot that sets either gets a normal
     "sent" answer and nothing is sent.
  4. Cloudflare Turnstile confirms the token (one use, five minutes, this site's hostname and the `contact`
     action). If Cloudflare cannot be reached, the message is refused.
  5. The name, email and message are text of a sensible length, the email is one plain address, and control
     characters and the invisible characters that hide or reverse text are removed.

  The message is then emailed as plain text, never HTML, so markup in it is shown and cannot run. The form
  takes no files, so nothing can be uploaded to the site or attached to the email; a link in a message is
  still a link from a stranger. The page shows every result with `textContent`, never as HTML.
- **Security headers:** `vercel.json` sends these with every page. `Content-Security-Policy` lists where the
  pages may load from (this site, Turnstile, Ahrefs, Google Fonts, the GitHub API) and allows an inline script
  or style only by the hash of its text, with no `unsafe-inline` and no `eval`: a script injected into the
  page is not run, and cannot send data to another site. The others: `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY` with `frame-ancestors 'none'` (no other site can frame this one), `Referrer-Policy`,
  `Permissions-Policy` (no camera, microphone, location, payment or USB) and `Cross-Origin-Opener-Policy`.
  Vercel adds `Strict-Transport-Security` itself. After editing an inline `<script>` or `<style>`, run
  `npm run render:headers`, or the browser will block it; so will an `onclick`-style attribute, a `style`
  attribute, or a script from a host the policy does not name. `npm start` sends none of these headers, so
  check such changes on a Vercel preview. The Vercel Toolbar on previews is blocked by the policy.
- **Analytics:** Vercel Web Analytics (cookieless) is enabled for the project; the page loads its script only on
  `alicemillage.cv`. View it in the Vercel dashboard → portfolio-website → Analytics.
- **Photo:** `assets/profile.webp` (360×360, about 12 KB) is shown in the About card. It is made from
  `assets/profile.png` (cropped from the full headshot), which the JSON-LD still names as the image:
  `ffmpeg -i assets/profile.png -c:v libwebp -quality 86 assets/profile.webp`. The "AM" monogram style
  (`.portrait-monogram`) remains as a fallback.
