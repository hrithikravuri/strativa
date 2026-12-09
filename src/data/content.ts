/**
 * Strativa — single source of truth for ALL site copy.
 * Story: "FROM UNCERTAINTY TO CERTAINTY" — one uninterrupted cinematic journey.
 * Ten chapters, one philosophy: great companies aren't built by hiring more
 * people — they're built by finding the right one.
 * Items marked ⚠ pending Strativa sign-off.
 */

export const BRAND = {
  name: 'STRATIVA',
  sub: 'TECH SOLUTIONS PRIVATE LIMITED',
  tagline: "We don't search. We discover.",
}

export interface Chapter {
  id: string
  num: string
  name: string
  /** global scroll range */
  range: [number, number]
}

/** The ten chapters. Every one physically transforms into the next:
 *  telescope → magnifier → compass → key → puzzle → blocks → cube → prism → domino → logo. */
export const CHAPTERS: Chapter[] = [
  { id: 'discovery',      num: '01', name: 'Discovery',      range: [0.0,   0.115] },
  { id: 'clarity',        num: '02', name: 'Clarity',        range: [0.115, 0.20]  },
  { id: 'alignment',      num: '03', name: 'Alignment',      range: [0.20,  0.31]  },
  { id: 'connection',     num: '04', name: 'Connection',     range: [0.31,  0.40]  },
  { id: 'completion',     num: '05', name: 'Completion',     range: [0.40,  0.505] },
  { id: 'structure',      num: '06', name: 'Structure',      range: [0.505, 0.60]  },
  { id: 'transformation', num: '07', name: 'Transformation', range: [0.60,  0.70]  },
  { id: 'precision',      num: '08', name: 'Precision',      range: [0.70,  0.815] },
  { id: 'momentum',       num: '09', name: 'Momentum',       range: [0.815, 0.91]  },
  { id: 'strativa',       num: '10', name: 'Strativa',       range: [0.91,  1.0]   },
]

/** The exact story typography — these lines ARE the narrative. Do not paraphrase. */
export const STORY = {
  discovery: {
    lines: ["WE DON'T SEARCH.", 'WE DISCOVER.', 'WHAT MOVES BUSINESSES FORWARD.'],
    kicker: 'BEYOND SEARCH',
    lead: 'Great companies aren’t built by hiring more people. They’re built by finding the right one.',
    side: ['PRECISION IN SELECTION.', 'EXCELLENCE IN DELIVERY.', 'IMPACT IN EVERY OUTCOME.'], // ⚠
  },
  clarity: {
    lines: ['WE LOOK DEEPER.', 'BECAUSE DETAILS MATTER.'],
    facets: ['CANDIDATE', 'SKILLS', 'EXPERIENCE', 'POTENTIAL'],
    kicker: 'PRECISION IN SELECTION',
    lead: 'Everything becomes crystal clear. The right skills. The right mindset. The right fit.',
    side: ['RIGHT SKILLS.', 'RIGHT MINDSET.', 'RIGHT FIT.'], // ⚠
  },
  alignment: {
    lines: ['DIRECTION MATTERS.', 'SO DOES THE PERSON TAKING IT.'],
    kicker: 'STRATEGY THAT POINTS',
    lead: 'We find direction. You reach destination. Right talent. Right time. Real impact.',
    pills: ['STRATEGY', 'TALENT'],
  },
  connection: {
    lines: ['THE RIGHT TALENT', 'UNLOCKS', 'EXTRAORDINARY OUTCOMES.'],
    kicker: 'THE RIGHT PARTNER',
    lead: 'Strategic hiring. Expert teams. Exceptional outcomes.',
  },
  completion: {
    lines: ["WE DON'T FILL POSITIONS.", 'WE COMPLETE TEAMS.'],
    kicker: 'THE PERFECT FIT',
    lead: 'We don’t just fill roles. We build the right teams that drive your business forward.',
  },
  structure: {
    lines: ['BUILT BLOCK BY BLOCK.', 'BUILT FOR IMPACT.'],
    kicker: 'CAPABILITY, ASSEMBLED',
    lead: 'The right pieces. The perfect fit. Extraordinary outcomes.',
    roles: ['DEVELOPERS', 'DESIGNERS', 'DATA ENGINEERS', 'PROJECT MANAGERS', 'CLOUD EXPERTS'],
  },
  transformation: {
    lines: ['COMPLEXITY.', 'ORGANIZED.', 'SIMPLE.'],
    kicker: 'SMARTER SOLUTIONS',
    lead: 'We simplify complex problems. Everything clicks into order.',
  },
  precision: {
    lines: ['DIFFERENT EXPERTISE.', 'ONE FOCUSED OUTCOME.'],
    kicker: 'ONE LIGHT · NINE DISCIPLINES',
    lead: 'We bring together the right talent with the right skills to build what matters most.',
  },
  momentum: {
    lines: ['ONE DECISION.', 'ENDLESS IMPACT.'],
    kicker: 'THE CHAIN REACTION',
    lead: 'The right talent sets everything in motion. Growth. Projects. Innovation. Transformation.',
  },
  strativa: {
    lines: ['STRATEGY.', 'TALENT.', 'TECHNOLOGY.', 'PERFECTLY ALIGNED.'],
    kicker: 'THE DESTINATION',
    lead: 'Everything you just travelled through has been leading here.',
  },
}

export const HERO = {
  kicker: 'STRATIVA TECH SOLUTIONS',
  sub: 'Strategic IT staffing, consulting & project delivery. We turn uncertainty into certainty — one right person at a time.',
  ctaPrimary: 'Build your team',
  ctaGhost: 'Begin the journey',
  stats: [
    { num: '10K', suffix: '+', label: 'Professionals onboarded' }, // ⚠
    { num: '500', suffix: '+', label: 'Enterprise clients' },      // ⚠
    { num: '98',  suffix: '%', label: 'Client retention' },        // ⚠
  ],
}

/** Chapter 8 — the prism splits one light into nine expertise beams. */
export interface Expertise { name: string; blurb: string; color: string }
export const EXPERTISE: Expertise[] = [
  { name: 'Cloud',                  blurb: 'Cloud platforms designed, migrated and run for scale.',            color: '#22d3ee' },
  { name: 'Artificial Intelligence', blurb: 'Applied AI and data intelligence that compounds decisions.',      color: '#3b82f6' },
  { name: 'Cybersecurity',          blurb: 'Security engineered in from the first line, not bolted on.',       color: '#4f46e5' },
  { name: 'Engineering',            blurb: 'Product-grade software engineering, end to end.',                  color: '#8b5cf6' },
  { name: 'Consulting',             blurb: 'Strategy and advisory that points before talent delivers.',        color: '#c026d3' },
  { name: 'Technology',             blurb: 'Modern stacks, chosen and mastered for your outcome.',             color: '#ec4899' },
  { name: 'Product',                blurb: 'Product thinking that ships — discovery through delivery.',        color: '#f43f5e' },
  { name: 'Digital Transformation', blurb: 'Legacy to leading-edge, transformed without the drama.',           color: '#f97316' },
  { name: 'Innovation',             blurb: 'New capabilities prototyped, proven and put to work.',             color: '#f59e0b' },
]

/** Chapter 9 counters ride the domino run. */
export const MOMENTUM_STATS = [
  { num: 1000, suffix: '+', label: 'Skilled professionals' }, // ⚠
  { num: 250,  suffix: '+', label: 'Enterprise clients' },    // ⚠
  { num: 500,  suffix: '+', label: 'Successful projects' },   // ⚠
  { num: 98,   suffix: '%', label: 'Client retention' },      // ⚠
]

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
  h: ['THE SEARCH', 'ENDS HERE.'],
  lead: "Tell us what you're building. We'll discover the one who builds it with you.",
  cta: 'Start the conversation',
  careers: 'Join the talent side',
  // ⚠ placeholders — replace with Strativa details before launch
  address: '950 Herndon Pkwy, Suite 240, Herndon, VA 20170',
  email: 'hello@strativa.example',
  phone: '+1 571 000 0000',
}

export const APPLY = {
  steps: ['Basic Data', 'Technical Skills', 'Professional Skills'],
  success: { h: 'Welcome to the pool.', p: 'Your profile is with us now. If the fit is right, you will hear from us.' },
}

export const A11Y = {
  skipNote: 'This site is a single continuous 3D story — from uncertainty to certainty. All content is available below as plain text.',
}
