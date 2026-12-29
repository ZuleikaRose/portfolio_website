/* Project data and pure helpers. Loaded in the browser as a classic script
   (exposes window.Portfolio) and in Jest via module.exports. */
(function (root) {
  const GITHUB_USER = 'ZuleikaRose';

  const projects = [
    {
      repo: 'literaryworm',
      private: true,
      title: 'LiteraryWorm',
      tagline: 'A reading and listening app for ebooks and audiobooks',
      description:
        'A Netflix-style book discovery app where anyone can browse books and read other readers’ logs, and signed-in members build a personal library, household profiles and reading logs. Book data comes from the Google Books API through Supabase Edge Functions so the API key never reaches the browser, and Row Level Security protects every user’s data.',
      highlights: [
        'Google Books + LibriVox integration via Edge Functions',
        'Row Level Security on every table',
        'Accessibility-first UI'
      ],
      tags: ['React', 'TypeScript', 'Vite', 'Supabase', 'PostgreSQL', 'Vercel'],
      category: 'fullstack',
      live: 'https://www.literaryworm.com',
      year: 2026,
      featured: true,
      cover: 0
    },
    {
      repo: 'literarywormai',
      title: 'LiteraryWorm AI',
      tagline: 'An AI publishing dashboard that takes an ebook from idea to a live store listing',
      description:
        'The Ebook Command Center: one workspace that takes a book from idea to a published listing on Amazon KDP, Apple Books, Google Play Books, Kobo, Barnes & Noble Press, IngramSpark, Draft2Digital and direct checkouts such as Gumroad and SamCart, with ChatGPT and Claude built in. The React and TypeScript app on literaryworm.net has paid plans through Stripe, an AI assistant that runs both models through one guarded Edge Function (a cost check before each run, fallback, and authors’ own API keys), a chapter editor with autosave, version history and a 30-day Bin, manga and webtoon pages, print brochures and flyers, author websites, an events calendar, sales analytics, and EPUB 3 export checked by EPUBCheck and DAISY Ace in Vercel Sandboxes. Authors can also connect Claude or ChatGPT to their books through an MCP connector. The plan behind it maps 16 personas and 1,120 user stories with Given/When/Then criteria across 17 build phases.',
      highlights: [
        'ChatGPT and Claude through one guarded Edge Function',
        'Guides for 20 stores and book services, plus sales analytics',
        'EPUB 3 export checked by EPUBCheck and DAISY Ace'
      ],
      tags: ['React', 'TypeScript', 'Vite', 'Supabase', 'Vercel', 'Stripe', 'Claude API', 'OpenAI'],
      category: 'fullstack',
      live: 'https://literaryworm.net/',
      private: true,
      year: 2026,
      featured: true,
      cover: 5
    },
    {
      repo: 'netflix_clone',
      title: 'NetBox',
      tagline: 'A mobile-first streaming app with real TMDB titles',
      description:
        'A streaming app built with React 19, Vite 8 and React Router 7 on Supabase. Real trending and searchable titles from TMDB, profiles with PINs, watch parties over Supabase Realtime, an AI “what should I watch” picker powered by Claude, Stripe donations, a full Spanish translation, and Playwright end-to-end plus WCAG 2.2 AA tests on every user journey.',
      highlights: [
        'Playwright E2E + WCAG 2.2 AA test suite in CI',
        'Watch parties with Supabase Realtime',
        'Stripe payments with idempotent retries'
      ],
      tags: ['React', 'Vite', 'Supabase', 'Stripe', 'Playwright', 'Claude API'],
      category: 'fullstack',
      live: 'https://front-end-sepia-rho.vercel.app/',
      year: 2026,
      featured: true,
      cover: 2
    },
    {
      repo: 'cryptocurrency_portfolio_app',
      title: 'CPA: Crypto Portfolio App',
      tagline: 'Track the crypto market, unlocks, funding rounds and your portfolio',
      description:
        'A responsive single-page app with coin rankings, token unlocks, funding rounds, a watchlist, a manual portfolio and price alerts. Live prices for 34 major coins come from CryptoRank, with price history from Coinbase and Kraken, via scheduled Supabase Edge Functions. Includes a no-signup private demo.',
      highlights: [
        'Scheduled Edge Functions pull live market data',
        'Bottom nav on phones, sidebar on desktop',
        'Hardened Vercel headers and service worker'
      ],
      tags: ['React', 'JavaScript', 'Python', 'Supabase', 'PostgreSQL', 'Vercel'],
      category: 'fullstack',
      live: 'https://cpa-black.vercel.app',
      year: 2026,
      featured: true,
      cover: 1
    },
    {
      repo: 'angularzuleikav1',
      title: 'Amazon Clone (MEAN)',
      tagline: 'A full e-commerce storefront on the MEAN stack',
      description:
        'An Amazon-style store with product search powered by Algolia, image storage on AWS S3 (IAM and a public bucket), Stripe Checkout, and a REST API built with Express and MongoDB, tested in Postman.',
      highlights: ['Algolia instant search', 'AWS S3 product images', 'Stripe Checkout'],
      tags: ['Angular', 'TypeScript', 'Node', 'Express', 'MongoDB', 'AWS', 'Stripe'],
      category: 'mean',
      live: null,
      year: 2018,
      featured: false,
      cover: 3
    },
    {
      repo: 'codedemyv1',
      title: 'Codedemy',
      tagline: 'A Udemy-style online course marketplace',
      description:
        'An online learning platform with server-rendered EJS views, course video hosting on Wistia, paid enrollment through Stripe, and Mailchimp newsletter sign-ups, backed by Node, Express and MongoDB.',
      highlights: ['Wistia video hosting', 'Stripe enrollment payments', 'Mailchimp integration'],
      tags: ['Node', 'Express', 'MongoDB', 'EJS', 'Stripe'],
      category: 'mean',
      live: null,
      year: 2018,
      featured: false,
      cover: 4
    }
  ];

  const skills = {
    Frontend: ['React', 'Angular', 'TypeScript', 'JavaScript', 'HTML5', 'CSS3', 'Vite', 'EJS'],
    'WordPress & Commerce': ['WordPress', 'SureCart', 'SureRank', 'Stripe', 'SEO (RankMath)'],
    Backend: ['Node.js', 'Python', 'Django', 'Express', 'Supabase Edge Functions', 'REST APIs'],
    Data: ['PostgreSQL', 'Row Level Security', 'MongoDB', 'Supabase Auth', 'CORS', 'Indexing'],
    'Cloud & DevOps': ['Vercel', 'Cloudflare', 'AWS S3 / IAM', 'Docker', 'GitHub Actions', 'Git'],
    'Testing & Quality': ['Playwright', 'Jest', 'Deno', 'Postman', 'WCAG 2.2 AA', 'Bug reporting'],
    'AI & Automation': ['Claude Code', 'Claude API', 'Subagents', 'AI automations'],
    'Business & Finance': ['Risk Management', 'Bloomberg Terminal', 'Derivatives operations', 'Excel reporting']
  };

  const experience = [
    {
      org: 'LiteraryWorm AI',
      role: 'Owner',
      start: 'Nov 2026',
      end: 'Present',
      location: 'Chicago, Illinois',
      url: 'https://literaryworm.net/',
      bullets: [
        'Founded and run LiteraryWorm AI (literaryworm.net), a subscription workspace where professional authors and small presses write, design, publish and sell books, with guides for 20 stores and book services.',
        'Built it end to end with React, TypeScript, Supabase and Vercel: PostgreSQL with Row Level Security, 45 Edge Functions, Stripe billing, and EPUB checks (EPUBCheck and DAISY Ace) in isolated sandboxes.',
        'Put Claude and OpenAI models behind one server-side gateway that shows the cost before each run, switches provider when one is down, and accepts authors’ own API keys.',
        'Shipped an OAuth 2.1 MCP connector, approved for Anthropic’s Claude directory, and an npm command-line tool, so authors can read and draft their books from Claude, ChatGPT and other AI apps.',
        'Run more than 77,000 automated Jest and Deno tests, plus Playwright and axe browser checks, before each release.'
      ]
    },
    {
      org: 'LiteraryWorm',
      role: 'Owner',
      start: 'Oct 2026',
      end: 'Present',
      location: 'Chicago, Illinois',
      url: 'https://www.literaryworm.com',
      bullets: [
        'Founded and run LiteraryWorm (literaryworm.com), a subscription reading library for organizations, schools and households, with 879 public-domain classics in full text and audio.',
        'Built it end to end with React, TypeScript, Supabase and Vercel, with Stripe plans from one household to 500 members, an interface in 143 languages and about 3,500 automated tests.',
        'Designed adult, Teen and Kids profiles with PINs, age ratings, and a parent’s consent before a child’s profile is created.',
        'Released an OAuth 2.1 MCP connector, approved for Anthropic’s Claude directory, and an npm command-line tool; AI apps can only read unless the member allows changes.'
      ]
    },
    {
      org: 'Zuleika LLC',
      role: 'Owner | WordPress & AI Full-Stack Software Engineer',
      start: 'Jul 2025',
      end: 'Present',
      location: 'Chicago, Illinois',
      url: 'https://zuleikallc.com',
      bullets: [
        'Founded and lead an agency that designs, builds and maintains WordPress sites, online stores, custom web apps and AI automations; clients work directly with the engineer.',
        'Found and reported bugs for 1Password to improve its user experience; gave Cuppa AI bug reports and roadmap ideas.',
        'Advised RankMath, WPDeveloper and Termly on features, product strategy and offerings, and reported bugs.'
      ]
    },
    {
      org: 'Zuleika, LLC',
      role: 'Founder | JavaScript Web Developer',
      start: 'Nov 2016',
      end: 'Mar 2018',
      location: 'Los Angeles, California',
      bullets: [
        'Founded a web development services company.',
        'Built an Amazon clone on the MEAN stack with Algolia, Stripe and Amazon Web Services.',
        'Advised Codecademy on mission direction following a $60M investment.'
      ]
    },
    {
      org: 'BNY Mellon',
      role: 'Derivatives Operations Specialist',
      start: 'Oct 2013',
      end: 'Feb 2016',
      location: 'Pittsburgh, Pennsylvania',
      bullets: [
        'Reclaimed ~$20M+ a month and saved 3 hours daily through Excel reporting and monitoring of client derivative transactions.',
        'Built an algorithm and streamlined ~40 morning reports covering 118 clients and 30–50 failed transactions daily.',
        'Verified ~$1.5B+ in daily wires through data quality controls.'
      ]
    },
    {
      org: 'BNY Mellon',
      role: 'Asset Servicing Undergraduate Intern',
      start: 'May 2013',
      end: 'Aug 2013',
      location: 'Pittsburgh, Pennsylvania',
      bullets: [
        'Business intelligence and market research contributing to ~$20M+ in client contract sales.',
        'Pitched a pricing framework that expanded client revenue by $1M+.'
      ]
    },
    {
      org: 'Accent Marketing',
      role: 'Engagement Specialist · Technical Support Representative',
      start: 'Dec 2008',
      end: 'May 2012',
      location: 'Monroe, Louisiana',
      bullets: [
        'Technical support and sales for WeightWatchers and Boost Mobile customers on Windows and Apple devices.',
        'Top salesperson (~$2,577 weekly), “WOW” awards, and featured in the 2009 Boost Mobile newsletter.'
      ]
    },
    {
      org: 'Primerica Financial Services',
      role: 'Senior Associate · Licensed Insurance Agent',
      start: 'Feb 2007',
      end: 'Feb 2010',
      location: 'West Monroe, Louisiana',
      bullets: ['Presented financial services to prospective clients and prepared life insurance proposals.']
    },
    {
      org: 'United States Air Force, Pacific Air Forces',
      role: 'Aerospace Medical Technician',
      start: 'Jul 2001',
      end: 'Aug 2006',
      location: 'Guam · South Korea · Japan',
      bullets: [
        'Achieved a 91% Preventive Health Assessment accuracy rate, ranked #1 in Pacific Air Command at Andersen AB, Guam.',
        'Raised PIMIR records capture from failing to 75% at Osan AB, South Korea.',
        'Administered DoD software security upgrades and clinic tech support at Yokota AB, Japan.',
        'Honorable discharge · Former Secret Clearance · Former Licensed EMT.'
      ]
    }
  ];

  const certifications = [
    'Claude Code in Action',
    'Claude Code 101',
    'Claude 101',
    'Claude Platform 101',
    'Introduction to Subagents',
    'Introduction to Claude Cowork',
    'AI Capabilities and Limitations',
    'AI Fluency for Students'
  ];

  const education = [
    {
      school: 'Code Platoon',
      url: 'https://www.codeplatoon.org',
      schemaType: 'EducationalOrganization',
      program: 'AI Full-Stack Software Engineer',
      dates: 'Oct 5, 2026 – May 14, 2027',
      details: ['Python, Django, React, PostgreSQL, Supabase', 'Project: LiteraryWorm']
    },
    {
      school: 'Post University',
      url: 'https://post.edu',
      schemaType: 'CollegeOrUniversity',
      program: 'Computer and Information Sciences, General',
      dates: '2024',
      details: ['128+ credits']
    }
  ];

  /* Who the page is about. scripts/render-html.cjs uses it for the structured data (JSON-LD) in
     index.html and for llms.txt, so search and answer engines get the same facts the page shows. */
  const profile = {
    name: 'Alice Millage',
    givenName: 'Alice',
    familyName: 'Millage',
    url: 'https://www.alicemillage.cv/',
    image: 'https://www.alicemillage.cv/assets/profile.png',
    resume: 'https://www.alicemillage.cv/assets/Alice-Millage-Resume.pdf',
    email: 'alice.millage@gmail.com',
    title: 'WordPress & AI Full-Stack Software Engineer',
    jobTitle: 'Owner | WordPress & AI Full-Stack Software Engineer',
    summary:
      'WordPress & AI full-stack software engineer in Chicago, IL. U.S. Air Force veteran and Owner of LiteraryWorm AI, LiteraryWorm and Zuleika LLC, building high-performing websites, full-stack web apps and AI-powered automations.',
    availability: 'Available for client projects and open to full-time roles.',
    locality: 'Chicago',
    region: 'IL',
    country: 'US',
    certifiedBy: { name: 'Anthropic', url: 'https://www.anthropic.com' },
    sameAs: ['https://www.linkedin.com/in/alice-millage-002661392/', 'https://github.com/' + GITHUB_USER],
    knowsAbout: ['WordPress', 'React', 'TypeScript', 'Supabase', 'Python', 'Docker', 'Web accessibility', 'AI automation']
  };

  /* Quick answers: the questions people and answer engines ask, each answered in a sentence or two.
     Shown on the page and repeated in the structured data (FAQPage) and llms.txt. Keep every answer
     true to the rest of the page. */
  const faq = [
    {
      q: 'Who is Alice Millage?',
      a: 'I’m Alice Millage, a WordPress & AI full-stack software engineer and U.S. Air Force veteran based in Chicago, Illinois. I’m the Owner of LiteraryWorm AI, LiteraryWorm and Zuleika LLC.'
    },
    {
      q: 'What does Alice Millage build?',
      a: 'High-performing websites, full-stack web apps, WordPress sites and AI-powered automations. My recent work uses React, TypeScript, Supabase, PostgreSQL and Vercel, with Stripe for payments and the Claude and OpenAI APIs for AI features.'
    },
    {
      q: 'Is Alice Millage available for hire?',
      a: 'Yes. I’m available for client projects and open to full-time roles. Use the contact form on this page or email alice.millage@gmail.com.'
    },
    {
      q: 'What are LiteraryWorm and LiteraryWorm AI?',
      a: 'LiteraryWorm (literaryworm.com) is a reading and listening app for ebooks and audiobooks, founded in October 2026. LiteraryWorm AI (literaryworm.net) is an AI publishing dashboard that takes an ebook from idea to a live store listing, with ChatGPT and Claude built in, founded in November 2026.'
    },
    {
      q: 'What is Alice Millage’s background?',
      a: 'I served in the U.S. Air Force as an Aerospace Medical Technician from 2001 to 2006 and worked in derivatives operations at BNY Mellon from 2013 to 2016, before founding my own web development companies. I’m in Code Platoon’s AI Full-Stack Software Engineer program (October 5, 2026 to May 14, 2027) and hold eight Anthropic AI certifications.'
    }
  ];

  const brands = [
    '1Password', 'RankMath', 'Termly', 'WPDeveloper', 'Cuppa AI', 'Brainstorm Force',
    'SEOscribed', 'Element UI', 'Codecademy', 'BNY', '1forone'
  ];

  function repoUrl(project) {
    return 'https://github.com/' + GITHUB_USER + '/' + project.repo;
  }

  /** Projects matching a category ('all' returns everything) and an optional
      case-insensitive text query over title, tagline and tags. */
  function filterProjects(list, category, query) {
    const q = (query || '').trim().toLowerCase();
    return list.filter(function (p) {
      if (category && category !== 'all' && p.category !== category) return false;
      if (!q) return true;
      const haystack = [p.title, p.tagline].concat(p.tags).join(' ').toLowerCase();
      return haystack.indexOf(q) !== -1;
    });
  }

  /** Every distinct tag across the projects, most used first, then A–Z. */
  function tagCounts(list) {
    const counts = {};
    list.forEach(function (p) {
      p.tags.forEach(function (t) {
        counts[t] = (counts[t] || 0) + 1;
      });
    });
    return Object.keys(counts)
      .map(function (tag) { return { tag: tag, count: counts[tag] }; })
      .sort(function (a, b) { return b.count - a.count || a.tag.localeCompare(b.tag); });
  }

  const api = {
    GITHUB_USER: GITHUB_USER,
    projects: projects,
    skills: skills,
    experience: experience,
    certifications: certifications,
    education: education,
    brands: brands,
    profile: profile,
    faq: faq,
    repoUrl: repoUrl,
    filterProjects: filterProjects,
    tagCounts: tagCounts
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Portfolio = api;
})(typeof window !== 'undefined' ? window : globalThis);
