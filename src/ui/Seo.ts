import {
  A11Y, BRAND, CHAPTERS, CONTACT, EXPERTISE, HERO, MOMENTUM_STATS, ROLES, STORY,
} from '../data/content'

/** Semantic mirror of all content for SEO / assistive tech / no-WebGL. */
export function renderSeo(root: HTMLElement): void {
  const chapterSections = CHAPTERS.map((c) => {
    const s = (STORY as any)[c.id]
    if (!s) return ''
    return `<section aria-label="${c.name}">
      <h2>${c.num} · ${c.name} — ${s.kicker}</h2>
      <p><strong>${s.lines.join(' ')}</strong></p>
      <p>${s.lead}</p>
    </section>`
  }).join('')

  root.innerHTML = `
    <header><h1>${BRAND.name} — ${BRAND.tagline}</h1><p>${BRAND.sub}</p></header>
    <main>
      <section aria-label="Introduction"><p>${A11Y.skipNote}</p><h2>${HERO.kicker}</h2><p>${HERO.sub}</p>
        <ul>${HERO.stats.map((s) => `<li>${s.num}${s.suffix} ${s.label}</li>`).join('')}</ul></section>
      ${chapterSections}
      <section aria-label="Expertise"><h2>Nine disciplines, one outcome</h2>
        <ul>${EXPERTISE.map((s) => `<li><strong>${s.name}</strong> — ${s.blurb}</li>`).join('')}</ul></section>
      <section aria-label="Impact"><h2>Momentum</h2>
        <ul>${MOMENTUM_STATS.map((c) => `<li>${c.num}${c.suffix} ${c.label}</li>`).join('')}</ul></section>
      <section aria-label="Careers"><h2>Open positions</h2>
        <ul>${ROLES.map((r) => `<li>${r.name} (${r.meta})</li>`).join('')}</ul></section>
      <section aria-label="Contact"><h2>${CONTACT.h.join(' ')}</h2><p>${CONTACT.lead}</p>
        <address>${CONTACT.address} · <a href="mailto:${CONTACT.email}">${CONTACT.email}</a> · ${CONTACT.phone}</address></section>
    </main>`
}
