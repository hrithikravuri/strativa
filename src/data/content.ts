/**
 * Strativa V4 — single source of truth for ALL site copy.
 *
 * Story: "THE RIGHT ONE" — one uninterrupted cinematic journey following a
 * single candidate from a lone sheet of paper to the king on the board, then
 * descending into how Strativa makes it happen.
 *
 * Content architecture mirrors texperts-inc.com (content reference only);
 * visual design is 100% original. Items marked ⚠ pending final sign-off.
 */

export const BRAND = {
  name: 'STRATIVA',
  sub: 'TECH SOLUTIONS PRIVATE LIMITED',
  tagline: 'Leveraging tech to inspire, innovate & identify.',
}

export interface Chapter {
  id: string
  num: string
  name: string
  /** global scroll range */
  range: [number, number]
}

/** Eleven chapters. Acts I–V follow the candidate; VI–XI reveal the machine. */
export const CHAPTERS: Chapter[] = [
  { id: 'page',      num: '01', name: 'The Page',      range: [0.0,   0.10]  },
  { id: 'search',    num: '02', name: 'The Search',    range: [0.10,  0.195] },
  { id: 'selection', num: '03', name: 'The Selection', range: [0.195, 0.285] },
  { id: 'bridge',    num: '04', name: 'The Bridge',    range: [0.285, 0.40]  },
  { id: 'king',      num: '05', name: 'The King',      range: [0.40,  0.52]  },
  { id: 'depth',     num: '06', name: 'The Depth',     range: [0.52,  0.595] },
  { id: 'engine',    num: '07', name: 'The Engine',    range: [0.595, 0.695] },
  { id: 'ascent',    num: '08', name: 'The Ascent',    range: [0.695, 0.765] },
  { id: 'spectrum',  num: '09', name: 'The Spectrum',  range: [0.765, 0.855] },
  { id: 'cascade',   num: '10', name: 'The Cascade',   range: [0.855, 0.93]  },
  { id: 'door',      num: '11', name: 'The Door',      range: [0.93,  1.0]   },
]

/* ————————————————————————————————————————————————————————————————
 * ACT I–V · THE CANDIDATE'S JOURNEY (typography mandated by the brief)
 * ———————————————————————————————————————————————————————————————— */

export const PAGE = {
  kicker: 'STRATIVA TECH SOLUTIONS',
  h: ['EVERY JOURNEY BEGINS', 'WITH ONE', 'OPPORTUNITY.'],
  lead: 'Strategic IT staffing, consulting & project delivery. One sheet of paper. One right person. Everything changes.',
  ctaPrimary: 'Build your team',
  ctaGhost: 'Follow the journey',
  scrollNote: 'SCROLL — THE PAPERS ARE COMING',
}

export const SEARCH = {
  kicker: '02 · THE SEARCH',
  h: ["WE DON'T SEARCH", 'THROUGH RESUMES.', 'WE FIND THE RIGHT ONE.'],
  lead: 'The cost of hiring in a competitive market is a major task. Ten thousand possibilities. Our broad screening gives our clients one answer.',
  typing: 'Searching for the right person…',
  found: 'MATCH FOUND',
  facets: ['RIGHT SKILLS', 'RIGHT MINDSET', 'RIGHT FIT'],
}

export const SELECTION = {
  kicker: '03 · THE SELECTION',
  h: ['PRECISION', 'OVER', 'PROBABILITY.'],
  lead: 'Intelligently handpicked, never fished out. One candidate, lifted from ten thousand — deliberately, elegantly, precisely.',
}

export const BRIDGE = {
  kicker: '04 · THE BRIDGE',
  h: ['EVERY GREAT CAREER BEGINS', 'WITH THE RIGHT', 'DIRECTION.'],
  lead: 'From selection to placement — we build the bridge between talent and opportunity, and we walk it with you.',
  shoreA: 'TALENT',
  shoreB: 'OPPORTUNITY',
}

export const KING = {
  kicker: '05 · THE KING',
  h: ["THE RIGHT PERSON DOESN'T", 'FILL A POSITION.', 'THEY CHANGE THE GAME.'],
  lead: 'Strategic talent. Aligned teams. Powerful outcomes. That’s how we build what matters.',
}

/* ————————————————————————————————————————————————————————————————
 * ACT VI–XI · HOW STRATIVA MAKES IT HAPPEN (content ref: texperts-inc.com)
 * ———————————————————————————————————————————————————————————————— */

export const DEPTH = {
  kicker: '06 · ABOUT STRATIVA',
  above: 'YOU SEE THE HIRE.',
  below: "WE BUILD WHAT'S BELOW.",
  h: ['A TRUSTED LEADER', 'IN IT STAFFING', '& SOLUTIONS.'],
  lead: 'A recognized and trusted leader in IT staffing solutions, Strativa takes an innovative and constructive approach to meeting your business needs — beneath every right hire sits a deep, deliberate practice.',
  depthLabels: ['SCREENING', 'VERIFICATION', 'DOMAIN DEPTH', 'CULTURE FIT'],
}

export const ENGINE = {
  kicker: 'THE STRATIVA TALENT ENGINE',
  h: ['INTELLIGENTLY HANDPICKED.', 'STRATEGICALLY ALIGNED.'],
  lead: 'Our broad screening process gives our clients results. Every candidate passes through the engine you are standing in.',
  layers: ['SKILLS', 'EXPERIENCE', 'EXPERTISE', 'INTELLIGENCE', 'POTENTIAL'],
  stamps: ['TECHNOLOGY VERIFIED', 'SKILLS ASSESSED', 'CULTURE FIT APPROVED', 'RIGHT TALENT MATCHED'],
  process: [
    { k: 'ANALYZE', d: 'Understanding your needs' },
    { k: 'MATCH', d: 'Finding the right talent' },
    { k: 'DELIVER', d: 'Driving results together' },
  ],
}

export const ASCENT = {
  kicker: '08 · THE ASCENT',
  floors: ['POTENTIAL', 'SKILLS', 'RIGHT FIT', 'EXPERTISE', 'LEADERSHIP'],
  mission: {
    k: 'OUR MISSION',
    t: 'Help clients achieve their most ambitious goals with the finest resources and flawless service.',
  },
  vision: {
    k: 'OUR VISION',
    t: 'TO BE THE MOST SOUGHT-AFTER STAFFING & IT SOLUTIONS PARTNER.',
  },
}

/**
 * Chapter 9 — the prism splits one light into nine practice bands.
 *
 * These nine are THE colour release of the whole site: chapters 01–08 are
 * carbon, bone and a single sodium light, and this is the one place a second
 * hue is allowed. The ramp therefore runs OUT OF the sodium (#ff5a00, band 2)
 * and cools from there, and it never reaches violet — a violet band would read
 * as the old palette leaking back in rather than as the prism firing.
 *
 * Order is load-bearing: s09_spectrum reads SERVICES[i].color for beam i and
 * for the band-card bar, so index == position in the ramp. Same nine values as
 * C.spectrum / HEAT in src/materials/Palette.ts and --sp-1..--sp-9 in
 * tokens.css — if one moves, move all three.
 */
export interface Service { name: string; blurb: string; color: string }
export const SERVICES: Service[] = [
  { name: 'Web Development',        blurb: 'Web experiences built from scratch with modern tools — from first line to launch.',      color: '#ff2e00' },
  { name: 'Application Development', blurb: 'Application design and development, delivered product-grade, end to end.',              color: '#ff5a00' },
  { name: 'Business Analysis',      blurb: 'Analysis and reporting capabilities that keep every decision measurable.',               color: '#ff8a00' },
  { name: 'Project Management',     blurb: 'Plans, platforms and people orchestrated to ship on time, every time.',                  color: '#ffb800' },
  { name: 'System Analysis',        blurb: 'Architectures and test platforms analyzed to formulate a vision for growth.',            color: '#ffe14b' },
  { name: 'Quality Assurance',      blurb: 'Automation frameworks for business-critical products — quality engineered in.',          color: '#a8d94a' },
  { name: 'Data & Databases',       blurb: 'Database design and administration — complete packages in support of your data needs.',  color: '#3fc4a0' },
  { name: 'Software Engineering',   blurb: 'Principles of software engineering across design, development, testing and evaluation.', color: '#2a9ad6' },
  { name: 'Technical Writing',      blurb: 'Documentation that makes complex systems legible, maintainable and auditable.',          color: '#2b5fb8' },
]

/** Technology expertise chips shown alongside the spectrum. */
export const TECH = [
  'Java', 'Python', 'JavaScript', 'React', 'Angular', 'Node.js', 'SQL', 'ETL',
  'Selenium', 'WebDriver', 'Salesforce', 'AWS', 'Azure', 'DevOps', 'Axway', 'SDET',
]

export const CASCADE = {
  kicker: '10 · THE CASCADE',
  h: ['ONE RIGHT PLACEMENT.', 'ENDLESS IMPACT.'],
  lead: 'The right talent sets everything in motion — across every industry we serve.',
  industries: [
    { name: 'Technology',   blurb: 'Technology is irreplaceable — we keep the sector supplied with its finest builders.' },
    { name: 'Healthcare',   blurb: 'The leading provider of technology professionals in the healthcare sector.' },
    { name: 'Fintech',      blurb: 'A deep pool of banking & fintech engagements for specialists who move money safely.' },
    { name: 'Manufacturing', blurb: 'Our experts make huge inroads into manufacturing, solving day-to-day production challenges.' },
    { name: 'Marketing & Communications', blurb: 'Technologists who make brands measurable, audible and unmistakably visible.' },
  ],
  counters: [
    { num: 1000, suffix: '+', label: 'Skilled professionals' }, // ⚠
    { num: 250,  suffix: '+', label: 'Enterprise clients' },    // ⚠
    { num: 500,  suffix: '+', label: 'Successful projects' },   // ⚠
    { num: 98,   suffix: '%', label: 'Client retention' },      // ⚠
  ],
}

export const TESTIMONIALS = [
  {
    q: 'Working with Strativa has been an absolute pleasure. They are experts in providing highly qualified and trained IT professionals — they insist on details, understand the requirement, and strive for the fit.',
    a: 'Catherine · CEO', // ⚠ client names pending sign-off
  },
  {
    q: 'Just put your resource requirement before Strativa and wait for the outcome. Awesome — they go that extra mile and put in the effort necessary to deliver resource management services.',
    a: 'Rajiu · CEO',
  },
  {
    q: 'Finding technology experts for our projects at various client locations was one of the toughest tasks. With Strativa it no longer is — efficient, effective resources for our web development projects.',
    a: 'Amit · CEO',
  },
  {
    q: 'They analyze the client’s requirement and offer IT professionals who are qualified and a great fit. It helped me hire across programming and SDET. I highly recommend them.',
    a: 'Tae Kwk · Engineering Director',
  },
]

/** Floating hiring-wisdom shards (search scene). */
export const QUOTES = [
  { text: 'Quality is the best business plan.', author: 'John Lasseter' },
  { text: 'Hire an attitude, not just experience and qualification.', author: 'Greg Savage' },
  { text: 'All of us do not have equal talent. Yet all of us have an equal opportunity to develop our talents.', author: 'A.P.J. Abdul Kalam' },
]

export const HERO_STATS = [
  { num: 1000, suffix: '+', label: 'Professionals placed' }, // ⚠
  { num: 250,  suffix: '+', label: 'Enterprise clients' },   // ⚠
  { num: 98,   suffix: '%', label: 'Client retention' },     // ⚠
]

export const ROLES = [
  { name: 'Business Analyst', meta: 'Analysis · Reporting' },
  { name: 'Application Analyst', meta: 'Requirements · Solutions' },
  { name: 'Automation Test QA Engineer', meta: 'Frameworks · Virtualization' },
  { name: 'Application Developer', meta: 'Design · Delivery' },
  { name: 'ETL Developer', meta: 'Data · Pipelines' },
  { name: 'QA Automation Engineer', meta: 'Selenium · Python' },
  { name: 'SQL Developer', meta: 'Databases · Strategy' },
  { name: 'SDET', meta: 'Automation · Integration' },
  { name: 'UI Developer', meta: 'Java · Front-end' },
  { name: 'Full-Stack Application Developer', meta: 'Plans · Platforms' },
  { name: 'Axway Developer', meta: 'Integration · Multiple positions' },
  { name: 'Healthcare Analyst', meta: 'Domain · Delivery' },
]

export const CAREERS = {
  gate: 'Join the talent side',
  h: 'EVERY EXPERTISE TELLS A JOURNEY.',
  lead: 'We hire best-in-class technology experts. If you are one — step onto the platform.',
}

export const CONTACT = {
  h: ['THE SEARCH', 'ENDS', 'HERE.'],
  lead: "Tell us what you're building. We'll find the one who builds it with you.",
  cta: 'Start the conversation',
  needs: ['Hire talent', 'Build a team', 'Consulting engagement', 'Join as talent', 'Something else'],
  success: { h: 'Message received.', p: 'A Strativa strategist will reach out within one business day.' },
  address: '950 Herndon Pkwy, Suite 240, Herndon, VA 20170',
  email: 'info@texperts-inc.com', // ⚠ swap to Strativa domain at launch
  phone: '+1 571 000 0000',       // ⚠
}

export const APPLY = {
  steps: ['Basic Data', 'Technical Skills', 'Professional Skills'],
  success: { h: 'Welcome to the pool.', p: 'Your profile is with us now. If the fit is right, you will hear from us.' },
}

export const A11Y = {
  skipNote: 'This site is one continuous 3D story — a single candidate’s journey from one sheet of paper to the king on the board. All content is available below as plain text.',
}
