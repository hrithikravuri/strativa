# STRATIVA — "From Uncertainty to Certainty" (v3)

A single continuous Three.js scroll-world. Ten chapters, one journey — every chapter's
hero object physically hands the story to the next:

**telescope → magnifier → compass → key → puzzle → blocks → cube → prism → domino → S-monogram**

| # | Chapter | Object | Beat |
|---|---|---|---|
| 01 | Discovery | telescope | "We don't search. We discover." — nebula of candidates |
| 02 | Clarity | magnifier | the lights are people; the lens finds the one |
| 03 | Alignment | compass | the needle locks; the floor lights the route |
| 04 | Connection | key | the turn — purple floods through the door |
| 05 | Completion | puzzle | the key IS the missing piece; seams ignite |
| 06 | Structure | blocks | the capability tower assembles, then compacts |
| 07 | Transformation | cube | five scroll-driven turns solve the scramble |
| 08 | Precision | prism | one beam → nine disciplines; **the spectrum is earned** |
| 09 | Momentum | domino | one decision, endless impact + counters |
| 10 | Strativa | monogram | the S assembles; contact + careers + footer |

## Run

```bash
npm install
npm run dev        # http://localhost:5174  (v3 uses its own ports)
npm run build      # → dist/
npm run preview    # serve dist on :4274
```

`?debug` adds a stats pill and exposes `window.__app.snapTo(t)` for deterministic scrubbing.

## Test

```bash
node tools/shot.mjs                 # 14-checkpoint visual sweep → shots/  (server :4291)
node tools/shot.mjs --mobile 0.02 0.66
node tools/interact.mjs             # dial / careers / apply / contact flows (server :4292)
```

(Headless Chrome via puppeteer, SwiftShader — slow but faithful.)

## Architecture

- `src/core/` — `Engine` (renderer + post: SMAA·DOF·Bloom·Grade·Vignette·Noise·CA, DPR governor),
  `ScrollDirector` (Lenis → master `t`), `SceneManager` (stations along +X, match-cut snaps),
  `Track` (fog/grade mood keyframes: violet flood at the key turn, warm lift after the prism),
  `Quality` (T1–T3 tiers), `Bus` (state + events).
- `src/scenes/c01…c10` — one Station per chapter; each owns its set, camera track
  (`camera(localT)`), and scrub-safe `update(dt, time, localT)`.
- `src/actors/` — `Crowd` (instanced porcelain figures), `Protagonist` (the gradient one),
  `Magnifier`, `Props` (telescope · S-key · block unit).
- `src/materials/Palette.ts` — palette tokens, porcelain/chrome/glass materials, the shared
  floor shader (grid·circuit·ripple·neon-square, station-local coords), troika text helpers,
  story textures (nebula, dial, jigsaw, chips, key/S shapes, orbit rings).
- `src/ui/` — HUD, scroll-ranged copy Blocks, chapter Dial (live thumbs), Panels
  (careers → 3-step apply), contact form, procedural WebAudio, custom cursor, loader, SEO mirror.
- `src/data/content.ts` — **all copy** (single source of truth; ⚠ marks placeholders pending
  Strativa sign-off: stats, contact details).

## Notes

- All assets are **procedural** (no GLB/textures downloaded) — total payload ≈ 1.4 MB incl. fonts.
- The cube solve, domino run and every reveal are **scrubbed from scroll** — reverse-safe.
- Audio is synthesized WebAudio, muted by default, ducks under panels; the bed lifts when the
  spectrum is earned.
- Reduced-motion: no smooth scroll, no idle loops, instant block fades.

## Accessibility / SEO

Semantic mirror of every chapter in `#seo-root`; keyboard: Esc closes overlays, ←/→ steps
expertise bands, full tab path through DOM; aria labels on all controls.
