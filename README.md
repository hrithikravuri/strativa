# STRATIVA — "The Right One"

A single continuous Three.js scroll-world implementing the approved creative direction in
[`/root/three/STRATIVA_CREATIVE_DIRECTION.md`](../three/STRATIVA_CREATIVE_DIRECTION.md).

One camera journey through ten stations: **Sea → Storm → Below → Engine → Ascent → Board →
Spectrum → Cascade → Bridge → Key**, following one glowing figurine from anonymity to impact.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # → dist/  (~300 KB gz JS total)
npm run preview    # serve dist on :4173
```

`?debug` adds a stats pill and exposes `window.__app.snapTo(t)` for deterministic scrubbing.

## Test

```bash
node tools/shot.mjs                 # 14-checkpoint visual sweep → shots/
node tools/shot.mjs --mobile 0.02 0.66
node tools/interact.mjs             # dial / careers / apply / contact flows
```

(Headless Chrome via puppeteer, SwiftShader — slow but faithful.)

## Architecture (Blueprint §6)

- `src/core/` — `Engine` (renderer + post: SMAA·Bloom·CA·Grade·Vignette·Noise, DPR governor),
  `ScrollDirector` (Lenis → master `t`), `SceneManager` (stations along +X, match-cut snaps),
  `Track` (fog/grade mood keyframes), `Quality` (T1–T3 tiers), `Bus` (state + events).
- `src/scenes/s01…s10` — one Station class per scene; each owns local set, camera track
  (`camera(localT)`), and scrub-safe `update`.
- `src/actors/` — reusable set pieces (Crowd instancing, CVSwarm GPU tornado, Water, Claw,
  ChessSet, Protagonist…).
- `src/materials/Palette.ts` — palette tokens, porcelain/chrome/glass materials, the shared
  floor shader (grid·circuit·ripple·checker·neon-square), troika text helpers, canvas textures.
- `src/ui/` — HUD, scroll-ranged copy Blocks, chapter Dial (live thumbs), Panels
  (careers → 3-step apply), contact form, procedural WebAudio, custom cursor, loader, SEO mirror.
- `src/data/content.ts` — **all copy** (single source of truth; ⚠ marks placeholders pending
  Strativa sign-off: stats, contact details, client names, testimonial attributions).

## Notes & deviations from blueprint (technical adaptations only)

- All assets are **procedural** (no GLB/KTX2 pipeline needed) — total payload ≈ 1.4 MB incl. fonts.
- DOF omitted (bloom + fog carry depth); physics baked in code (dominoes, claw) — scrub-safe.
- Audio is synthesized WebAudio (no files), muted by default, ducks under panels.
- Reduced-motion: no smooth scroll, no idle loops, instant block fades.

## Accessibility / SEO

Semantic mirror of every section in `#seo-root`; keyboard: Esc closes overlays, ←/→ steps
spectrum bands, full tab path through DOM; aria labels on all controls.
