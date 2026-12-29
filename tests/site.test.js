const fs = require('fs');
const path = require('path');
const P = require('../js/projects.js');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html').replace(/<!--[\s\S]*?-->/g, '');
const { render, structuredData, llmsTxt, esc, externalAttrs } = require('../scripts/render-html.cjs');
const count = (re) => (html.match(re) || []).length;
// The page's structured data: one JSON-LD graph, each part found by its schema.org type.
const graph = () => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
const node = (type) => graph().find((n) => n['@type'] === type);

// The page must read complete without JavaScript: scripts/render-html.cjs writes the content in
// js/projects.js into index.html, and js/main.js only adds behaviour to it.
describe('content in the HTML', () => {
  test('index.html is in step with js/projects.js (run "npm run render:html" if this fails)', () => {
    const raw = read('index.html');
    expect(render(raw) === raw).toBe(true);
  });

  test('every project, role, skill, school, certification and brand is in the HTML itself', () => {
    expect(count(/<article class="project-card" data-repo="/g)).toBe(P.projects.length);
    expect(count(/<li class="timeline-item/g)).toBe(P.experience.length);
    expect(count(/<article class="skill-card">/g)).toBe(Object.keys(P.skills).length);
    P.projects.forEach((p) => {
      expect(html).toContain('<h3>' + esc(p.title) + '</h3>');
      expect(html).toContain(esc(p.tagline));
      expect(html).toContain(esc(p.description));
      p.highlights.concat(p.tags).forEach((x) => expect(html).toContain('<li>' + esc(x) + '</li>'));
    });
    P.experience.forEach((job) => {
      expect(html).toContain('<h3>' + esc(job.role) + '</h3>');
      expect(html).toContain(esc(job.org));
      job.bullets.forEach((b) => expect(html).toContain('<li>' + esc(b) + '</li>'));
    });
    Object.values(P.skills).flat().concat(P.certifications, P.brands)
      .forEach((x) => expect(html).toContain('<li>' + esc(x) + '</li>'));
    P.education.forEach((e) => {
      expect(html).toContain('<strong>' + esc(e.school) + '</strong>');
      expect(html).toContain(esc(e.program));
    });
  });

  test('the projects appear in the order of js/projects.js, each with its own cover', () => {
    const repos = [...html.matchAll(/<article class="project-card" data-repo="([^"]+)">\s*<div class="project-cover c(\d+)"/g)];
    expect(repos.map((m) => m[1])).toEqual(P.projects.map((p) => p.repo));
    expect(repos.map((m) => Number(m[2]))).toEqual(P.projects.map((p) => p.cover));
  });

  test('js/main.js builds none of it: it filters the cards and wires the Details buttons', () => {
    const main = read('js/main.js');
    // The one element it creates is the script tag for the contact form's verification check.
    expect(main).not.toMatch(/createElement\((?!'script'\))|innerHTML|replaceChildren|\.append\(/);
    expect(main).toContain("card.hidden = !shown.includes(card.dataset.repo)");
    expect(read('css/styles.css')).toMatch(/\.project-card\[hidden\]\s*\{\s*display:\s*none/);
  });

  test('without JavaScript every section and project description shows', () => {
    const noscript = read('index.html').match(/<noscript><style>([^<]*)<\/style><\/noscript>/)[1];
    expect(noscript).toContain('.reveal { opacity: 1; transform: none; }');
    expect(noscript).toContain('.project-desc[hidden] { display: block; }');
  });

  test('says how many projects there are', () => {
    expect(P.projects).toHaveLength(6);
    expect(html).toContain("Six projects I'm proud of");
  });
});

describe('project notes', () => {
  test('a liveNote only appears on a project with a live link', () => {
    P.projects.filter((p) => p.liveNote).forEach((p) => expect(p.live).toMatch(/^https:\/\//));
  });
});

describe('experience timeline', () => {
  test('shows the whole career history, from the newest role back to the Air Force, with nothing behind a button', () => {
    const main = read('js/main.js');
    expect(main).not.toMatch(/VISIBLE|timeline-more|career history/);
    expect(read('css/styles.css')).not.toContain('timeline-more');
    expect(P.experience).toHaveLength(9);
    expect(count(/<li class="timeline-item/g)).toBe(9);
    expect(html).not.toMatch(/<li class="timeline-item[^>]*hidden/);
    expect(P.experience[5]).toMatchObject({ org: 'BNY Mellon', role: 'Asset Servicing Undergraduate Intern' });
    expect(P.experience[8]).toMatchObject({ org: 'United States Air Force, Pacific Air Forces', role: 'Aerospace Medical Technician' });
  });
});

// Short answers to the questions people and answer engines ask, shown on the page and repeated,
// word for word, in the structured data and llms.txt.
describe('quick answers', () => {
  test('each question and answer is on the page and in the JSON-LD', () => {
    expect(P.faq.length).toBeGreaterThanOrEqual(4);
    expect(count(/<div class="faq-item">/g)).toBe(P.faq.length);
    P.faq.forEach((f) => {
      expect(html).toContain('<h3>' + esc(f.q) + '</h3>');
      expect(html).toContain('<p>' + esc(f.a) + '</p>');
    });
    expect(node('FAQPage').mainEntity.map((q) => [q.name, q.acceptedAnswer.text])).toEqual(P.faq.map((f) => [f.q, f.a]));
    expect(html).toContain('<section id="faq" class="section container reveal">');
    expect(html).toContain('<li><a href="#faq">FAQ</a></li>');
  });

  test('the answers agree with the rest of the page', () => {
    const answers = P.faq.map((f) => f.a).join(' ');
    const job = (org) => P.experience.find((j) => j.org === org);
    // The availability in the hero, and the email on the contact link.
    expect(html).toContain('</span>' + esc(P.profile.availability) + '</p>');
    expect(answers).toContain('available for client projects and open to full-time roles');
    expect(answers).toContain(P.profile.email);
    expect(html).toContain('href="mailto:' + P.profile.email + '"');
    // The dates and counts quoted come from the experience and the certifications.
    expect(job('LiteraryWorm').start).toBe('Oct 2026');
    expect(answers).toContain('audiobooks, founded in October 2026');
    expect(job('LiteraryWorm AI').start).toBe('Nov 2026');
    expect(answers).toContain('founded in November 2026');
    const airForce = P.experience.find((j) => /Air Force/.test(j.org));
    expect(answers).toContain(airForce.role + ' from ' + airForce.start.slice(-4) + ' to ' + airForce.end.slice(-4));
    expect([job('BNY Mellon').start.slice(-4), job('BNY Mellon').end.slice(-4)]).toEqual(['2013', '2016']);
    expect(answers).toContain('BNY Mellon from 2013 to 2016');
    expect(P.certifications).toHaveLength(8);
    expect(answers).toContain('eight Anthropic AI certifications');
    expect(P.education[0]).toMatchObject({ school: 'Code Platoon', program: 'AI Full-Stack Software Engineer', dates: 'Oct 5, 2026 – May 14, 2027' });
    expect(answers).toContain('Code Platoon’s AI Full-Stack Software Engineer program (October 5, 2026 to May 14, 2027)');
  });
});

// A plain-text summary of the page for AI assistants and agents (llmstxt.org layout).
describe('llms.txt', () => {
  const llms = read('llms.txt');

  test('is in step with js/projects.js and the page (run "npm run render:html" if this fails)', () => {
    expect(llmsTxt(read('index.html')) === llms).toBe(true);
  });

  test('has a title, a summary in a quote, the facts, then sections of links', () => {
    const lines = llms.split('\n');
    expect(lines[0]).toBe('# Alice Millage');
    expect(lines[2]).toBe('> ' + P.profile.summary + ' ' + P.profile.availability);
    expect(lines.filter((l) => l.startsWith('#'))).toEqual(['# Alice Millage', '## Projects', '## Links']);
    // Under each "##" heading, every line is a link followed by a note.
    llms.split(/^## .*$/m).slice(1).forEach((section) => {
      section.trim().split('\n').forEach((l) => expect(l).toMatch(/^- \[[^\]]+\]\(https:\/\/[^)\s]+\): \S/));
    });
    P.projects.forEach((p) => expect(llms).toContain('- [' + p.title + ']('));
    P.faq.forEach((f) => expect(llms).toContain('- ' + f.q + ' ' + f.a));
    P.experience.forEach((j) => expect(llms).toContain('- ' + j.role + ', ' + j.org + ' ('));
    P.certifications.forEach((c) => expect(llms).toContain(c));
  });

  test('is linked from the page, kept out of search results, and no crawler is turned away', () => {
    expect(html).toContain('<link rel="alternate" type="text/markdown" href="/llms.txt"');
    const { headers } = JSON.parse(read('vercel.json'));
    const order = headers.map((h) => h.source);
    expect(headers.find((h) => h.source === '/llms.txt').headers).toEqual([{ key: 'X-Robots-Tag', value: 'noindex' }]);
    expect(order.indexOf('/llms.txt')).toBeGreaterThan(order.indexOf('/(.*)'));
    expect(read('robots.txt')).toMatch(/^User-agent: \*\nAllow: \/$/m);
    expect(read('robots.txt')).not.toMatch(/Disallow: *\S/);
  });
});

describe('contact form verification', () => {
  test('the Turnstile script is not in the page: js/main.js fetches it when the form is near', () => {
    expect(read('index.html')).not.toContain('challenges.cloudflare.com');
    const main = read('js/main.js');
    expect(main).toContain("'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onContactTurnstileLoad&render=explicit'");
    expect(main).toContain('window.onContactTurnstileLoad = ');
    expect(main).toMatch(/const near = new IntersectionObserver\([\s\S]{0,200}loadTurnstile\(\);[\s\S]{0,80}near\.observe\(form\);/);
    expect(main).toContain("form.addEventListener('focusin', loadTurnstile)");
    expect(html).toContain('<div class="contact-turnstile" id="contact-turnstile"></div>');
  });
});

describe('no emoji', () => {
  // Plain arrows (↗ ↑), middle dots and dashes are text, not emoji.
  test('the pages, the stylesheet and the content carry no emoji', () => {
    const emoji = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B50}\u{2705}\u{274C}]/u;
    ['index.html', '404.html', 'css/styles.css', 'js/projects.js', 'js/main.js'].forEach((f) => {
      const found = read(f).split('\n').filter((line) => emoji.test(line));
      expect({ file: f, found }).toEqual({ file: f, found: [] });
    });
  });
});

describe('hero', () => {
  test('says what Alice is available for, with a button to the contact section', () => {
    expect(html).toContain('<p class="availability"><span class="availability-dot" aria-hidden="true"></span>Available for client projects and open to full-time roles.</p>');
    const cta = html.match(/<div class="hero-cta">[\s\S]*?<\/div>/)[0];
    expect(cta).toContain('<a class="btn btn-ghost" href="#contact">Get in touch</a>');
    expect(html).toContain('id="contact"');
    expect(html).toContain('Hiring for a full-time role?');
  });
});

describe('index.html stats', () => {
  test('shows 3 companies founded & running', () => {
    expect(html).toMatch(/data-count="3">3<\/span><p>companies founded &amp; running<\/p>/);
  });

  // No "0 years of experience" for a reader or crawler without JavaScript; with it they count up from 0.
  test('the HTML holds the real numbers, which match the content', () => {
    const stats = [...html.matchAll(/<span class="stat-num" data-count="(\d+)">(\d+)<\/span>(?:<span class="stat-suffix">\+<\/span>)?<p>([^<]+)<\/p>/g)];
    expect(stats).toHaveLength(4);
    stats.forEach(([, target, shown]) => expect(shown).toBe(target));
    const value = (label) => Number(stats.find((m) => m[3].startsWith(label))[1]);
    expect(value('brands assisted')).toBe(P.brands.length);
    expect(value('Anthropic AI certifications')).toBe(P.certifications.length);
    expect(html).toMatch(/document\.querySelectorAll\('\.stat-num'\)\.forEach\(function \(n\) \{ n\.textContent = '0'; \}\);/);
  });
});

describe('index.html metadata', () => {
  // One professional title, wherever it is stated: the page, the experience, the résumé and the sharing image.
  test('the title is WordPress & AI Full-Stack Software Engineer in Chicago, IL', () => {
    const title = 'WordPress &amp; AI Full-Stack Software Engineer';
    expect(html).toContain(`<title>Alice Millage · ${title} in Chicago, IL</title>`);
    expect(html).toContain(`<meta property="og:title" content="Alice Millage · ${title} in Chicago, IL">`);
    expect(html).toContain(`<meta name="twitter:title" content="Alice Millage · ${title} in Chicago, IL">`);
    expect(html).toContain(`<p class="eyebrow">Air Force Veteran · Founder · ${title}</p>`);
    expect(html.match(/<meta name="description" content="([^"]*)">/)[1]).toContain('WordPress &amp; AI full-stack software engineer in Chicago, IL');
    expect(html.match(/<meta name="description" content="([^"]*)">/)[1].length).toBeLessThanOrEqual(165);
    expect(P.experience.find((j) => j.org === 'Zuleika LLC').role).toBe('Owner | WordPress & AI Full-Stack Software Engineer');
    expect(html).toContain(`<h3>Owner | ${title}</h3>`);
    const resume = read('assets/src/resume.html');
    expect(resume).toContain(`<p class="title">Founder · ${title} · U.S.&nbsp;Air&nbsp;Force&nbsp;Veteran</p>`);
    expect(resume).toContain(`<strong>Owner | ${title}</strong>`);
    // Two lines in the sharing image, so the title clears the AM mark in its corner.
    expect(read('assets/src/og-image.html')).toContain(`<p class="eyebrow">Air Force Veteran · Founder<br>${title}</p>`);
    expect(html + resume).not.toMatch(/WordPress Web Developer|WordPress (?:and|&amp;) JavaScript Web Developer/i);
  });

  test('has a canonical URL and social sharing image', () => {
    expect(html).toContain('<link rel="canonical" href="https://www.alicemillage.cv/">');
    expect(html).toContain('property="og:image" content="https://www.alicemillage.cv/assets/og-image.png"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
  });

  test('its sharing image has alt text for Open Graph and X (Twitter), and the brand and headshot are named', () => {
    const alt = 'Alice Millage — Air Force veteran, founder, WordPress &amp; AI full-stack software engineer. alicemillage.cv';
    expect(html).toContain(`<meta property="og:image:alt" content="${alt}">`);
    expect(html).toContain(`<meta name="twitter:image:alt" content="${alt}">`);
    expect(html).toContain('<span class="visually-hidden"> Alice Millage, home</span>');
    expect(html).toContain('alt="Headshot of Alice Millage"');
  });

  test('has hreflang links (English and x-default) to its own address', () => {
    expect(html).toContain('<link rel="alternate" hreflang="en" href="https://www.alicemillage.cv/">');
    expect(html).toContain('<link rel="alternate" hreflang="x-default" href="https://www.alicemillage.cv/">');
  });

  test('its JSON-LD is one valid graph: the site, this profile page, the person, the projects and the quick answers', () => {
    expect(graph().map((n) => n['@type'])).toEqual(['WebSite', 'ProfilePage', 'Person', 'ItemList', 'FAQPage']);
    // It is written from js/projects.js, like the rest of the content.
    expect(graph()).toEqual(structuredData(read('index.html'))['@graph']);
    // Every reference between the parts points at a part that exists.
    const ids = graph().map((n) => n['@id']);
    const refs = JSON.stringify(graph()).match(/\{"@id":"[^"]+"\}/g).map((r) => JSON.parse(r)['@id']);
    expect(refs.length).toBeGreaterThan(5);
    refs.forEach((r) => expect(ids).toContain(r));
    // No text in it can close the script element early.
    expect(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]).not.toContain('<');

    const person = node('Person');
    expect(person.name).toBe('Alice Millage');
    expect(person.jobTitle).toBe('Owner | WordPress & AI Full-Stack Software Engineer');
    expect(person.worksFor.map((o) => o.name).sort()).toEqual(['LiteraryWorm', 'LiteraryWorm AI', 'Zuleika LLC']);
    expect(person.sameAs).toEqual(['https://www.linkedin.com/in/alice-millage-002661392/', 'https://github.com/ZuleikaRose']);
    expect(person.hasCredential.map((c) => c.name)).toEqual(P.certifications);
    expect(person.alumniOf.map((s) => s.name)).toEqual(P.education.map((e) => e.school));
    expect(node('ProfilePage').mainEntity).toEqual({ '@id': person['@id'] });
    expect(node('ProfilePage').dateModified).toBe(read('sitemap.xml').match(/<lastmod>([^<]+)<\/lastmod>/)[1]);
  });

  test('the projects in the JSON-LD are the ones on the page, in order, and no private repository is linked', () => {
    const list = node('ItemList');
    expect(list.numberOfItems).toBe(P.projects.length);
    expect(list.itemListElement.map((i) => i.item.name)).toEqual(P.projects.map((p) => p.title));
    expect(list.itemListElement.map((i) => i.position)).toEqual(P.projects.map((p, i) => i + 1));
    list.itemListElement.forEach((i) => expect(i.item.url).toMatch(/^https:\/\//));
    const privateRepos = P.projects.filter((p) => p.private);
    expect(privateRepos.length).toBeGreaterThan(0);
    privateRepos.forEach((p) => {
      expect(JSON.stringify(graph())).not.toContain(P.repoUrl(p));
      expect(read('llms.txt')).not.toContain(P.repoUrl(p));
    });
  });

  test('says it is a profile when shared (Open Graph), and names its author', () => {
    expect(html).toContain('<meta property="og:type" content="profile">');
    expect(html).toContain('<meta property="profile:first_name" content="Alice">');
    expect(html).toContain('<meta property="profile:last_name" content="Millage">');
    expect(html).toContain('<meta name="author" content="Alice Millage">');
  });

  // The About card shows it at 112 to 120 CSS pixels; the PNG it was made from is 255 KB.
  test('the headshot is a small WebP file', () => {
    expect(html).toContain('<img src="assets/profile.webp" alt="Headshot of Alice Millage" width="120" height="120"');
    expect(fs.statSync(path.join(root, 'assets/profile.webp')).size).toBeLessThan(30 * 1024);
  });

  test('every local asset it links to exists', () => {
    const refs = [...html.matchAll(/(?:href|src)="((?:assets|css|js)\/[^"]+)"/g)].map((m) => m[1]);
    expect(refs.length).toBeGreaterThan(0);
    refs.forEach((r) => expect(fs.existsSync(path.join(root, r))).toBe(true));
  });
});

describe('SEO files', () => {
  test('robots.txt points at the sitemap', () => {
    expect(read('robots.txt')).toContain('Sitemap: https://www.alicemillage.cv/sitemap.xml');
  });

  test('sitemap lists the home page', () => {
    expect(read('sitemap.xml')).toContain('<loc>https://www.alicemillage.cv/</loc>');
  });

  test('the page has a robots meta tag allowing indexing with large previews; the 404 page says noindex', () => {
    expect(html).toContain('<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">');
    expect(read('404.html')).toContain('<meta name="robots" content="noindex">');
  });

  test('vercel.json sends an X-Robots-Tag header on every address, and noindex on the 404 page and the API', () => {
    const { headers } = JSON.parse(read('vercel.json'));
    const tag = (source) => headers.filter((h) => h.source === source).flatMap((h) => h.headers).find((h) => h.key === 'X-Robots-Tag')?.value;
    const previews = 'max-image-preview:large, max-snippet:-1, max-video-preview:-1';
    // Vercel's catch-all doesn't always match the bare home page, so "/" has its own rule.
    expect(tag('/')).toBe(previews);
    expect(tag('/(.*)')).toBe(previews);
    // A later rule for the same header replaces the catch-all.
    const order = headers.map((h) => h.source);
    expect(tag('/404.html')).toBe('noindex');
    expect(tag('/api/(.*)')).toBe('noindex');
    expect(order.indexOf('/404.html')).toBeGreaterThan(order.indexOf('/(.*)'));
    expect(order.indexOf('/api/(.*)')).toBeGreaterThan(order.indexOf('/(.*)'));
  });

  // Search engines may follow the links to the owner's three sites and those within this one; every other link is nofollow.
  test('links to the owner’s three sites are followed, links to any other site are nofollow, and links within the site are followed', () => {
    const FOLLOWED = ['literaryworm.net', 'literaryworm.com', 'zuleikallc.com'];
    const isFollowed = (href) => FOLLOWED.includes(new URL(href).hostname.replace(/^www\./, ''));
    const isExternal = (href) => /^(?:https?:)?\/\//i.test(href) && !/^(?:https?:)?\/\/(?:www\.)?alicemillage\.cv(?:[/?#]|$)/i.test(href);
    const external = [];
    for (const f of ['index.html', '404.html']) {
      const page = read(f).replace(/<!--[\s\S]*?-->/g, '');
      for (const [tag] of page.matchAll(/<a\s[^>]*>/g)) {
        const href = tag.match(/\shref="([^"]*)"/)[1];
        const rel = (tag.match(/\srel="([^"]*)"/) || [, ''])[1].split(/\s+/);
        if (isExternal(href)) {
          external.push(href);
          expect({ href, nofollow: rel.includes('nofollow') }).toEqual({ href, nofollow: !isFollowed(href) });
          expect({ href, noopener: rel.includes('noopener') }).toEqual({ href, noopener: true });
        } else {
          expect({ href, nofollow: rel.includes('nofollow') }).toEqual({ href, nofollow: false });
        }
      }
    }
    // 10 written by hand, and the ones scripts/render-html.cjs writes: live sites, GitHub code, employers.
    const generated = [...P.projects.map((p) => p.live), ...P.projects.filter((p) => !p.private).map(P.repoUrl), ...P.experience.map((j) => j.url)].filter(Boolean);
    expect(generated).toHaveLength(11);
    generated.forEach((url) => expect({ url, external: isExternal(url), linked: external.includes(url) }).toEqual({ url, external: true, linked: true }));
    expect(external).toHaveLength(10 + generated.length);
    expect(external.join(' ')).not.toContain('/blog');
    // Each of the three is there, and nothing but them is followed.
    expect([...new Set(external.filter(isFollowed).map((href) => new URL(href).hostname.replace(/^www\./, '')))].toSorted()).toEqual(FOLLOWED.toSorted());
    expect(html).not.toContain('zuleikallc.com/blog');

    expect(read('js/main.js')).not.toMatch(/\brel\b|_blank/);
  });

  test.each([
    ['https://literaryworm.net/', 'noopener'], ['https://www.literaryworm.com', 'noopener'], ['https://zuleikallc.com/#contact', 'noopener'],
    ['https://github.com/ZuleikaRose', 'nofollow noopener'], ['https://literaryworm.net.example.com/', 'nofollow noopener'], ['https://example.com/?to=zuleikallc.com', 'nofollow noopener'], ['https://notliteraryworm.com', 'nofollow noopener'],
  ])('a generated link to %s has rel="%s" and opens a new tab', (url, rel) => {
    expect(externalAttrs(url)).toBe(`target="_blank" rel="${rel}"`);
  });

  test('there is a custom 404 page', () => {
    expect(read('404.html')).toContain('Page not found');
  });

  // Agentic Resource Discovery (spec v0.91): an `entries` array, each with an identifier, a display
  // name, a media type and exactly one of url or data; linked from the page with rel="ard".
  test('the ARD manifest is valid and linked', () => {
    const ard = JSON.parse(read('.well-known/ard.json'));
    expect(ard.entries.length).toBeGreaterThan(0);
    for (const e of ard.entries) {
      expect(e.identifier).toMatch(/^urn:air:www\.alicemillage\.cv:[a-z-]+$/);
      expect(typeof e.displayName).toBe('string');
      expect(e.type).toMatch(/^application\/[a-z0-9.+-]+$/);
      expect('url' in e).not.toBe('data' in e);
      expect(e.representativeQueries.length).toBeGreaterThanOrEqual(2);
      expect(e.representativeQueries.length).toBeLessThanOrEqual(5);
    }
    expect(html).toContain('<link rel="ard" href="/.well-known/ard.json"');
  });

  // display=optional: the web fonts never swap in after the first paint, so the hero doesn't shift.
  test('the web fonts load without a late swap', () => {
    for (const f of ['index.html', '404.html']) {
      expect(read(f)).toContain('display=optional');
      expect(read(f)).not.toContain('display=swap');
    }
  });
});

describe('education', () => {
  test('lists Code Platoon and Post University with their details', () => {
    const cp = P.education.find((e) => e.school === 'Code Platoon');
    expect(cp).toMatchObject({ program: 'AI Full-Stack Software Engineer', dates: 'Oct 5, 2026 – May 14, 2027' });
    expect(cp.details).toContain('Python, Django, React, PostgreSQL, Supabase');
    expect(cp.details).toContain('Project: LiteraryWorm');
    const post = P.education.find((e) => e.school === 'Post University');
    expect(post).toMatchObject({ program: 'Computer and Information Sciences, General', dates: '2024' });
    expect(post.details).toContain('128+ credits');
    expect(html).toContain('id="edu-list"');
  });

  test('the résumé includes the LiteraryWorm AI role and project', () => {
    const resume = read('assets/src/resume.html');
    expect(resume).toContain('Owner of LiteraryWorm AI, LiteraryWorm and Zuleika LLC');
    expect(resume).toContain('Nov 2026 – Present · Chicago, IL</span></div>\n  <div class="org">LiteraryWorm AI — literaryworm.net</div>');
    expect(resume).toContain('<li><b>LiteraryWorm AI</b> — React, TypeScript, Vite, Supabase, Vercel, Stripe, Claude API, OpenAI</li>');
  });

  test.each(['LiteraryWorm AI', 'LiteraryWorm', 'Zuleika LLC'])('the résumé and the page give the same bullet points for %s', (org) => {
    const resume = read('assets/src/resume.html');
    const list = resume.split(`<div class="org">${org} — `)[1].split('</ul>')[0];
    const onResume = [...list.matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    expect(onResume).toEqual(P.experience.find((e) => e.org === org).bullets);
  });

  test('the sharing image names LiteraryWorm AI', () => {
    expect(read('assets/src/og-image.html')).toContain('Owner of LiteraryWorm AI, LiteraryWorm &amp; Zuleika LLC');
  });

  test('the companies are named in one order everywhere: LiteraryWorm AI, LiteraryWorm, Zuleika LLC', () => {
    const order = 'Owner of LiteraryWorm AI, LiteraryWorm and Zuleika LLC';
    expect(html.match(/<meta name="description" content="([^"]*)">/)[1]).toContain(order);
    expect(P.profile.summary).toContain(order);
    expect(P.faq[0].a).toContain(order);
    const lead = html.match(/<p class="lead">([\s\S]*?)<\/p>/)[1];
    expect(lead.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim())
      .toBe('For modern businesses, as Owner of LiteraryWorm AI, LiteraryWorm and Zuleika LLC, based in Chicago.');
    expect(html).toContain('Owner of <strong>LiteraryWorm AI</strong>, <strong>LiteraryWorm</strong> and <strong>Zuleika LLC</strong>');
    const card = html.match(/companies: \[([\s\S]*?)\]/)[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
    expect(card).toBe("'LiteraryWorm AI', 'LiteraryWorm', 'Zuleika LLC'");
    expect(html).not.toContain('LiteraryWorm, LiteraryWorm AI and Zuleika LLC');
    expect(read('llms.txt')).not.toContain('LiteraryWorm, LiteraryWorm AI and Zuleika LLC');
  });

  test('the résumé lists the same certifications as the page', () => {
    const resume = read('assets/src/resume.html');
    const line = resume.match(/<h2>Certifications<\/h2>\s*<p>([^<]*)<\/p>/)[1];
    expect(line.split(' · ')).toEqual(P.certifications);
    expect(P.certifications).toEqual([
      'Claude Code in Action', 'Claude Code 101', 'Claude 101', 'Claude Platform 101',
      'Introduction to Subagents', 'Introduction to Claude Cowork', 'AI Capabilities and Limitations',
      'AI Fluency for Students'
    ]);
  });

  test('the résumé contact line links literaryworm.net', () => {
    const contact = read('assets/src/resume.html').match(/<div class="contact">([\s\S]*?)<\/div>/)[1];
    expect(contact).toContain('<a href="https://literaryworm.net">literaryworm.net</a>');
  });

  test('Django is listed under Backend skills on the site and résumé', () => {
    expect(P.skills.Backend).toContain('Django');
    expect(read('assets/src/resume.html')).toMatch(/Back end &amp; data:<\/b>[^<]*Django/);
  });

  test('Docker is listed in skills, the résumé and the JSON-LD knowsAbout', () => {
    expect(P.skills['Cloud & DevOps']).toContain('Docker');
    expect(read('assets/src/resume.html')).toMatch(/Cloud &amp; quality:<\/b>[^<]*Docker/);
    expect(node('Person').knowsAbout).toContain('Docker');
  });

  test('Python is in the résumé and the JSON-LD knowsAbout', () => {
    expect(read('assets/src/resume.html')).toMatch(/Back end &amp; data:<\/b>[^<]*Python/);
    expect(node('Person').knowsAbout).toContain('Python');
  });

  test('CPA: Crypto Portfolio App lists Python on the site and résumé', () => {
    expect(P.projects.find((p) => p.title === 'CPA: Crypto Portfolio App').tags).toContain('Python');
    expect(read('assets/src/resume.html')).toMatch(/CPA: Crypto Portfolio App<\/b>[^<]*Python/);
  });

  test('LiteraryWorm is listed as a project', () => {
    expect(P.projects.some((p) => p.title === 'LiteraryWorm')).toBe(true);
  });

  test('the résumé source has the Education entries and no photo', () => {
    const resume = read('assets/src/resume.html');
    expect(resume).toContain('<h2>Education</h2>');
    expect(resume).toContain('Post University');
    expect(resume).toContain('128+ credits');
    expect(resume).toContain('AI Full-Stack Software Engineer');
    expect(resume).toContain('Oct 5, 2026 – May 14, 2027');
    expect(resume.replace(/<[^>]+>/g, '')).toContain('Python, Django, React, PostgreSQL, Supabase · Project: LiteraryWorm');
    expect(resume).toContain('Computer and Information Sciences, General');
    expect(resume).not.toMatch(/<img\b/);
    expect(resume).not.toContain('120+');
  });
});

describe('contact form honeypot', () => {
  const html = read('index.html');
  const form = html.match(/<form[^>]*id="contact-form"[\s\S]*?<\/form>/)[0];

  test('has a hidden, unfocusable website field outside the tab order', () => {
    const wrap = form.match(/<div class="contact-hp" aria-hidden="true">[\s\S]*?<\/div>/);
    expect(wrap).not.toBeNull();
    expect(wrap[0]).toMatch(/<input name="website"[^>]*tabindex="-1"[^>]*autocomplete="off"/);
  });

  // A second trap of another kind: a box a person never sees, for bots that tick every box.
  test('has a hidden, unfocusable newsletter checkbox beside it, and the API treats both as traps', () => {
    const wrap = form.match(/<div class="contact-hp" aria-hidden="true">[\s\S]*?<\/div>/)[0];
    expect(wrap).toMatch(/<input name="newsletter" type="checkbox" tabindex="-1" autocomplete="off">/);
    expect(read('api/contact.js')).toContain("const HONEYPOT_FIELDS = ['website', 'newsletter'];");
    // Nothing else in the form is hidden this way, and neither trap is required.
    expect((form.match(/tabindex="-1"/g) || []).length).toBe(2);
    expect(wrap).not.toMatch(/required/);
  });

  test('is hidden off-screen by the stylesheet', () => {
    expect(read('css/styles.css')).toMatch(/\.contact-hp\s*\{[^}]*left:\s*-10000px/);
  });

  test('is skipped by client-side validation', () => {
    expect(read('js/main.js')).toContain("f.closest('.contact-hp')");
  });
});

describe('contact form markup', () => {
  const form = read('index.html').match(/<form[^>]*id="contact-form"[\s\S]*?<\/form>/)[0];

  // Without the script, a form with no method would put the name, email and message in the address bar.
  test('posts to the API even if the script never runs, and says what to do without JavaScript', () => {
    expect(form).toMatch(/^<form class="contact-form" id="contact-form" method="post" action="\/api\/contact" novalidate>/);
    expect(form).toContain('<noscript><p class="form-note">This form needs JavaScript for its spam check. Please email <a href="mailto:' + P.profile.email + '">' + P.profile.email + '</a> instead.</p></noscript>');
  });

  test('each field has the length limit the API enforces', () => {
    expect(read('api/contact.js')).toContain('const LIMITS = { name: 200, email: 254, message: 5000 };');
    expect(form).toContain('<input name="name" autocomplete="name" maxlength="200" required>');
    expect(form).toContain('<input name="email" type="email" autocomplete="email" maxlength="254" required>');
    expect(form).toContain('<textarea name="message" rows="4" maxlength="5000" required></textarea>');
  });

  test('takes no files, and the script shows every result as text', () => {
    expect(form).not.toMatch(/type="file"|enctype=/);
    const main = read('js/main.js');
    expect(main).toContain("fetch('/api/contact', { method: 'POST', body: new URLSearchParams(data) })");
    expect(main).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/);
    expect(main).toContain("['rate_limited', 'Too many tries from this connection.");
    expect(main).toContain("script.addEventListener('error', () => {");
  });
});

// vercel.json sends these with every page. The Content-Security-Policy is the one that stops an
// injected script: it lists where the pages may load from and allows inline code only by its hash.
describe('security headers', () => {
  const security = require('../scripts/security-headers.cjs');
  const config = JSON.parse(read('vercel.json'));
  const rule = (source) => Object.fromEntries(config.headers.find((h) => h.source === source).headers.map((h) => [h.key, h.value]));
  const csp = Object.fromEntries(rule('/(.*)')['Content-Security-Policy'].split('; ').map((d) => [d.split(' ')[0], d.split(' ').slice(1)]));
  const pages = security.PAGES.map((f) => read(f));

  test('vercel.json is in step with the pages (run "npm run render:headers" if this fails)', () => {
    expect(security.apply(config)).toEqual(config);
    expect(read('vercel.json')).toBe(JSON.stringify(config, null, 2) + '\n');
  });

  test('every page gets the full set, on the home page rule and the catch-all alike', () => {
    for (const source of ['/', '/(.*)']) {
      expect(rule(source)).toMatchObject({
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
        'Cross-Origin-Opener-Policy': 'same-origin',
      });
      expect(rule(source)['Content-Security-Policy']).toBe(rule('/(.*)')['Content-Security-Policy']);
    }
    expect(rule('/api/(.*)')['Content-Security-Policy']).toBe("default-src 'none'; frame-ancestors 'none'");
  });

  test('the policy allows no inline code except by hash, no eval, no plugins, no framing and no wildcard', () => {
    const policy = rule('/(.*)')['Content-Security-Policy'];
    expect(policy).not.toMatch(/unsafe-inline|unsafe-eval|unsafe-hashes|\*|http:/);
    expect(csp['default-src']).toEqual(["'self'"]);
    expect(csp['object-src']).toEqual(["'none'"]);
    expect(csp['base-uri']).toEqual(["'self'"]);
    expect(csp['form-action']).toEqual(["'self'"]);
    expect(csp['frame-ancestors']).toEqual(["'none'"]);
    expect(csp['img-src']).toEqual(["'self'", 'data:']);
    // Only script-src and style-src carry hashes, and data: is allowed for images alone.
    Object.entries(csp).forEach(([directive, sources]) => {
      if (directive !== 'img-src') expect({ directive, data: sources.includes('data:') }).toEqual({ directive, data: false });
    });
  });

  test('each inline script and style in the pages is allowed by its own hash, and nothing else is', () => {
    const hash = (text) => "'sha256-" + require('crypto').createHash('sha256').update(text, 'utf8').digest('base64') + "'";
    const scripts = pages.flatMap((html) => security.inlineBlocks(html, 'script'));
    const styles = pages.flatMap((html) => security.inlineBlocks(html, 'style'));
    // index.html: the theme and fonts, the stats and the analytics loader; 404.html: the theme.
    expect(scripts).toHaveLength(4);
    expect(styles).toHaveLength(2);
    expect(csp['script-src'].filter((x) => x.startsWith("'sha256-")).sort()).toEqual(scripts.map(hash).sort());
    expect(csp['style-src'].filter((x) => x.startsWith("'sha256-")).sort()).toEqual(styles.map(hash).sort());
    // The structured data is not code and needs no hash.
    scripts.forEach((text) => expect(text).not.toContain('"@context"'));
  });

  test('the pages have nothing the policy would block: no event-handler or style attributes, no javascript: links', () => {
    pages.forEach((html, i) => {
      const markup = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[\s\S]*?<\/script>/g, '');
      const blocked = markup.match(/<[a-z][^>]*\s(?:on[a-z]+|style)\s*=[^>]*>|javascript:/gi) || [];
      expect({ page: security.PAGES[i], blocked }).toEqual({ page: security.PAGES[i], blocked: [] });
    });
    // The web fonts' stylesheet is switched on by the hashed inline script, not by an onload attribute.
    expect(read('index.html')).toMatch(/&display=optional" rel="stylesheet" media="print" id="web-fonts">/);
    expect(read('index.html')).toContain("const fonts = document.getElementById('web-fonts');");
  });

  test('every other site the pages load from is named, and only those', () => {
    const origin = (url) => new URL(url).origin;
    const main = read('js/main.js');
    const turnstile = origin(main.match(/const TURNSTILE_SRC = '([^']+)'/)[1]);
    const scriptHosts = pages.flatMap((html) => [...html.matchAll(/<script[^>]*\ssrc="(https:[^"]+)"/g)].map((m) => origin(m[1])));
    const styleHosts = pages.flatMap((html) => [...html.matchAll(/<link href="(https:[^"]+)"[^>]*rel="stylesheet"/g)].map((m) => origin(m[1])));
    const fetchHosts = [...main.matchAll(/fetch\('(https:[^']+)'/g)].map((m) => origin(m[1]));
    expect([...new Set(scriptHosts)]).toEqual(['https://analytics.ahrefs.com']);
    expect([...new Set(styleHosts)]).toEqual(['https://fonts.googleapis.com']);
    expect(fetchHosts).toEqual(['https://api.github.com']);
    const hosts = (directive) => csp[directive].filter((x) => x.startsWith('https:')).sort();
    expect(hosts('script-src')).toEqual([...new Set(scriptHosts), turnstile].sort());
    expect(hosts('frame-src')).toEqual([turnstile]);
    expect(hosts('style-src')).toEqual([...new Set(styleHosts)]);
    expect(hosts('font-src')).toEqual(['https://fonts.gstatic.com']);
    expect(hosts('connect-src')).toEqual([...new Set(scriptHosts), ...fetchHosts, turnstile].sort());
    expect(csp['script-src']).toContain("'self'");
    expect(csp['connect-src']).toContain("'self'");
  });
});
