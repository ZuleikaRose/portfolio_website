// Writes the content in js/projects.js into index.html, so the page reads complete without JavaScript:
// search engines, AI assistants and link-preview bots that don't run scripts see the same projects,
// experience, skills, education, certifications and quick answers as a browser does. It also writes
// the page's structured data (JSON-LD) and llms.txt, a plain-text summary for AI assistants, from the
// same content, so all three always say the same thing.
//
//   npm run render:html      (node scripts/render-html.cjs)
//
// Each region sits between a pair of comments in index.html:
//   <!-- render:NAME ... -->  ...generated lines...  <!-- /render:NAME -->
// Edit the content in js/projects.js and run this again; never edit between the comments.
// tests/site.test.js fails when index.html or llms.txt is out of step with js/projects.js.
// No dependencies. js/main.js adds the behaviour (filters, search, Details buttons) to this markup.
const fs = require('fs');
const path = require('path');
const P = require('../js/projects.js');

const root = path.join(__dirname, '..');
const NOTE = 'from js/projects.js by scripts/render-html.cjs; do not edit here';
/* The owner's own sites: the only links to other sites that search engines may follow. */
const FOLLOWED_SITES = ['literaryworm.net', 'literaryworm.com', 'zuleikallc.com'];
/* A link to another site: noopener because it opens a new tab, and nofollow unless it goes to one of those. */
const externalAttrs = (url) =>
  'target="_blank" rel="' + (FOLLOWED_SITES.includes(new URL(url).hostname.replace(/^www\./, '')) ? '' : 'nofollow ') + 'noopener"';

const esc = (s) => String(s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');
const items = (list, pad) => list.map((t) => pad + '<li>' + esc(t) + '</li>');

/* GitHub's "Private" label, for a project whose repository is private: a lock and the word. */
const PRIVATE_LABEL =
  '<span class="code-private" title="The source code is in a private GitHub repository">' +
  '<span class="visually-hidden">Code: </span>' +
  '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 6V4.5a4 4 0 1 1 8 0V6h.5A1.5 1.5 0 0 1 14 7.5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 13.5v-6A1.5 1.5 0 0 1 3.5 6H4zm1.5 0h5V4.5a2.5 2.5 0 1 0-5 0V6z"/></svg>' +
  'Private</span>';

function projectCard(p) {
  const cover = p.cover != null ? p.cover : P.projects.indexOf(p);
  const descId = 'desc-' + p.repo;
  const links = [];
  if (p.live) {
    links.push('<a href="' + esc(p.live) + '" ' + externalAttrs(p.live) + (p.liveNote ? ' title="' + esc(p.liveNote) + '"' : '') + '>' +
      (p.liveNote ? 'Live demo (under review) ↗' : 'Live site ↗') + '</a>');
  }
  links.push(p.private ? PRIVATE_LABEL : '<a href="' + esc(P.repoUrl(p)) + '" ' + externalAttrs(P.repoUrl(p)) + '>Code ↗</a>');
  links.push('<button class="link-btn" type="button" aria-expanded="false" aria-controls="' + esc(descId) + '">Details</button>');
  if (!p.private) links.push('<span class="repo-stats" data-repo="' + esc(p.repo) + '"></span>');

  return [
    '<article class="project-card" data-repo="' + esc(p.repo) + '">',
    '  <div class="project-cover c' + cover + '" aria-hidden="true">' + esc(p.title) + '</div>',
    '  <div class="project-body">',
    '    <div class="project-meta"><span class="badge">' + (p.featured ? 'Featured' : 'Classic') + '</span><span>' + esc(p.year) + '</span></div>',
    '    <h3>' + esc(p.title) + '</h3>',
    '    <p class="project-tagline">' + esc(p.tagline) + '</p>',
    '    <p class="project-desc" id="' + esc(descId) + '" hidden>' + esc(p.description) + '</p>',
    '    <ul class="project-highlights">',
    ...items(p.highlights, '      '),
    '    </ul>',
    '    <ul class="tags" aria-label="Technologies">',
    ...items(p.tags, '      '),
    '    </ul>',
    ...(p.liveNote ? ['    <p class="live-note">' + esc(p.liveNote) + '</p>'] : []),
    '    <div class="project-links">',
    ...links.map((l) => '      ' + l),
    '    </div>',
    '  </div>',
    '</article>'
  ];
}

function timelineItem(job) {
  const org = job.url ? '<a href="' + esc(job.url) + '" ' + externalAttrs(job.url) + '>' + esc(job.org) + '</a>' : esc(job.org);
  return [
    '<li class="timeline-item' + (job.end === 'Present' ? ' is-current' : '') + '">',
    '  <span class="timeline-date">' + esc(job.start + ' — ' + job.end) + '</span>',
    '  <h3>' + esc(job.role) + '</h3>',
    '  <p class="timeline-org">' + org + esc(' · ' + job.location) + '</p>',
    '  <ul>',
    ...items(job.bullets, '    '),
    '  </ul>',
    '</li>'
  ];
}

function skillCard(group, list) {
  return [
    '<article class="skill-card">',
    '  <h3>' + esc(group) + '</h3>',
    '  <ul>',
    ...items(list, '    '),
    '  </ul>',
    '</article>'
  ];
}

function educationItem(e) {
  return ['<li><div><strong>' + esc(e.school) + '</strong><span class="edu-detail">' + esc(e.dates) + '</span>' +
    '<span class="edu-program">' + esc(e.program) + '</span>' +
    e.details.map((d) => '<span class="edu-detail">' + esc(d) + '</span>').join('') + '</div></li>'];
}

function faqItem(f) {
  return [
    '<div class="faq-item">',
    '  <h3>' + esc(f.q) + '</h3>',
    '  <p>' + esc(f.a) + '</p>',
    '</div>'
  ];
}

/* ---------- Structured data (schema.org JSON-LD) ---------- */
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const pageTitle = (html) => unesc(html.match(/<title>([^<]*)<\/title>/)[1]);
const pageDescription = (html) => unesc(html.match(/<meta name="description" content="([^"]*)">/)[1]);
/* The day the page last changed: the home page's <lastmod> in sitemap.xml. */
const lastModified = () => fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8')
  .match(/<loc>https:\/\/www\.alicemillage\.cv\/<\/loc>\s*<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/)[1];
const currentRoles = () => P.experience.filter((job) => job.end === 'Present' && job.url);
/* Where a project can be seen: its live site, else its public code. A private repository is never linked. */
const projectUrl = (p) => p.live || (p.private ? P.profile.url + '#projects' : P.repoUrl(p));

/** One graph: the site, this profile page, the person, the projects and the quick answers. */
function structuredData(html) {
  const me = P.profile;
  const id = (name) => ({ '@id': me.url + '#' + name });
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        ...id('website'),
        url: me.url,
        name: me.name,
        description: pageDescription(html),
        inLanguage: 'en',
        publisher: id('person')
      },
      {
        '@type': 'ProfilePage',
        ...id('profile'),
        url: me.url,
        name: pageTitle(html),
        description: pageDescription(html),
        inLanguage: 'en',
        dateModified: lastModified(),
        isPartOf: id('website'),
        about: id('person'),
        mainEntity: id('person'),
        primaryImageOfPage: { '@type': 'ImageObject', url: me.image },
        hasPart: [id('projects'), id('faq')]
      },
      {
        '@type': 'Person',
        ...id('person'),
        name: me.name,
        givenName: me.givenName,
        familyName: me.familyName,
        url: me.url,
        image: me.image,
        email: me.email,
        jobTitle: me.jobTitle,
        description: me.summary,
        worksFor: currentRoles().map((job) => ({ '@type': 'Organization', name: job.org, url: job.url })),
        address: { '@type': 'PostalAddress', addressLocality: me.locality, addressRegion: me.region, addressCountry: me.country },
        sameAs: me.sameAs,
        alumniOf: P.education.map((e) => ({ '@type': e.schemaType, name: e.school, url: e.url })),
        hasCredential: P.certifications.map((c) => ({
          '@type': 'EducationalOccupationalCredential',
          name: c,
          credentialCategory: 'certificate',
          recognizedBy: { '@type': 'Organization', name: me.certifiedBy.name, url: me.certifiedBy.url }
        })),
        knowsAbout: me.knowsAbout,
        mainEntityOfPage: id('profile')
      },
      {
        '@type': 'ItemList',
        ...id('projects'),
        name: 'Projects by ' + me.name,
        numberOfItems: P.projects.length,
        itemListElement: P.projects.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'CreativeWork',
            name: p.title,
            headline: p.tagline,
            description: p.description,
            url: projectUrl(p),
            ...(p.live && !p.private ? { sameAs: [P.repoUrl(p)] } : {}),
            dateCreated: String(p.year),
            keywords: p.tags.join(', '),
            creator: id('person')
          }
        }))
      },
      {
        '@type': 'FAQPage',
        ...id('faq'),
        url: me.url + '#faq',
        inLanguage: 'en',
        about: id('person'),
        mainEntity: P.faq.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      }
    ]
  };
}

function jsonLd(html) {
  // "<" is escaped so no text in the data can close the script element early.
  const json = JSON.stringify(structuredData(html), null, 2).replace(/</g, '\\u003c');
  return ['<script type="application/ld+json">', ...json.split('\n'), '</script>'];
}

/** The generated lines of every region, by name. */
function regions(html) {
  return {
    jsonld: jsonLd(html),
    brands: items(P.brands, ''),
    projects: P.projects.flatMap(projectCard),
    timeline: P.experience.flatMap(timelineItem),
    skills: Object.entries(P.skills).flatMap(([group, list]) => skillCard(group, list)),
    education: P.education.flatMap(educationItem),
    certifications: items(P.certifications, ''),
    faq: P.faq.flatMap(faqItem)
  };
}

/* ---------- llms.txt ---------- */
/** A plain-text (Markdown) summary of the page for AI assistants and agents, in the llms.txt layout:
    a title, a one-paragraph summary, the facts, then sections of links. */
function llmsTxt(html) {
  const me = P.profile;
  const line = (label, value) => '- ' + label + ': ' + value;
  const project = (p) => '- [' + p.title + '](' + projectUrl(p) + '): ' + p.tagline + '. ' +
    'Built with ' + p.tags.join(', ') + ' (' + p.year + ').' +
    (p.private ? ' The source code is private.' : ' Source code: ' + P.repoUrl(p) + '.') + ' ' + p.description;
  return [
    '# ' + me.name,
    '',
    '> ' + me.summary + ' ' + me.availability,
    '',
    'This is the plain-text summary of ' + me.url + ', the portfolio of ' + me.name + ' (' + me.title + '). ' +
      'Everything here is also on that page. Last updated ' + lastModified() + '.',
    '',
    line('Name', me.name),
    line('Title', me.title),
    line('Location', me.locality + ', ' + me.region + ', ' + me.country),
    line('Availability', me.availability),
    line('Contact', me.email + ', or the contact form at ' + me.url + '#contact'),
    line('Currently', currentRoles().map((job) => job.role.split(' | ')[0] + ' of ' + job.org + ' (' + job.url + ')').join('; ')),
    line('Certifications (' + me.certifiedBy.name + ')', P.certifications.join('; ')),
    line('Education', P.education.map((e) => e.school + ', ' + e.program + ' (' + e.dates + ')').join('; ')),
    line('Brands helped with product and QA', P.brands.join(', ')),
    '',
    'Quick answers:',
    '',
    ...P.faq.map((f) => '- ' + f.q + ' ' + f.a),
    '',
    'Experience, newest first:',
    '',
    ...P.experience.map((job) => '- ' + job.role + ', ' + job.org + ' (' + job.start + ' to ' + job.end + ', ' + job.location + '). ' + job.bullets.join(' ')),
    '',
    'Skills:',
    '',
    ...Object.entries(P.skills).map(([group, list]) => line(group, list.join(', '))),
    '',
    '## Projects',
    '',
    ...P.projects.map(project),
    '',
    '## Links',
    '',
    '- [Portfolio](' + me.url + '): The full page, with every project, role and skill',
    '- [Résumé (PDF)](' + me.resume + '): Two pages, US Letter',
    '- [LinkedIn](' + me.sameAs[0] + '): Professional profile',
    '- [GitHub](' + me.sameAs[1] + '): Public source code',
    '- [Agentic Resource Discovery manifest](' + me.url + '.well-known/ard.json): Points AI agents to LiteraryWorm’s MCP servers',
    ''
  ].join('\n');
}

/** index.html with every region regenerated. Throws if a region's comments are missing. */
function render(html) {
  let out = html;
  Object.entries(regions(html)).forEach(([name, lines]) => {
    const re = new RegExp('^([ \\t]*)<!-- render:' + name + ' [^>]*-->[\\s\\S]*?<!-- /render:' + name + ' -->', 'm');
    if (!re.test(out)) throw new Error('index.html has no "render:' + name + '" region');
    out = out.replace(re, (match, pad) => [
      pad + '<!-- render:' + name + ' (' + NOTE + ') -->',
      ...lines.map((l) => pad + l),
      pad + '<!-- /render:' + name + ' -->'
    ].join('\n'));
  });
  return out;
}

if (require.main === module) {
  const write = (name, make) => {
    const file = path.join(root, name);
    const before = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    const after = make(before);
    if (after !== before) fs.writeFileSync(file, after);
    console.log(after === before ? name + ' is already up to date' : 'Wrote ' + name);
    return after;
  };
  const html = write('index.html', render);
  write('llms.txt', () => llmsTxt(html));
}

module.exports = { render, regions, structuredData, llmsTxt, esc, externalAttrs };
