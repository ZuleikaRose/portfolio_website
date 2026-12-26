// Writes the content in js/projects.js into index.html, so the page reads complete without JavaScript:
// search engines, AI assistants and link-preview bots that don't run scripts see the same projects,
// experience, skills, education and certifications as a browser does.
//
//   npm run render:html      (node scripts/render-html.cjs)
//
// Each region sits between a pair of comments in index.html:
//   <!-- render:NAME ... -->  ...generated lines...  <!-- /render:NAME -->
// Edit the content in js/projects.js and run this again; never edit between the comments.
// tests/site.test.js fails when index.html is out of step with js/projects.js.
// No dependencies. js/main.js adds the behaviour (filters, search, Details buttons) to this markup.
const fs = require('fs');
const path = require('path');
const P = require('../js/projects.js');

const root = path.join(__dirname, '..');
const NOTE = 'from js/projects.js by scripts/render-html.cjs; do not edit here';
/* Every link to another site: nofollow for search engines, noopener because it opens a new tab. */
const EXTERNAL = 'target="_blank" rel="nofollow noopener"';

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
    links.push('<a href="' + esc(p.live) + '" ' + EXTERNAL + (p.liveNote ? ' title="' + esc(p.liveNote) + '"' : '') + '>' +
      (p.liveNote ? 'Live demo (under review) ↗' : 'Live site ↗') + '</a>');
  }
  links.push(p.private ? PRIVATE_LABEL : '<a href="' + esc(P.repoUrl(p)) + '" ' + EXTERNAL + '>Code ↗</a>');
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
  const org = job.url ? '<a href="' + esc(job.url) + '" ' + EXTERNAL + '>' + esc(job.org) + '</a>' : esc(job.org);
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

/** The generated lines of every region, by name. */
function regions() {
  return {
    brands: items(P.brands, ''),
    projects: P.projects.flatMap(projectCard),
    timeline: P.experience.flatMap(timelineItem),
    skills: Object.entries(P.skills).flatMap(([group, list]) => skillCard(group, list)),
    education: P.education.flatMap(educationItem),
    certifications: items(P.certifications, '')
  };
}

/** index.html with every region regenerated. Throws if a region's comments are missing. */
function render(html) {
  let out = html;
  Object.entries(regions()).forEach(([name, lines]) => {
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
  const file = path.join(root, 'index.html');
  const before = fs.readFileSync(file, 'utf8');
  const after = render(before);
  if (after !== before) fs.writeFileSync(file, after);
  console.log(after === before ? 'index.html is already up to date' : 'Wrote the content into index.html');
}

module.exports = { render, regions, esc };
