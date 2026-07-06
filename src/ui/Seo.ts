import {
  A11Y, ASCENT, BOARD, BRAND, BRIDGE, CASCADE, CONTACT, ENGINE, HERO, QUOTES, ROLES, SERVICES, STORM,
} from '../data/content'

/** Semantic mirror of all content for SEO / assistive tech / no-WebGL (Blueprint §6). */
export function renderSeo(root: HTMLElement): void {
  root.innerHTML = `
    <header><h1>${BRAND.name} — ${BRAND.tagline}</h1><p>${BRAND.sub}</p></header>
    <main>
      <section aria-label="Introduction"><p>${A11Y.skipNote}</p><h2>${HERO.kicker}</h2><p>${HERO.sub}</p>
        <ul>${HERO.stats.map((s) => `<li>${s.num}${s.suffix} ${s.label}</li>`).join('')}</ul></section>
      <section aria-label="The problem"><h2>${STORM.h.join(' ')}</h2><p>${STORM.lead}</p>
        <ul>${QUOTES.map((q) => `<li>"${q.text}" — ${q.author}</li>`).join('')}</ul></section>
      <section aria-label="Our process"><h2>${ENGINE.kicker}</h2><p>${ENGINE.lead}</p>
        <ol>${ENGINE.process.map((p) => `<li>${p.k}: ${p.d}</li>`).join('')}</ol>
        <ul>${ENGINE.stamps.map((s) => `<li>${s}</li>`).join('')}</ul></section>
      <section aria-label="Mission and vision"><h2>${ASCENT.mission.k}</h2><p>${ASCENT.mission.t}</p>
        <h2>${ASCENT.vision.k}</h2><p>${ASCENT.vision.t}</p></section>
      <section aria-label="Strategy"><h2>${BOARD.h.join(' ')}</h2><p>${BOARD.lead}</p></section>
      <section aria-label="Services"><h2>Our Services</h2>
        <ul>${SERVICES.map((s) => `<li><strong>${s.name}</strong> — ${s.blurb}</li>`).join('')}</ul></section>
      <section aria-label="Industries"><h2>${CASCADE.h.join(' ')}</h2><p>${CASCADE.lead}</p>
        <ul>${CASCADE.industries.map((i) => `<li><strong>${i.name}</strong> — ${i.blurb}</li>`).join('')}</ul>
        <ul>${CASCADE.counters.map((c) => `<li>${c.num}${c.suffix} ${c.label}</li>`).join('')}</ul></section>
      <section aria-label="Clients"><h2>${BRIDGE.h.join(' ')}</h2><p>${BRIDGE.lead}</p>
        <ul>${BRIDGE.testimonials.map((t) => `<li>"${t.q}" — ${t.a}</li>`).join('')}</ul></section>
      <section aria-label="Careers"><h2>Open positions</h2>
        <ul>${ROLES.map((r) => `<li>${r.name} (${r.meta})</li>`).join('')}</ul></section>
      <section aria-label="Contact"><h2>${CONTACT.h.join(' ')}</h2><p>${CONTACT.lead}</p>
        <address>${CONTACT.address} · <a href="mailto:${CONTACT.email}">${CONTACT.email}</a> · ${CONTACT.phone}</address></section>
    </main>`
}
