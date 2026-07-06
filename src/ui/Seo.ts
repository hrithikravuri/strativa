import {
  A11Y, ASCENT, BRAND, BRIDGE, CAREERS, CASCADE, CONTACT, DEPTH, ENGINE, HERO_STATS,
  KING, PAGE, QUOTES, ROLES, SEARCH, SELECTION, SERVICES, TECH, TESTIMONIALS,
} from '../data/content'

/** Semantic mirror of all content for SEO / assistive tech / no-WebGL. */
export function renderSeo(root: HTMLElement): void {
  root.innerHTML = `
    <header><h1>${BRAND.name} — ${BRAND.tagline}</h1><p>${BRAND.sub}</p></header>
    <main>
      <section aria-label="Introduction"><p>${A11Y.skipNote}</p>
        <h2>${PAGE.h.join(' ')}</h2><p>${PAGE.lead}</p>
        <ul>${HERO_STATS.map((s) => `<li>${s.num}${s.suffix} ${s.label}</li>`).join('')}</ul></section>
      <section aria-label="The search"><h2>${SEARCH.h.join(' ')}</h2><p>${SEARCH.lead}</p>
        <ul>${QUOTES.map((q) => `<li>"${q.text}" — ${q.author}</li>`).join('')}</ul></section>
      <section aria-label="The selection"><h2>${SELECTION.h.join(' ')}</h2><p>${SELECTION.lead}</p></section>
      <section aria-label="The bridge"><h2>${BRIDGE.h.join(' ')}</h2><p>${BRIDGE.lead}</p></section>
      <section aria-label="Strategy"><h2>${KING.h.join(' ')}</h2><p>${KING.lead}</p></section>
      <section aria-label="About Strativa"><h2>${DEPTH.h.join(' ')}</h2><p>${DEPTH.lead}</p>
        <ul>${DEPTH.depthLabels.map((d) => `<li>${d}</li>`).join('')}</ul></section>
      <section aria-label="Our process"><h2>${ENGINE.kicker}</h2><p>${ENGINE.lead}</p>
        <ol>${ENGINE.process.map((p) => `<li>${p.k}: ${p.d}</li>`).join('')}</ol>
        <ul>${ENGINE.stamps.map((s) => `<li>${s}</li>`).join('')}</ul></section>
      <section aria-label="Mission and vision"><h2>${ASCENT.mission.k}</h2><p>${ASCENT.mission.t}</p>
        <h2>${ASCENT.vision.k}</h2><p>${ASCENT.vision.t}</p></section>
      <section aria-label="Services"><h2>Our Services</h2>
        <ul>${SERVICES.map((s) => `<li><strong>${s.name}</strong> — ${s.blurb}</li>`).join('')}</ul>
        <h3>Technology expertise</h3><p>${TECH.join(' · ')}</p></section>
      <section aria-label="Industries and impact"><h2>${CASCADE.h.join(' ')}</h2><p>${CASCADE.lead}</p>
        <ul>${CASCADE.industries.map((i) => `<li><strong>${i.name}</strong> — ${i.blurb}</li>`).join('')}</ul>
        <ul>${CASCADE.counters.map((c) => `<li>${c.num}${c.suffix} ${c.label}</li>`).join('')}</ul></section>
      <section aria-label="Testimonials"><h2>Clients &amp; voices</h2>
        <ul>${TESTIMONIALS.map((t) => `<li>"${t.q}" — ${t.a}</li>`).join('')}</ul></section>
      <section aria-label="Careers"><h2>${CAREERS.h}</h2><p>${CAREERS.lead}</p>
        <ul>${ROLES.map((r) => `<li>${r.name} (${r.meta})</li>`).join('')}</ul></section>
      <section aria-label="Contact"><h2>${CONTACT.h.join(' ')}</h2><p>${CONTACT.lead}</p>
        <address>${CONTACT.address} · <a href="mailto:${CONTACT.email}">${CONTACT.email}</a> · ${CONTACT.phone}</address></section>
    </main>`
}
