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
      'Founded LiteraryWorm AI (literaryworm.net), an AI publishing dashboard that takes an ebook from idea to a live store listing on Amazon Kindle (KDP) and Google Play Books.',
      'Built the app with React, TypeScript and Vite on Supabase, deployed on Vercel: ChatGPT and Claude through one guarded Edge Function (a cost check before each run, fallback, and authors’ own API keys), Stripe billing, a chapter editor, outlining and EPUB 3 export.',
      'Planned the product as 1,084 user stories across 17 build phases and 16 author personas, tested with Jest, Playwright and axe in CI.',
      'Added a LiteraryWorm AI command-line tool and an MCP server, so authors can connect Claude, ChatGPT and other AI assistants to their books with OAuth 2.1; they can read and draft chapters, notes and story bibles, and every change is kept in version history.'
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
      'Added a LiteraryWorm command-line tool and an MCP server, so members can connect Claude and other AI assistants to their library with OAuth 2.1; read-only unless they allow it to add books and update reading status.'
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
