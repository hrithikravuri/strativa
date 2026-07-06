# STRATIVA V4 — "THE RIGHT ONE"

One continuous cinematic Three.js scroll-world. No sections, no page breaks —
a single camera journey through eleven chapters, following one candidate from
a lone sheet of paper to the king on the board, then descending into how
Strativa makes it happen.

**The mandated opening sequence (exact):**

| # | Chapter | Beat |
|---|---------|------|
| 01 | The Page | One floating paper in a white void → thousands spiral into a vortex → the camera dives through |
| 02 | The Search | Aerial exit onto a porcelain crowd · glass search bar types "Searching for the right person…" · light beam sweeps · MATCH FOUND |
| 03 | The Selection | A chrome claw descends — deliberate, precise — and lifts only the chosen one |
| 04 | The Bridge | The claw places the candidate at a glass ribbon bridge; they walk while light warms and purple burns brighter |
| 05 | The King | At the center square, a quiet column of light — the candidate becomes the glowing king; pull-back reveals the board |
| 06 | The Depth | About Strativa — you see the hire, we build what's below (iceberg dive) |
| 07 | The Engine | Process — ANALYZE → MATCH → DELIVER inside the dark Talent Engine |
| 08 | The Ascent | Mission & vision — the capsule rises back into the light |
| 09 | The Spectrum | Services & technology — one light splits into nine practice bands |
| 10 | The Cascade | Industries, client success counters & testimonials ride the domino run |
| 11 | The Door | Careers & contact — the key turns, the camera passes through the keyhole |

Content architecture mirrors texperts-inc.com (content reference only); visual
design is 100% original. Copy lives in `src/data/content.ts` — single source
of truth; ⚠ marks placeholders pending sign-off (stats, client names, phone).

## Run

```bash
npm install
npm run dev        # http://localhost:5175
npm run build      # → dist/
npm run preview    # serve dist on :4173
```

`?debug` adds a stats pill and exposes `window.__app.snapTo(t)` for
deterministic scrubbing. `?q=1|2|3` forces a quality tier.

## Test

```bash
node tools/shot.mjs                  # visual sweep → shots/  (add t values or --mobile)
node tools/interact.mjs              # dial / careers / apply / contact flows
```

(Headless Chrome via puppeteer + SwiftShader — very slow but faithful.)

## Architecture

- `src/core/` — `Engine` (renderer + post: SMAA·Bloom·CA·Grade·Vignette·Noise,
  DPR governor), `ScrollDirector` (Lenis → master `t`), `SceneManager`
  (stations along +X, match-cut snaps), `Track` (fog/grade mood keyframes),
  `Quality` (T1–T3 tiers), `Bus` (state + events).
- `src/scenes/s01…s11` — one Station per chapter; each owns its set, a camera
  track (`camera(localT)`), and a scrub-safe `update`.
- `src/actors/` — PaperVortex (GPU-instanced sheet funnel), SearchBar (typed
  canvas + scan beam), Crowd (instanced figurines), Claw, ChessSet,
  Protagonist, Water.
- `src/materials/Palette.ts` — palette tokens, porcelain/chrome/glass
  materials, shared floor shader, troika text helpers, canvas textures.
- `src/ui/` — HUD, scroll-ranged copy Blocks, chapter Dial, Panels
  (careers → 3-step apply), contact form, WebAudio, cursor, loader, SEO mirror.

All assets procedural — payload ≈ 1.4 MB including fonts. Reduced-motion:
no smooth scroll, no idle loops, instant fades. Semantic mirror of every
section in `#seo-root`; Esc closes overlays; full keyboard path through DOM.
