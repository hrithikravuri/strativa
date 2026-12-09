/**
 * Strativa — single source of truth for ALL site copy (Blueprint §7.8).
 * Content adapted from texperts-inc.com. Items marked ⚠ pending Strativa sign-off.
 */

export const BRAND = {
  name: 'STRATIVA',
  sub: 'TECH SOLUTIONS PRIVATE LIMITED',
  tagline: "We don't search. We select.",
}

export interface Chapter {
  id: string
  num: string
  name: string
  /** global scroll range */
  range: [number, number]
}

export const CHAPTERS: Chapter[] = [
  { id: 'sea',      num: '01', name: 'The Sea',      range: [0.0,  0.10] },
  { id: 'storm',    num: '02', name: 'The Storm',    range: [0.10, 0.20] },
  { id: 'below',    num: '03', name: 'Below',        range: [0.20, 0.26] },
  { id: 'engine',   num: '04', name: 'The Engine',   range: [0.26, 0.42] },
  { id: 'ascent',   num: '05', name: 'The Ascent',   range: [0.42, 0.50] },
  { id: 'board',    num: '06', name: 'The Board',    range: [0.50, 0.60] },
  { id: 'spectrum', num: '07', name: 'The Spectrum', range: [0.60, 0.72] },
  { id: 'cascade',  num: '08', name: 'The Cascade',  range: [0.72, 0.82] },
  { id: 'bridge',   num: '09', name: 'The Bridge',   range: [0.82, 0.92] },
  { id: 'contact',  num: '10', name: 'Contact',      range: [0.92, 1.0]  },
]

export const HERO = {
  kicker: 'STRATEGIC IT STAFFING & SOLUTIONS',
  sub: 'A recognized and trusted leader in IT staffing & solutions — an innovative, constructive approach to your business needs.',
  ctaPrimary: 'Build your team',
  ctaGhost: 'Explore how',
  stats: [
    { num: '5000', suffix: '+', label: 'Professionals placed' }, // ⚠
    { num: '250',  suffix: '+', label: 'Enterprise clients' },   // ⚠
    { num: '98',   suffix: '%', label: 'Client retention' },     // ⚠
  ],
}

export const QUOTES = [
  { text: 'Quality is not an act, it is a habit.', author: 'Aristotle' },
  { text: 'Hire an attitude, not just experience and qualification.', author: 'Greg Savage' },
  { text: 'Great vision without great people is irrelevant.', author: 'Jim Collins' },
  { text: 'Time spent on hiring is time well spent.', author: 'Robert Half' },
  { text: 'All of us do not have equal talent. Yet, all of us have an equal opportunity to develop our talents.', author: 'Ratan Tata' },
]

export const STORM = {
  h: ['EVERY ROLE', 'SUMMONS', 'A STORM.'],
  lead: 'The cost of hiring in a competitive market is a major task. Ten thousand résumés. One right answer. Screening is everything.',
}

export const WATERLINE = {
  above: 'YOU SEE THE HIRE',
  below: "WE BUILD WHAT'S BELOW",
  depthLabels: ['DISCOVER', 'EVALUATE', 'DELIVER'],
}

export const ENGINE = {
  kicker: 'THE STRATIVA TALENT ENGINE',
  layers: ['SKILLS', 'EXPERIENCE', 'EXPERTISE', 'INTELLIGENCE', 'POTENTIAL'],
  stamps: ['TECHNOLOGY VERIFIED', 'SKILLS ASSESSED', 'CULTURE FIT APPROVED', 'RIGHT TALENT MATCHED'],
  process: [
    { k: 'ANALYZE', d: 'Understanding your needs' },
    { k: 'MATCH', d: 'Finding the right talent' },
    { k: 'DELIVER', d: 'Driving results together' },
  ],
  lead: 'Our broad screening process gives our clients results. Intelligently handpicked. Strategically aligned.',
}

export const ASCENT = {
  floors: ['01 POTENTIAL', '02 SKILLS', '03 RIGHT FIT', '04 EXPERTISE', '05 LEADERSHIP'],
  mission: {
    k: 'OUR MISSION',
    t: 'Help ambitious teams reach their boldest goals with the finest people and flawless service.',
  },
  vision: {
    k: 'OUR VISION',
    t: 'The most sought-after staffing & technology partner.',
  },
}

export const BOARD = {
  h: ["WE DON'T FILL", 'POSITIONS.', 'WE MAKE MOVES.'],
  lead: 'Strategic talent. Aligned teams. Powerful outcomes. That’s how we build what matters.',
}

export interface Service { name: string; blurb: string; color: string }
export const SERVICES: Service[] = [
  { name: 'Web Development', blurb: 'Full builds from scratch on modern web stacks — crafted, tested, shipped.', color: '#22d3ee' },
  { name: 'Application Design & Development', blurb: 'Product-grade application design and engineering, end to end.', color: '#3b82f6' },
  { name: 'Business Analysis', blurb: 'Analysis and reporting capability that monitors and moves performance.', color: '#4f46e5' },
  { name: 'Database Design & Administration', blurb: 'Complete packages in support of your data — design through administration.', color: '#8b5cf6' },
  { name: 'Project Management', blurb: 'Planning, resources and lifecycle — organized and accountable.', color: '#c026d3' },
  { name: 'Software Engineering', blurb: 'Design, development, maintenance, testing and evaluation done right.', color: '#ec4899' },
  { name: 'System Analysis', blurb: 'Information systems designed to make operations smarter and leaner.', color: '#f43f5e' },
  { name: 'Quality Assurance', blurb: 'Quality is the best business plan — engineered in, not inspected after.', color: '#f97316' },
  { name: 'Technical Writing', blurb: 'Working beside engineers and designers so nothing gets missed.', color: '#f59e0b' },
]

export const CASCADE = {
  h: ['ONE MOVE.', 'ENDLESS IMPACT.'],
  lead: 'The right talent sets everything in motion.',
  industries: [
    { name: 'Technology', blurb: 'Best-in-class technology experts across every modern stack.' },
    { name: 'Insurance & Banking', blurb: 'A deep pool of fintech-ready professionals and partners.' },
    { name: 'Healthcare', blurb: 'A leading provider of technology professionals in the healthcare sector.' },
    { name: 'Manufacturing', blurb: 'Day-to-day technology solutions across the manufacturing floor.' },
    { name: 'Marketing & Communications', blurb: 'Technology expertise built over time in marcom domains.' },
  ],
  counters: [
    { num: 5000, suffix: '+', label: 'Professionals placed' }, // ⚠
    { num: 250, suffix: '+', label: 'Enterprise clients' },    // ⚠
    { num: 98, suffix: '%', label: 'Client retention' },       // ⚠
    { num: 15, suffix: '+', label: 'Industries served' },      // ⚠
  ],
}

export const BRIDGE = {
  h: ['CONNECTING', 'TALENT TO', 'OPPORTUNITY.'],
  lead: 'A true partnership is a two-way street — and our clients embrace this philosophy.',
  testimonials: [
    {
      q: 'Working with them has been an absolute pleasure. They insist on details, understand the requirement and strive to deliver quality resources. They have always exceeded our expectations.',
      a: 'CEO · Enterprise Client', // ⚠ attribution
    },
    {
      q: 'Just put your resource requirement before them and wait for the outcome. They go that extra mile and put in the effort necessary to deliver.',
      a: 'CEO · Technology Client', // ⚠
    },
    {
      q: 'Finding technology experts for projects across client locations was one of our toughest tasks. No longer. Efficient and effective resources, every time.',
      a: 'Delivery Director · Consulting Client', // ⚠
    },
    {
      q: 'They analyze the requirement and offer professionals who are qualified and great fits. It transformed how we hire across programming and SDET.',
      a: 'VP Engineering · Product Client', // ⚠
    },
  ],
  careersGate: 'JOIN THE TALENT SIDE',
}

export const ROLES = [
  { name: 'Business Analyst', meta: 'Analysis · Reporting' },
  { name: 'Application Analyst', meta: 'Requirements · Solutions' },
  { name: 'Automation Test QA Engineer', meta: 'Frameworks · Virtualization' },
  { name: 'Application Developer', meta: 'Design · Delivery' },
  { name: 'ETL Developer', meta: 'Data · Pipelines' },
  { name: 'QA Automation Engineer', meta: 'Selenium · Python' },
  { name: 'SQL Developer', meta: 'Databases · Strategy' },
  { name: 'UI Developer', meta: 'Java · Front-end' },
  { name: 'Full-Stack Application Developer', meta: 'Plans · Platforms' },
  { name: 'Axway Developer', meta: 'Integration · Multiple positions' },
  { name: 'Healthcare Analyst', meta: 'Domain · Delivery' },
]

export const CONTACT = {
  h: ['THE RIGHT TALENT', 'UNLOCKS', 'EVERYTHING.'],
  lead: "Tell us what you're building. We'll find the one who builds it with you.",
  cta: 'Start the conversation',
  needs: ['Staffing', 'Project delivery', 'Consulting'],
  // ⚠ placeholders — replace with Strativa details before launch
  address: '950 Herndon Pkwy, Suite 240, Herndon, VA 20170',
  email: 'hello@strativa.example',
  phone: '+1 571 000 0000',
  success: { h: 'The search is over.', p: 'We received your brief. A Strativa strategist will reach out within one business day.' },
}

export const APPLY = {
  steps: ['Basic Data', 'Technical Skills', 'Professional Skills'],
  success: { h: 'Welcome to the pool.', p: 'Your profile has entered the Talent Engine. If the fit is right, you will hear from us.' },
}

export const A11Y = {
  skipNote: 'This site is a single continuous 3D story. All content is available below as plain text.',
}
