import {
  A11Y, BRAND, CHAPTERS, CONTACT, EXPERTISE, HERO, MOMENTUM_STATS, ROLES, STORY,
} from '../data/content'

/** Semantic mirror of all content for SEO / assistive tech / no-WebGL. */
export function renderSeo(root: HTMLElement): void {
  const s = STORY
  root.innerHTML = `
    <header><h1>${BRAND.name} — ${BRAND.tagline}</h1><p>${BRAND.sub}</p></header>
    <main>
      <section aria-label="Introduction"><p>${A11Y.skipNote}</p>
        <h2>${s.discovery.lines.join(' ')}</h2><p>${s.discovery.lead}</p><p>${HERO.sub}</p>
        <ul>${HERO.stats.map((t) => `<li>${t.num}${t.suffix} ${t.label}</li>`).join('')}</ul></section>
      <section aria-label="Clarity"><h2>${s.clarity.lines.join(' ')}</h2><p>${s.clarity.lead}</p>
        <ul>${s.clarity.facets.map((f) => `<li>${f}</li>`).join('')}</ul></section>
      <section aria-label="Alignment"><h2>${s.alignment.lines.join(' ')}</h2><p>${s.alignment.lead}</p></section>
      <section aria-label="Connection"><h2>${s.connection.lines.join(' ')}</h2><p>${s.connection.lead}</p></section>
      <section aria-label="Completion"><h2>${s.completion.lines.join(' ')}</h2><p>${s.completion.lead}</p></section>
      <section aria-label="Structure"><h2>${s.structure.lines.join(' ')}</h2><p>${s.structure.lead}</p>
        <ul>${s.structure.roles.map((r) => `<li>${r}</li>`).join('')}</ul></section>
      <section aria-label="Transformation"><h2>${s.transformation.lines.join(' ')}</h2><p>${s.transformation.lead}</p></section>
      <section aria-label="Expertise"><h2>${s.precision.lines.join(' ')}</h2><p>${s.precision.lead}</p>
        <ul>${EXPERTISE.map((e) => `<li><strong>${e.name}</strong> — ${e.blurb}</li>`).join('')}</ul></section>
      <section aria-label="Momentum"><h2>${s.momentum.lines.join(' ')}</h2><p>${s.momentum.lead}</p>
        <ul>${MOMENTUM_STATS.map((c) => `<li>${c.num}${c.suffix} ${c.label}</li>`).join('')}</ul></section>
      <section aria-label="Strativa"><h2>${s.strativa.lines.join(' ')}</h2><p>${s.strativa.lead}</p></section>
      <section aria-label="Careers"><h2>Open positions</h2>
        <ul>${ROLES.map((r) => `<li>${r.name} (${r.meta})</li>`).join('')}</ul></section>
      <section aria-label="Contact"><h2>${CONTACT.h.join(' ')}</h2><p>${CONTACT.lead}</p>
        <address>${CONTACT.address} · <a href="mailto:${CONTACT.email}">${CONTACT.email}</a> · ${CONTACT.phone}</address></section>
      <nav aria-label="Chapters"><ol>${CHAPTERS.map((c) => `<li>${c.num} — ${c.name}</li>`).join('')}</ol></nav>
    </main>`
}
