const fs = require('fs');
const path = require('path');
const P = require('../js/projects.js');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html').replace(/<!--[\s\S]*?-->/g, '');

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
    expect(P.experience[5]).toMatchObject({ org: 'BNY Mellon', role: 'Asset Servicing Undergraduate Intern' });
    expect(P.experience[8]).toMatchObject({ org: 'United States Air Force, Pacific Air Forces', role: 'Aerospace Medical Technician' });
  });
});

describe('index.html stats', () => {
  test('shows 3 companies founded & running', () => {
    expect(html).toMatch(/data-count="3">0<\/span><p>companies founded &amp; running<\/p>/);
  });
});

describe('index.html metadata', () => {
  test('has a canonical URL and social sharing image', () => {
    expect(html).toContain('<link rel="canonical" href="https://www.alicemillage.cv/">');
    expect(html).toContain('property="og:image" content="https://www.alicemillage.cv/assets/og-image.png"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
  });

  test('its sharing image has alt text for Open Graph and X (Twitter), and the brand and headshot are named', () => {
    const alt = 'Alice Millage — Air Force veteran, founder and web developer. alicemillage.cv';
    expect(html).toContain(`<meta property="og:image:alt" content="${alt}">`);
    expect(html).toContain(`<meta name="twitter:image:alt" content="${alt}">`);
    expect(html).toContain('<span class="visually-hidden"> Alice Millage, home</span>');
    expect(html).toContain('alt="Headshot of Alice Millage"');
  });

  test('has hreflang links (English and x-default) to its own address', () => {
    expect(html).toContain('<link rel="alternate" hreflang="en" href="https://www.alicemillage.cv/">');
    expect(html).toContain('<link rel="alternate" hreflang="x-default" href="https://www.alicemillage.cv/">');
  });

  test('its JSON-LD is valid JSON describing a Person', () => {
    const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
    const data = JSON.parse(json);
    expect(data['@type']).toBe('Person');
    expect(data.name).toBe('Alice Millage');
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

  // rel="nofollow" on every link to another site, and on no link within this one.
  test('links to other sites are nofollow, and links within the site are not', () => {
    const isExternal = (href) => /^(?:https?:)?\/\//i.test(href) && !/^(?:https?:)?\/\/(?:www\.)?alicemillage\.cv(?:[/?#]|$)/i.test(href);
    const external = [];
    for (const f of ['index.html', '404.html']) {
      const page = read(f).replace(/<!--[\s\S]*?-->/g, '');
      for (const [tag] of page.matchAll(/<a\s[^>]*>/g)) {
        const href = tag.match(/\shref="([^"]*)"/)[1];
        const rel = (tag.match(/\srel="([^"]*)"/) || [, ''])[1].split(/\s+/);
        if (isExternal(href)) {
          external.push(href);
          expect({ href, nofollow: rel.includes('nofollow') }).toEqual({ href, nofollow: true });
          expect({ href, noopener: rel.includes('noopener') }).toEqual({ href, noopener: true });
        } else {
          expect({ href, nofollow: rel.includes('nofollow') }).toEqual({ href, nofollow: false });
        }
      }
    }
    expect(external).toHaveLength(10);
    expect(external.join(' ')).not.toContain('/blog');
    expect(html).not.toContain('zuleikallc.com/blog');

    // The links js/main.js builds (live sites, GitHub code, employers) all go to other sites.
    const main = read('js/main.js');
    expect(main).toContain("const EXTERNAL_REL = 'nofollow noopener';");
    const built = [...main.matchAll(/el\('a', \{[^}]*\}/g)].map((m) => m[0]);
    expect(built).toHaveLength(3);
    built.forEach((a) => expect(a).toMatch(/target: '_blank', rel: EXTERNAL_REL\b/));
    expect(main).not.toMatch(/rel: '/);
    [...P.projects.map((p) => p.live), ...P.projects.map(P.repoUrl), ...P.experience.map((j) => j.url)]
      .filter(Boolean)
      .forEach((url) => expect({ url, external: isExternal(url) }).toEqual({ url, external: true }));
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
    expect(cp).toMatchObject({ program: 'AI Full-Stack Software Engineer', dates: 'Oct 2026 – Jan 2027' });
    expect(cp.details).toContain('Python, Django, React, PostgreSQL, Supabase');
    expect(cp.details).toContain('Project: LiteraryWorm');
    const post = P.education.find((e) => e.school === 'Post University');
    expect(post).toMatchObject({ program: 'Computer and Information Sciences, General', dates: '2024' });
    expect(post.details).toContain('128+ credits');
    expect(html).toContain('id="edu-list"');
  });

  test('the résumé includes the LiteraryWorm AI role and project', () => {
    const resume = read('assets/src/resume.html');
    expect(resume).toContain('Owner of LiteraryWorm, LiteraryWorm AI and Zuleika LLC');
    expect(resume).toContain('Nov 2026 – Present · Chicago, IL</span></div>\n  <div class="org">LiteraryWorm AI — literaryworm.net</div>');
    expect(resume).toContain('Founded LiteraryWorm AI (literaryworm.net), an AI publishing dashboard that takes an ebook from idea to a live store listing on Amazon Kindle (KDP) and Google Play Books.');
    expect(resume).toContain('Built the app with React, TypeScript and Vite on Supabase, deployed on Vercel: ChatGPT and Claude through one guarded Edge Function (a cost check before each run, fallback, and authors’ own API keys), Stripe billing, a chapter editor, outlining and EPUB 3 export.');
    expect(resume).toContain('Planned the product as 1,084 user stories across 17 build phases and 16 author personas, tested with Jest, Playwright and axe in CI.');
    expect(resume).toContain('<li><b>LiteraryWorm AI</b> — React, TypeScript, Vite, Supabase, Vercel, Stripe, Claude API, OpenAI</li>');
  });

  test('the sharing image names LiteraryWorm AI', () => {
    expect(read('assets/src/og-image.html')).toContain('Owner of LiteraryWorm, LiteraryWorm AI &amp; Zuleika LLC');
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
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    expect(ld.knowsAbout).toContain('Docker');
  });

  test('Python is in the résumé and the JSON-LD knowsAbout', () => {
    expect(read('assets/src/resume.html')).toMatch(/Back end &amp; data:<\/b>[^<]*Python/);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    expect(ld.knowsAbout).toContain('Python');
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
    expect(resume).toContain('Oct 2026 – Jan 2027');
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

  test('is hidden off-screen by the stylesheet', () => {
    expect(read('css/styles.css')).toMatch(/\.contact-hp\s*\{[^}]*left:\s*-10000px/);
  });

  test('is skipped by client-side validation', () => {
    expect(read('js/main.js')).toContain("f.closest('.contact-hp')");
  });
});
