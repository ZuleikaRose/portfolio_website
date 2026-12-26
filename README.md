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
| `vercel.json` | Response headers: `X-Robots-Tag` on every address (large previews), `noindex` on the 404 page, `/api/` and `llms.txt`. The page's own robots meta tag allows indexing |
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

- **Links to other sites:** every one carries `rel="nofollow noopener"`, the ones written by hand in `index.html`
  and the ones `scripts/render-html.cjs` writes (`EXTERNAL`); links within the site carry no `nofollow`. A Jest
  test checks both.
- **Without JavaScript:** the page shows all its content (a `<noscript>` style reveals the sections and project
  descriptions), and the "At a glance" numbers are real in the HTML; with JavaScript they count up from 0.
- **Search and answer engines:** the JSON-LD is one graph (the site, this profile page, the person, the projects
  and the quick answers), written from `js/projects.js` so it cannot drift from the page. The "Quick Answers"
  section states only what the rest of the page says; a Jest test checks its dates and counts against the
  experience, education and certifications. The page's "last modified" date is the `<lastmod>` in
  `sitemap.xml`: change it when the content changes, then run `npm run render:html`.
- **Contact form check:** the Cloudflare Turnstile script is not in the page. `js/main.js` fetches it when the
  form comes within 800 pixels of the screen, or when someone moves into the form.
- **Analytics:** Vercel Web Analytics (cookieless) is enabled for the project; the page loads its script only on
  `alicemillage.cv`. View it in the Vercel dashboard → portfolio-website → Analytics.
- **Photo:** `assets/profile.webp` (360×360, about 12 KB) is shown in the About card. It is made from
  `assets/profile.png` (cropped from the full headshot), which the JSON-LD still names as the image:
  `ffmpeg -i assets/profile.png -c:v libwebp -quality 86 assets/profile.webp`. The "AM" monogram style
  (`.portrait-monogram`) remains as a fallback.
