const P = require('../js/projects.js');

describe('project data', () => {
  test('showcases the six requested repos', () => {
    expect(P.projects.map((p) => p.repo)).toEqual([
      'literaryworm',
      'literarywormai',
      'netflix_clone',
      'cryptocurrency_portfolio_app',
      'angularzuleikav1',
      'codedemyv1'
    ]);
  });

  test('every project has the fields the page renders', () => {
    P.projects.forEach((p) => {
      expect(p.title).toBeTruthy();
      expect(p.tagline).toBeTruthy();
      expect(p.description).toBeTruthy();
      expect(p.tags.length).toBeGreaterThan(0);
      expect(['fullstack', 'mean']).toContain(p.category);
    });
  });

  test('LiteraryWorm AI is featured and its code is marked private', () => {
    const ai = P.projects.find((p) => p.repo === 'literarywormai');
    expect(ai.title).toBe('LiteraryWorm AI');
    expect(ai.featured).toBe(true);
    expect(ai.private).toBe(true);
    expect(ai.live).toBe('https://literaryworm.net/');
    expect(ai.tags).toEqual(expect.arrayContaining(['Vite', 'Vercel']));
    // Private repositories: GitHub's API answers 404 for them, so they get no Code link and no stats lookup.
    expect(P.projects.filter((p) => p.private).map((p) => p.repo)).toEqual(['literaryworm', 'literarywormai']);
    // Their cards show GitHub's "Private" label (a lock and the word), heard as "Code: Private", and no Code link.
    const page = require('fs').readFileSync(require('path').join(__dirname, '../index.html'), 'utf8');
    const card = (repo) => page.match(new RegExp('<article class="project-card" data-repo="' + repo + '">[\\s\\S]*?</article>'))[0];
    ['literaryworm', 'literarywormai'].forEach((repo) => {
      expect(card(repo)).toContain('<span class="visually-hidden">Code: </span>');
      expect(card(repo)).toContain('Private</span>');
      expect(card(repo)).not.toContain('github.com');
      expect(card(repo)).not.toContain('class="repo-stats"');
    });
    expect(card('netflix_clone')).toContain('href="https://github.com/ZuleikaRose/netflix_clone"');
  });

  test('every project has its own cover colour that the stylesheet defines', () => {
    const css = require('fs').readFileSync(require('path').join(__dirname, '../css/styles.css'), 'utf8');
    const covers = P.projects.map((p) => p.cover);
    expect(new Set(covers).size).toBe(P.projects.length);
    covers.forEach((c) => expect(css).toContain('.project-cover.c' + c + ' {'));
  });

  test('repoUrl points at the GitHub repo', () => {
    expect(P.repoUrl(P.projects[0])).toBe('https://github.com/ZuleikaRose/literaryworm');
  });

  test('LiteraryWorm AI is the newest role, started November 2026', () => {
    const ai = P.experience[0];
    expect(ai.org).toBe('LiteraryWorm AI');
    expect(ai.role).toBe('Owner');
    expect(ai.start).toBe('Nov 2026');
    expect(ai.end).toBe('Present');
    expect(ai.location).toBe('Chicago, Illinois');
    expect(ai.url).toBe('https://literaryworm.net/');
    expect(ai.bullets).toEqual([
      'Founded and run LiteraryWorm AI (literaryworm.net), a subscription workspace where professional authors and small presses write, design, publish and sell books, with guides for 20 stores and book services.',
      'Built it end to end with React, TypeScript, Supabase and Vercel: PostgreSQL with Row Level Security, 45 Edge Functions, Stripe billing, and EPUB checks (EPUBCheck and DAISY Ace) in isolated sandboxes.',
      'Put Claude and OpenAI models behind one server-side gateway that shows the cost before each run, switches provider when one is down, and accepts authors’ own API keys.',
      'Shipped an OAuth 2.1 MCP connector, approved for Anthropic’s Claude directory, and an npm command-line tool, so authors can read and draft their books from Claude, ChatGPT and other AI apps.',
      'Run more than 77,000 automated Jest and Deno tests, plus Playwright and axe browser checks, before each release.'
    ]);
  });

  test('LiteraryWorm is a current role, started October 2026', () => {
    const lw = P.experience[1];
    expect(lw.org).toBe('LiteraryWorm');
    expect(lw.role).toBe('Owner');
    expect(lw.start).toBe('Oct 2026');
    expect(lw.end).toBe('Present');
  });

  test('LiteraryWorm lists the command line and MCP server', () => {
    const lw = P.experience[1];
    expect(lw.bullets).toContain(
      'Released an OAuth 2.1 MCP connector, approved for Anthropic’s Claude directory, and an npm command-line tool; AI apps can only read unless the member allows changes.'
    );
  });
});

describe('filterProjects', () => {
  test('"all" with no query returns everything', () => {
    expect(P.filterProjects(P.projects, 'all', '')).toHaveLength(6);
  });

  test('filters by category', () => {
    const mean = P.filterProjects(P.projects, 'mean', '');
    expect(mean.map((p) => p.repo)).toEqual(['angularzuleikav1', 'codedemyv1']);
  });

  test('searches tags case-insensitively', () => {
    const stripe = P.filterProjects(P.projects, 'all', '  stripe ');
    expect(stripe.map((p) => p.repo)).toEqual(['literarywormai', 'netflix_clone', 'angularzuleikav1', 'codedemyv1']);
  });

  test('combines category and query', () => {
    expect(P.filterProjects(P.projects, 'fullstack', 'mongodb')).toEqual([]);
  });
});

describe('tagCounts', () => {
  test('orders tags by frequency then name', () => {
    const counts = P.tagCounts(P.projects);
    expect(counts[0].count).toBeGreaterThanOrEqual(counts[1].count);
    expect(counts.find((t) => t.tag === 'Supabase').count).toBe(4);
  });
});
