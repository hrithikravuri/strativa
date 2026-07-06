# STRATIVA — "THE RIGHT ONE"
## Complete Creative Direction, Story & Technical Blueprint for a Flagship Three.js Website

> **Positioning:** Strativa Tech Solutions — strategic IT staffing, consulting & project delivery.
> **Ambition:** Awwwards SOTD / FWA / CSSDA. One continuous cinematic scroll-world.
> **Content source:** texperts-inc.com (content only — visual design 100% original).
> **This document is implementation-ready. No further creative decisions required.**

---

# PHASE 1 — REFERENCE ANALYSIS

79 unique reference boards were studied. They are not random inspiration — they are Strativa brand concept art. Analysis below is grouped by metaphor family, then synthesized into recurring patterns, keepers, and rejects.

## 1.1 Reference Families

### A. OPTICS / SEARCH — magnifier, telescope, lens ring
*(refs: 0440042f, 11c0c9f8, 9f5f3f5e, f563f824, 72a91e56, b2197868, aa19176f, 5b157c28)*
- **Style:** white-porcelain crowd scenes; one hero optic instrument in chrome + violet glass.
- **Camera:** low hero angle or top-down through the lens; telescope shots use dramatic diagonal.
- **Lighting:** soft studio wrap, glow concentrated inside the lens (galaxy/nebula inside telescope lens = "we see further").
- **Mood:** curiosity, precision, revelation.
- **Animation ideas:** lens sweeps over crowd → the one under focus lights up; refraction shader inside glass; orbit rings with beads around the scene.
- **Interaction:** cursor = the lens (mouse moves magnifier, magnifying/highlighting figures in real time).
- **Materials:** chrome, clear glass IOR 1.5, frosted porcelain.
- **Strongest:** magnifier-over-crowd with "found" glow (11c0c9f8); galaxy-in-lens (aa19176f).
- **Combine:** magnifier + crowd + spotlight-reveal → Hero scene.
- **Avoid:** telescope as separate scene (duplicates the "search" beat).

### B. THE CROWD / THE FLOOD — figurine fields, resume tornado, resume racks, file library
*(refs: 05b931b5, 0440042f, B329235E PNG, IMG_2930, IMG_2933, 32651f51, 331b3ac2, 693e2b1c, 9f5dd289, a7e8239a, 455e7140)*
- **Style:** thousands of identical matte-white minifigures; paper CVs swirling in a glowing vortex; infinite card racks / circular library maze.
- **Camera:** high aerial for scale; ground-level for oppression of sameness.
- **Mood:** overwhelm → clarity. This is the PROBLEM imagery.
- **Animation:** GPU-instanced crowd idle sway; tornado of instanced cards with curl-noise; one card snaps out of chaos into hand/claw.
- **Physics:** turbulence field for tornado; none needed for crowd.
- **Strongest:** resume tornado (dark versions IMG_2930/2933 are more cinematic than light B329235E); "BEST MATCH" card popping from rack (32651f51, 331b3ac2).
- **Avoid:** literal bookshelf library (static, less kinetic than tornado).

### C. THE MACHINE / SELECTION — claw machine, robotic claw, scanner stack, talent engine
*(refs: 05b931b5, e918e6d5→claw+cube, f6068bed dark claw machine, effef89d scanner hologram stack, 995db224 dark homepage, 883BB591 dark storyboard PNG)*
- **Style:** TWO worlds exist in the refs: the porcelain light-world AND a deep-navy dark-world ("Strativa Talent Engine") with glowing cyan/violet holograms.
- **The dark storyboard PNG (883BB591) is decisive:** the client already thinks in a 4-act story — *01 THE RESUME → 02 THE CROWD → 03 THE SELECTION → 04 THE IMPACT*. We honor and expand this arc.
- **Camera:** frontal reverence (machine as altar); macro on claw grip.
- **Lighting:** dark world = emissive holograms, rim light, volumetric shafts.
- **Animation:** scanner rings sweep a figure; layered analysis planes (SKILLS / EXPERIENCE / EXPERTISE / INTELLIGENCE / POTENTIAL) stack up; claw descends, grips, lifts the glowing one.
- **Mood:** intelligence, rigor, sci-fi seriousness — the "how" behind the magic.
- **Strongest:** scanner hologram stack (effef89d) + claw lift (f6068bed). Side-panel process labels ANALYZE → MATCH → DELIVER (995db224).
- **Avoid:** cartoon claw-machine cabinet as literal toy (arcade = luck; we are the opposite of luck — keep the claw, lose the joystick).

### D. WATERLINE — iceberg
*(refs: 0cdda862 "WE BUILD WHAT DRIVES", 8565bd0b "YOU SEE THE HIRE / WE BUILD WHAT'S BELOW")*
- **Style:** split composition — white sky above, glowing violet tech-iceberg below water.
- **This is the PERFECT light→dark transition device** — the camera dives through the waterline to enter the dark Engine world and surfaces again after.
- **Animation:** water plane with refraction; underwater fog; circuit veins pulsing in the berg.
- **Strongest idea in the whole set for a narrative hinge.**

### E. STRATEGY — chess
*(refs: 58471671 crystal-rainbow king, 5986dc49, 8064b0cd rainbow glass king, 81644de6 black king, 63b652c3, 6110f2b7, f0705428, bc529b18, 0d61e80a)*
- **Style:** porcelain chess sets on glowing-grid boards; ONE polychrome/gradient king among white pieces; neon square edges (blue/pink/orange) under pieces.
- **Camera:** board-level dolly (feels like walking the board), slow orbit around the king.
- **Mood:** mastery, intent, calm power. This is the STRATEGY beat.
- **Animation:** pieces glide with trailing light on the board grid; camera parallax between pieces; the placed "chosen one" morphs into / lands beside the king.
- **Strongest:** crystal gradient king among porcelain pieces (58471671, 8064b0cd); isometric glowing paths (bc529b18).
- **Avoid:** black-vs-white "war" framing (81644de6) — we tell placement, not conflict.

### F. MATCH / CONNECTION — puzzle, chain link, magnet, tuning fork, network, roads, bridge
*(refs: 79b14a75, 67776f44, c8e66799 puzzle; 24f90fa1 chain-link cards; 8d62c728, b948edff magnet; 53f6797b tuning fork ripples; 6074069e molecule network; f777903b roads; 373d9d58, e1fc2d91 bridge talent→city)*
- **Style:** two halves meeting — talent card + business card joined by a glowing chain; the missing puzzle piece descending into the glowing socket; a bridge from "TALENT" platform to a porcelain city "OPPORTUNITY".
- **Mood:** completion, resonance, inevitability.
- **Animation:** puzzle piece click = full-screen light pulse; magnet pulls chrome/violet beads; tuning fork emits ripple rings that align scattered spheres; miniature figures walk the bridge.
- **Strongest:** glowing puzzle socket (79b14a75) as the MATCH climax trigger; bridge-to-city (373d9d58/e1fc2d91) as the RESOLUTION landscape.
- **Avoid:** magnet + tuning fork as separate scenes (same message as puzzle — pick puzzle; fork/magnet demoted to micro-moments if needed).

### G. OUTCOME / MULTIPLICATION — dominoes, key & lock, gears, Rubik's, prism, elevator, lego, ingredients, passport, orchestra, compass
*(refs: 8565bd0b, f2963898, 8bb3a777 dominoes; 7ec7a4ff, c8e66799, 1aab9d39 key/lock; 0c258f55, 2c43f2a9-gear turbine; 76a80c17, 899579e1 Rubik's; 4db52e95, 7e57f0de, 9b6724f3 prism; 517669d8, ef3f3e4f, 2c43f2a9 elevator; 70e691f5 lego; a8459551 bowl; 06b7a301, 553dfb64, 95c02603, da86792d passport stamps; 93369b90, a9245196, b8dc4b2f orchestra; b3d7ab37, f563f824-compass)*
- **Prism** (4db52e95, 7e57f0de): white light → spectrum bands labeled STRATEGY/TECHNOLOGY/…/EXECUTION. **The single best services visualization in the set** — and it justifies the rainbow logo variant: *the spectrum is EARNED at the climax; the world is monochrome+indigo until the right person is placed, then splits into full color.*
- **Dominoes** (f2963898 cards with person icons; 8bb3a777 first card = S-branded): one push → cascade = compounding impact + stats. **Keep for Act IV.**
- **Key & lock** (7ec7a4ff, c8e66799): "talent unlocks everything" + keyhole = a literal camera portal for the finale. **Keep as final CTA.**
- **Elevator** (517669d8, ef3f3e4f): ascent through labeled floors (POTENTIAL→SKILLS→RIGHT FIT→EXPERTISE→LEADERSHIP). **Keep as the ascent transition out of the dark act.**
- **Passport stamps** (95c02603 etc.): verification badges — TECHNOLOGY VERIFIED, SKILLS ASSESSED, CULTURE FIT APPROVED, RIGHT TALENT MATCHED. **Re-used as hologram "stamps" in the Engine scan, not as a paper passport scene.**
- **Rejects & why:**
  - *Orchestra/conductor* (a9245196 photoreal hand): photoreal humans break the porcelain world; message duplicated by chess+prism.
  - *Shopping cart/basket* (a3c1d2bd, 42603451, 5252de09): commodifies people; real photos in cards feel stocky; off-premium.
  - *Rubik's cube*: strong but redundant with puzzle; solving cube ≠ single-hero narrative.
  - *Lego bricks*: too playful for the tone we lock.
  - *Compass / gears / bowl of ingredients*: nice one-liners, but each restates strategy/fit; excess metaphors dilute the single-world illusion.
  - *Crowd of photoreal people* (05b931b5 fringes): uncanny; all crowds become stylized porcelain figurines.

## 1.2 Recurring Patterns (the codified brand system)

1. **"We don't X. We Y."** — negation→elevation copy structure. Appears in 30+ refs. It becomes our chapter-title system.
2. **Porcelain world:** infinite white/light-grey seamless studio, glossy floor, soft shadows; objects in glossy white ceramic, chrome, and violet/indigo glass.
3. **One glowing exception:** in every crowd, exactly one element carries the gradient (indigo→violet). The entire brand = *the one that's different*.
4. **Type IS set-design:** massive heavy sans words placed IN 3D space — arched, mirrored, wrapping around objects, receding with perspective. Dark navy + one gradient word per composition.
5. **Two-tier palette:** base = navy/indigo/violet on white; **full spectrum (blue→violet→magenta→orange) is reserved** for strategy/prism/climax moments.
6. **Floor graphics:** glowing circuit traces, grid seams, neon square outlines, ripple rings — the floor narrates energy flow.
7. **Dark counter-world:** deep navy #0A0E2E holographic engine room — used as the "beneath the surface" act, bridged by the iceberg waterline.
8. **UI chrome:** logo top-left, hamburger top-right, tiny uppercase tracking-wide side labels, "SCROLL TO EXPLORE" bottom-center, stat chips (e.g. 5000+ / 250+ / 98% / 15+).

---

# PHASE 2 — THE STORY

## "THE RIGHT ONE" — one scroll, one world, one hire's journey

We do not build sections. We build **one continuous tracking shot** through a single world, following a single porcelain figure — *the Candidate* — from anonymity to impact. The visitor IS the client: they arrive drowning in sameness, descend into Strativa's engine, watch precision selection happen, and surface into a world transformed by one right placement.

### Dramatic arc

| Act | Beats | Emotional target | World state |
|---|---|---|---|
| **I. THE SEA** (Beginning) | Hero crowd → Resume storm | Overwhelm, recognition of the problem | White, monochrome, quiet |
| **II. THE DEPTH** (Middle) | Waterline dive → The Engine → The Ascent | Trust: rigor behind the magic | Dark navy, holographic |
| **III. THE MATCH** (Climax) | The Board → The Prism → The Click | Awe: one placement changes everything | Light returns → **full spectrum unlocks** |
| **IV. THE CASCADE** (Ending) | Dominoes → The Bridge → The Key | Momentum, partnership, action | Warm, polychrome accents, alive |

### The through-line object
A single porcelain figurine — lit indigo from Scene 1 — is the protagonist. The lens finds it; the tornado threatens to bury it; the scanner analyzes it; the claw lifts it; the elevator raises it; it lands on the chess board as the gradient king; its light feeds the prism; the spectrum pushes the first domino; the dominoes bridge to the city; the city's door is a keyhole; the key turns; the story hands the visitor the pen (contact form).

**Every transition is a match-cut** (shape or motion continuity), so the world never "changes page":

1. Magnifier ring → becomes the tornado's eye (circle→vortex).
2. Tornado funnel tip touches the ocean → ripple → camera follows a sinking resume through the **waterline** (light→dark).
3. Sinking resume lands on the Engine's scan platform (paper→hologram).
4. Claw lifts figure into a glass **elevator shaft** directly above (grip→release→rise).
5. Elevator breaches the waterline; water sheets off the glass; capsule floor tiles seam-match the **chessboard** grid (circle capsule → square tile).
6. King's crown catches a light shaft → beam enters the **prism** (light continuity).
7. Spectrum bands land as colored edge-lights of standing **dominoes** (color continuity).
8. Last domino falls flat = first deck plate of the **bridge** (object continuity).
9. Bridge ends at the city gate whose door is a **keyhole**; the S-key turns; camera passes THROUGH the keyhole into the final room (portal cut).

---

# PHASE 3 — CONTENT MAP (texperts-inc.com → story)

All copy is adapted to the "We don't X. We Y." voice; original meaning preserved. Placeholder items marked ⚠ need client confirmation for Strativa (source values shown).

| # | Source content | Destination scene | Why it belongs there | Visual metaphor | Enter / Exit |
|---|---|---|---|---|---|
| 1 | Hero positioning: "recognized and trusted leader in IT Staffing Solutions… innovative and constructive approach" | **S1 Hero** | First-impression promise | Magnifier finds the one in a porcelain crowd | Loader light-bloom / lens→vortex |
| 2 | Hiring-wisdom quotes (Aristotle, Greg Savage, Jim Collins, Robert Half, Ratan Tata) | **S1–S2** as floating micro-quotes etched in space | They dramatize the problem; too good to cut, too thin for a section | Engraved glass shards drifting among CVs | Fade with parallax |
| 3 | "Why Choose Us — Cost of hiring… broad screening process gives results" | **S2 The Storm** (problem) + **S4 Engine** (answer) | Split the pain (S2) from the proof (S4) | 10,000 CVs in a vortex / scanner rigor | Vortex→waterline |
| 4 | Process implied by site (screening) + dark ref labels ANALYZE→MATCH→DELIVER | **S4 The Engine** | The "how" deserves the most technical scene | Hologram scan stack + claw selection + verification stamps | Sink-in / claw-lift |
| 5 | Mission ("help clients achieve their most ambitious goals…") & Vision ("most sought-after staffing & IT solutions provider") | **S5 The Ascent** | Rising elevator = aspiration; floors literalize growth | Glass elevator, floor labels POTENTIAL→…→LEADERSHIP | Claw hand-off / waterline breach |
| 6 | Strategy positioning (implied brand voice) | **S6 The Board** | Strategy beat before services | Gradient king placed among porcelain pieces | Tile seam-match / light beam |
| 7 | **Our Services** (9): Web Development · Application Design & Development · Business Analysis · Database Design & Administration · Project Management · Software Development & Engineering · System Analysis · Quality Assurance · Technical Writing | **S7 The Prism** | Nine expertise bands from one light source = "Different expertise. One focused outcome." | Prism splits the king's light into 9 labeled spectral bands | Beam-in / spectrum→domino edges |
| 8 | **Domain Expertise** (5): Technology · Insurance & Banking · Healthcare · Manufacturing · Marketing & Communications | **S8 The Cascade** | Industries are where impact lands | Each fallen domino reveals an industry pane | Spectrum color / last-domino→bridge deck |
| 9 | ⚠ Stats (placeholder set: 5000+ professionals placed · 250+ enterprise clients · 98% retention · 15+ industries — source site shows none; ref boards show 10K+/500+/98% and 5000+/200+/98%/15+) | **S8** as counters riding the cascade | Numbers = momentum | Odometer counters on floor circuit lines | Count-up on entry |
| 10 | "Our Clients — A true partnership is a two-way street" + client logos | **S9 The Bridge** | Partnership = two connected shores | Logo constellation orbiting the city | Domino→deck / orbit settle |
| 11 | 4 Testimonials (CEOs) | **S9** floating glass quote-cards | Voices of the far shore | Frosted glass cards on orbit rings, auto-cycle + drag | Orbit in/out |
| 12 | **Positions** (11 roles: Business Analyst, Application Analyst, Automation Test QA, Application Developer, ETL Developer, QA Automation, SQL Developer, UI Developer, Full-Stack Developer, Axway Developer, Healthcare Analyst) + "Apply Job" 3-step form (Basic Data / Technical / Professional) | **S9 side-quest panel** "JOIN THE TALENT SIDE" → overlay | Careers must not break the client-journey spine; it's a portal, not a stop | Keychain talent-tags carousel (a7e8239a) in an overlay | Slide-over DOM panel |
| 13 | Contact: ⚠ 950 Herndon Pkwy Suite 240, Herndon VA · info@texperts-inc.com · 571-3TXP-INC → replace with Strativa's details | **S10 The Key** | The ask, after the proof | Through-the-keyhole room; form on glass panel | Keyhole portal / none (end) |
| 14 | Nav (Home, Company, Clients, Services, Positions, Team, Contact) | Global hamburger → chapter index with live scene thumbnails | One-world site = chapters, not pages | Radial chapter dial | Warp-scrub to chapter |

---

# PHASE 4 — SCENE PLANNING

Scroll space: **1000vh virtual** (10 screens). Percentages = global scroll progress. One master camera on a spline; scenes are stations.

---

### S0 · LOADER — "Gathering Light" (pre-scroll)
- **Purpose:** set tone in <3s; mask asset loading.
- **Visual:** black-to-porcelain gradient; the S-monogram as clear glass monolith; light particles stream INTO it, filling it indigo→violet as assets load. % ticker in mono font.
- **Three.js:** 1 glass mesh (refraction via transmission), GPU particle stream (5k), HDRI low-res first.
- **Transition out:** monolith flashes → bloom whiteout → resolves into S1 sky; audio "hum" swells (if sound on).
- **Perf:** runs while decoding KTX2/DRACO; cap particles on mobile (1k).

### S1 · HERO — "The Sea of Same" (0–10%)
- **Purpose:** hook + brand promise + the problem in one image.
- **Inspiration:** 0440042f, 11c0c9f8, 9f5f3f5e.
- **Set:** infinite porcelain floor; 8,000 instanced matte figurines in loose grid to horizon; soft fog; giant 3D type "WE DON'T SEARCH." (navy, arched) / "WE SELECT." (gradient, below-line).
- **Camera:** starts 30° high looking across the crowd; slow push-in.
- **Objects:** InstancedMesh figurines (1 geometry, 3 LODs), chrome magnifier (rim + handle + glass), floating HTML overlay (headline, sub, CTAs, stat chips).
- **Copy:** H1 *"We don't search. We select."* · Sub *"A recognized leader in IT staffing & solutions — an innovative, constructive approach to your business needs."* · CTAs: **Build your team** / **Explore how** · chips: 5000+ · 250+ · 98% ⚠.
- **Lighting:** 2 soft area lights + HDRI studio; magnifier glass casts caustic disc.
- **Interaction:** magnifier follows cursor (lerped, ±20°); figures inside its projected circle raise 4cm + tint 10% indigo; on idle 6s, magnifier auto-drifts to the protagonist and locks — it ignites full gradient (the story's spark).
- **Scroll animation:** 0–6%: push through crowd rows (parallax). 6–10%: magnifier ring centers screen → CVs start peeling off figures' hands upward.
- **Micro:** stat chips count up on load; CTA arrow-fill hover; figurine heads track lens subtly.
- **Transition out (match-cut):** lens circle = tornado eye; camera passes through the glass, world tints.
- **Perf:** instancing + LOD; figures beyond 60m are impostors (billboard atlas). Draw calls ≤ 40.

### S2 · THE STORM — "10,000 Résumés" (10–20%)
- **Purpose:** dramatize hiring chaos (Why-Choose-Us pain copy).
- **Inspiration:** IMG_2930/2933 tornado, B329235E.
- **Set:** same floor, sky dims to lavender-grey; 2,500 instanced CV cards spiral in a 40m funnel; quote-shards (Aristotle/Savage/Collins/Half/Tata) orbit slowly.
- **Camera:** helical descent around the funnel (1.25 turns).
- **Copy:** *"Every open role summons a storm."* · *"Cost of hiring in a competitive market is a major task — screening is everything."*
- **Particles/physics:** curl-noise flow field drives cards (GPGPU position texture); protagonist figure stands calm at funnel base, spotlighted.
- **Shaders:** card shader = paper albedo + person-icon mask + velocity-stretch blur; funnel core god-ray cylinder.
- **Interaction:** cursor pushes a radial impulse into the flow field (cards flee the pointer); click emits a shockwave ripple.
- **Scroll:** 10–16% descend; 16–20% all cards freeze mid-air (time-stop beat) except ONE that glows and falls toward the floor-ocean.
- **Transition out:** floor becomes water (material morph, ripple rings); the glowing CV pierces the surface; camera follows it down. Whiteout→dark gradient across the waterline (iceberg silhouette visible below: 0cdda862 / 8565bd0b).
- **Perf:** GPGPU sim 512×512 max; freeze beat = pause sim (free).

### S3 · THE WATERLINE — "Below the Surface" (20–26%)
- **Purpose:** narrative hinge; "You see the hire. We build what's below." Method intro.
- **Inspiration:** 8565bd0b, 0cdda862.
- **Set:** split-view dive — above: white sky + storm receding; below: navy depth, glowing violet tech-iceberg mass = the Engine's housing; circuit veins pulse.
- **Camera:** vertical dive 12m, slight roll; refraction band distorts at crossing.
- **Copy (split-screen 3D type):* "YOU SEE THE HIRE" (above, navy) / "WE BUILD WHAT'S BELOW" (below, glowing white).
- **Lighting:** underwater volumetrics (light shafts), fog density ramps 0→0.06.
- **Shaders:** waterline = planar refraction + screen-space band distortion + droplet streaks on virtual lens; iceberg = fresnel emissive veins.
- **Interaction:** mouse tilts dive angle ±5°; passing depth markers ping side labels (DISCOVER · EVALUATE · DELIVER).
- **Transition out:** the sinking CV dissolves into light particles that reassemble as a hologram of the protagonist on the Engine platform below.
- **Perf:** fake volumetrics (billboard shafts + fog), no real volume marching.

### S4 · THE ENGINE — "Selection, not Search" (26–42%) — *the dark act*
- **Purpose:** the rigorous HOW: analyze → match → deliver; screening proof; verification.
- **Inspiration:** effef89d scanner stack, f6068bed claw, 995db224 dark UI, 883BB591 storyboard, da86792d/95c02603 stamps.
- **Set:** cathedral-scale dark machine hall (#0A0E2E); central glass cylinder platform; protagonist hologram at center; giant white type wraps the cylinder: "WE DON'T SEARCH — WE SELECT".
- **Sequence (scroll-chaptered):**
  - 26–31% **ANALYZE:** scanner ring descends; 5 holo-planes stack through the figure: SKILLS · EXPERIENCE · EXPERTISE · INTELLIGENCE · POTENTIAL (each a glass shelf with animated data glyphs).
  - 31–36% **MATCH:** verification stamps slam in around the cylinder like airlock seals: TECHNOLOGY VERIFIED ✓ · SKILLS ASSESSED ✓ · CULTURE FIT APPROVED ✓ · RIGHT TALENT MATCHED (hex seal, big).
  - 36–42% **DELIVER:** chrome claw descends (3-finger, indigo joints), grips the now fully-lit figure, lifts. Side panel copy: *"Intelligently handpicked. Strategically aligned."* + process rail ANALYZE→MATCH→DELIVER.
- **Camera:** slow 270° orbit during ANALYZE; push-in at each stamp; crane-up following the claw.
- **Lighting:** emissive holograms only + 2 rim lights; bloom high; dust motes in shafts.
- **Physics:** none real — keyframed claw with eased IK feel; stamp impacts = camera micro-shake + ring shockwave.
- **Interaction:** hovering a holo-plane expands its data card (DOM sync); cursor emits faint sonar rings on the platform.
- **Micro:** ticker along floor: domains crawl (TECHNOLOGY · BANKING · HEALTHCARE · MANUFACTURING · MARCOM).
- **Transition out:** claw releases figure into a glass elevator capsule docking from above (S5); doors iris shut.
- **Perf:** the hall is mostly darkness — cheap; holograms = additive planes; cap bloom radius on mobile.

### S5 · THE ASCENT — "We Elevate. You Accelerate." (42–50%)
- **Purpose:** mission & vision; emotional rise back to light.
- **Inspiration:** 517669d8, ef3f3e4f, 2c43f2a9.
- **Set:** vertical glass shaft through dark water; floor indicators pass: 01 POTENTIAL · 02 SKILLS · 03 RIGHT FIT · 04 EXPERTISE · 05 LEADERSHIP; light grows with altitude.
- **Camera:** rides just outside the capsule, slight orbital drift; depth-of-field close on figure.
- **Copy:** floor 03 pauses (micro scroll-lock, 0.5s ease): **Mission** — *"Help ambitious teams reach their boldest goals with the finest people and flawless service."*; floor 05: **Vision** — *"The most sought-after staffing & technology partner."*
- **Animation:** bubbles stream down past capsule (relative motion sells speed); waterline approaches as luminous ceiling.
- **Interaction:** mouse leans capsule ±3°; floor numbers ping as they pass.
- **Transition out:** capsule BREACHES the surface — slow-mo 120→24fps feel (scroll-eased), water sheets off glass (screen-space droplets), whiteout bloom → porcelain world returns. Capsule floor tile seam-matches a chessboard square.
- **Perf:** shaft is a tube + instanced ring lights; droplets = screen-space quad shader.

### S6 · THE BOARD — "Strategy Makes the Move" (50–60%)
- **Purpose:** strategy positioning; the placement moment.
- **Inspiration:** 58471671, 8064b0cd, bc529b18, 6110f2b7.
- **Set:** porcelain chess landscape (oversized board tiles = terrain); white pieces scattered; empty lit square center-frame; the capsule opens and the protagonist steps out and **becomes the crystal gradient king** (morph via shader dissolve/re-form).
- **Camera:** board-level dolly between pieces (pieces tower like architecture) → settles into a hero 3/4 on the king.
- **Copy:** *"We don't fill positions. We make moves."* · *"Strategic talent. Aligned teams. Powerful outcomes."*
- **Lighting:** return of soft studio; neon square-edge underglow (indigo) beneath the king's square; faint colored edges (blue/pink/orange) tease under 3 nearby pieces — foreshadowing the spectrum.
- **Animation:** as the king lands, light traces race along board seams outward (the board "boots up"); nearby pieces rotate to face him.
- **Interaction:** hovering pieces reveals tiny role labels (ARCHITECT · ANALYST · ENGINEER…); cursor tilts camera ±4°.
- **Transition out:** a skylight shaft hits the king's crown; the refracted beam sweeps screen-right into the prism waiting at board's edge.
- **Perf:** ≤ 30 chess meshes, shared material variants; SSR faked with planar reflection only on the board plane (single extra render, half-res).

### S7 · THE PRISM — "Different Expertise. One Focused Outcome." (60–72%) — **CLIMAX**
- **Purpose:** services showcase; the color payoff.
- **Inspiration:** 4db52e95, 7e57f0de, 9b6724f3.
- **Set:** monumental glass prism on the board's horizon; the king's beam enters; NINE spectral bands exit, fanning across the floor to the right, each an illuminated walkway strip with a label plate:
  1. WEB DEVELOPMENT — *from-scratch builds on modern web stacks*
  2. APPLICATION DESIGN & DEVELOPMENT
  3. BUSINESS ANALYSIS — *insight, reporting, performance*
  4. DATABASE DESIGN & ADMINISTRATION
  5. PROJECT MANAGEMENT — *planning, resources, lifecycle*
  6. SOFTWARE ENGINEERING — *design, build, test, evolve*
  7. SYSTEM ANALYSIS — *systems that work smarter*
  8. QUALITY ASSURANCE — *quality is the best business plan*
  9. TECHNICAL WRITING — *nothing gets missed*
- **THE MOMENT:** at 62% the split ignites — the entire world's grading warms, spectrum light washes the porcelain, the S-logo in the nav crossfades to its polychrome variant. Color is *earned*.
- **Camera:** arcs from behind the prism (silhouette + star-flare at the split point) to a top-down reveal of the 9 bands fanning.
- **Shaders:** dispersion faked with 9 planar light-cones (additive, animated caustic noise); prism itself = transmission + IOR 1.45 + chromatic aberration at edges (cheap, screen-space).
- **Interaction:** hover/drag a band = it widens, others compress (accordion); its label card lifts with 2-line description + "Explore" chip; keyboard ←→ steps bands (a11y).
- **Scroll:** 60–64% split ignition; 64–72% band-by-band walk (camera tracks along the fan, each band pulses as passed).
- **Micro:** tiny figurines (team members) walk along bands away from the prism.
- **Transition out:** the 9 bands converge perspective-wise at a row of standing dominoes; each domino's edge-light inherits one band color.
- **Perf:** the fan is 9 planes + 1 prism; the most expensive thing is bloom — clamp intensity, use mipmap blur.

### S8 · THE CASCADE — "One Right Move" (72–82%)
- **Purpose:** impact, industries, stats.
- **Inspiration:** f2963898, 8bb3a777, 8565bd0b-dominoes.
- **Set:** 24 monolith dominoes (2.5m) in a gentle S-curve across the porcelain plain; first one carries the S mark and glows indigo; horizon shows the porcelain CITY (S9) far off.
- **Animation:** at 73% the king's light-pulse (traveling along the floor circuit from S7) taps domino #1 → physics cascade (pre-baked sim, scroll-scrubbed). As each of 5 "keystone" dominoes falls it reveals an industry pane standing behind it: TECHNOLOGY · INSURANCE & BANKING · HEALTHCARE · MANUFACTURING · MARKETING & COMMUNICATIONS (each with a one-line stat/blurb from source copy).
- **Copy:** *"One move. Endless impact."* Counters ride the wave on floor plates: **5000+ professionals placed · 250+ enterprise clients · 98% retention · 15+ industries** ⚠.
- **Camera:** low tracking shot racing the cascade (the site's most kinetic beat), slight FOV widen 50→58.
- **Interaction:** scroll velocity maps to cascade playback rate (scrubbing feels physical); hovering an industry pane freezes its card forward.
- **Physics:** baked once in Blender (alembic → quantized keyframe tracks); no runtime solver.
- **Transition out:** the final oversized domino topples across a chasm and lands flat = becomes the **first deck plate of the bridge**; its impact ripples dust + a deep thump.
- **Perf:** 24 rigid meshes + baked anim = trivial; industry panes are DOM-synced planes.

### S9 · THE BRIDGE — "Talent → Opportunity" (82–92%)
- **Purpose:** partnership proof: clients, testimonials, careers portal.
- **Inspiration:** 373d9d58, e1fc2d91, f777903b, 6074069e, a7e8239a.
- **Set:** luminous glass bridge (indigo→violet gradient deck lights) spanning from TALENT platform (porcelain crowd, now warm-lit) to the porcelain CITY (opportunity); miniature figures cross both ways ("two-way street"); client logos float as a constellation over the city, connected by fine lines (network ref 6074069e).
- **Copy:** *"A true partnership is a two-way street."* · Section label CLIENTS & VOICES.
- **Testimonials:** 4 frosted-glass quote cards orbit a slow carousel ring above mid-bridge (auto-advance 6s, drag to spin, inertial): the two CEO quotes + resource-management quote + SDET hiring quote (attribution: "CEO, Enterprise Client" style ⚠ pending real names).
- **Careers side-quest:** a glowing side-gate on the talent shore labeled **JOIN THE TALENT SIDE** — click opens a DOM slide-over: 11 role tags on a keychain-carousel (Business Analyst, Application Analyst, Automation Test QA Engineer, Application Developer, ETL Developer, QA Automation Engineer, SQL Developer, UI Developer, Full-Stack Application Developer, Axway Developer, Healthcare Analyst) → "Apply" opens the 3-step form (Basic Data / Technical Skills / Professional Skills). The 3D world dims 40% but keeps breathing behind.
- **Camera:** crane across the bridge deck toward the city gate.
- **Interaction:** logo constellation nodes glow near cursor; walking figures avoid the cursor's floor projection (boids-lite steering).
- **Transition out:** the city gate fills frame — its door is a giant dark **keyhole**; a chrome S-key slides in from frame-right and turns 90° (camera locked to key rotation).
- **Perf:** city = kit-bashed instanced blocks (from chess/board geometry family); walking figures = 40 instanced skinned clones with 2 shared clips.

### S10 · THE KEY — "Unlock What's Next" (92–100%) — ENDING
- **Purpose:** conversion. Contact + footer.
- **Inspiration:** 7ec7a4ff, c8e66799, 1aab9d39.
- **Sequence:** key turns → lock ring flares violet → camera passes THROUGH the keyhole (portal) into a calm porcelain room: soft godlight, the protagonist figurine on a small plinth beside a floating glass panel = the contact form.
- **Copy:** H2 *"The right talent unlocks everything."* · *"Tell us what you're building. We'll find the one who builds it with you."*
- **Form:** Name · Email · Company · What do you need? (Staffing / Project / Consulting) · Message → **Start the conversation**. On submit: the figurine raises its hand; a light thread connects it to the form; success toast "The search is over."
- **Footer (DOM, below WebGL end):** logo, nav chapters, ⚠ address (source: 950 Herndon Pkwy Suite 240, Herndon VA 20170 → replace with Strativa office), ⚠ email (info@ → Strativa domain), ⚠ phone (571-3TXP-INC → Strativa number), socials, copyright, "Built with obsession" credit.
- **Interaction:** background parallax on form focus; confetti = 200 spectrum particles ONLY on successful submit (final earned color echo).
- **Perf:** simplest scene; leave headroom for form UX.

---

# PHASE 5 — GLOBAL EXPERIENCE

## Art direction
**"The Porcelain Machine."** A single seamless studio-world of glossy white ceramic, chrome and indigo glass, hiding a dark holographic engine beneath its waterline. Minimal materials, maximal choreography. Type lives inside the world, not on top of it.

## Color
| Token | Hex | Use |
|---|---|---|
| porcelain | #F4F5F9 | world base / fog |
| paper | #FFFFFF | highlights, cards |
| ink | #0B102E | primary type, dark act base |
| abyss | #070A1F | engine hall depths |
| indigo | #4F46E5 | primary accent, gradient start |
| violet | #8B5CF6 | gradient end, glow |
| signal-blue | #3B82F6 | secondary accent |
| SPECTRUM (S7+ only) | #22D3EE · #3B82F6 · #4F46E5 · #8B5CF6 · #C026D3 · #EC4899 · #F43F5E · #F97316 · #F59E0B | 9 service bands; UI accents after climax |

Rule: **before 62% scroll the site is 3-hue**; after the prism, spectrum accents are permitted in UI details. The nav logo swaps mono→polychrome at that exact beat.

## Typography
- **Display:** Archivo Black / Archivo Expanded (900) — uppercase, tight leading, used as 3D geometry (SDF text via troika) and DOM headlines. Fallback: Anton.
- **Text:** Inter (400/500/600) for body, DOM UI.
- **Label/mono:** Space Grotesk 500, uppercase, +12% tracking — side labels, floor indicators, stats.
- Scale (desktop): H1 clamp(64→128px) · H2 48–72 · body 18 · labels 12–13.

## Spacing & layout
8px base grid; DOM overlay uses a 12-col grid, max-width 1440, gutters 32. 3D copy blocks anchored to thirds; never center text over the protagonist. Each scene keeps ≥ 35% negative space (porcelain breathing room).

## Motion language
- **Verbs:** glide, settle, breathe. Nothing bounces (except the domino thump).
- Easing: `power3.out` entries, `power2.inOut` camera, `expo.out` reveals; durations 0.6–1.2s for UI, scroll-scrub for world.
- Idle life: every scene has a ±2cm breathing oscillation (floating cards, capsule sway) so pauses never freeze.
- **Principles:** (1) one hero motion per beat; (2) camera never stops dead — velocity crossfades; (3) match-cut every act change; (4) type animates by whole-word masks, not per-letter spam.

## Camera behavior
Single `PerspectiveCamera`, FOV 45 (58 max in cascade). Path = CatmullRom spline with per-scene look-at targets; scroll maps to spline `t` through Lenis-smoothed progress (lerp 0.08). Mouse adds ±3–5° orbital offset (damped 0.05). Scroll-locked micro-pauses (S5 mission floor) implemented as plateau segments in the progress→t remap curve, never by hijacking wheel events.

## Depth system
3 parallax tiers per scene: hero object (0-plane), midground set (0.5×), horizon/fog (0.15×). DOM overlay elements carry `data-depth` for translate parallax matching 3D tiers, so 2D and 3D feel welded.

## Lighting style
HDRI studio dome (small, 1k) + 2 rectarea keys, cool 6500K in light world; dark act = emissive-driven with 2 violet rims. No shadow-map cascades — blob/contact shadows baked per hero object + SSAO-lite.

## Fog
`FogExp2`: porcelain #F4F5F9 d=0.012 (light world) → #070A1F d=0.06 (engine) → tinted lavender d=0.02 post-prism (warmth). Fog color is the act-mood dial and is animated on the master timeline.

## Post-processing (pmndrs/postprocessing, single EffectComposer)
1. **Bloom** — mipmap, threshold 0.85, intensity 0.6 (light) / 1.1 (dark act), radius clamp on mobile.
2. **DOF** — bokeh only in S4/S5/S10 (hero focus), realistic-lite kernel; disabled on mobile.
3. **Noise/grain** — 1.5% animated, always (kills banding on porcelain gradients).
4. **Color grading** — LUT crossfade per act: NEUTRAL-COOL → DEEP-TEAL-SHADOW (engine) → WARM-LIFT (post-prism).
5. **Vignette** — 0.15, +0.1 during dark act.
6. **Chromatic aberration** — 0 normally; 0.002 pulse only at waterline crossing + prism ignition.
7. SMAA (desktop) / FXAA (mobile).

## Environment & sound
- Sound (opt-in toggle, muted default, respects `prefers-reduced-motion` by also reducing audio dynamics):
  - Bed: airy studio room-tone (light) / sub-drone 50Hz (engine).
  - Spots: lens "found" chime (S1), paper flutter (S2), submerge whoosh + muffle filter (S3), scanner sweep + stamp thunks (S4), elevator hum + breach splash (S5), piece placement click (S6), **prism shimmer arpeggio** (S7), domino run (S8), key clunk-turn (S10).
  - Mix ducks −12dB when any DOM panel opens.
- All audio sprites in one 640KB webm/mp3 pair, lazy after first interaction.

## Cursor
Custom 12px ring + 3px dot; GPU-lerped. States: default ring · **lens mode** (S1: ring grows to 48px, magnifies via shader) · drag (band/testimonial: ring→pill "DRAG") · link (dot fills gradient) · loading (ring dashes). Native cursor retained on form fields; `cursor: none` only while over canvas.

## Loading experience
See S0. Hard budget: interactive < 4s on 4G/mid-tier; hero visible < 2.5s. Font preload (2 woff2), HDRI 1k, hero GLBs (figurine, magnifier) in critical bundle; everything else streams behind the loader → idle-time prefetch of next 2 scenes, always.

## Navigation
- Top bar: mono-S logo (→ polychrome post-climax) · wordmark · hamburger.
- Hamburger → full-screen **Chapter Dial**: vertical list THE SEA / THE STORM / BELOW / THE ENGINE / THE ASCENT / THE BOARD / THE SPECTRUM / THE CASCADE / THE BRIDGE / CONTACT, each with a live-rendered thumbnail (low-res RT snapshots) + scroll % — selecting warp-scrubs the master timeline (1.4s, `expo.inOut`, world visible fast-forwarding = signature moment).
- Right edge: 10-dot progress rail, current chapter label in mono.
- Deep links: `/#engine` etc. map to scroll anchors (SSR-safe).

## Page transitions
There are no pages — only the dial warp. The careers/apply and legal panes are DOM slide-overs atop a dimmed live canvas (canvas drops to 30fps while covered).

---

# PHASE 6 — TECHNICAL PLANNING

## Stack
- **three** (r16x) + **vanilla TypeScript** + **Vite**. No React — scroll choreography is timeline-driven; a framework adds re-render risk for zero gain here.
- **GSAP** (ScrollTrigger + timeline) as master clock · **Lenis** smooth scroll · **troika-three-text** (SDF 3D type) · **postprocessing** (pmndrs) · **three-stdlib** loaders (DRACO, KTX2, HDR).
- Optional: **lil-gui** + stats.js behind `?debug`.

## Folder structure
```
strativa/
├─ public/            # favicons, og, draco/ktx2 transcoders
├─ src/
│  ├─ main.ts                 # boot, quality tier, loader
│  ├─ core/                   # Engine.ts (renderer/composer/loop), Camera.ts (spline+offsets),
│  │                          # ScrollDirector.ts (Lenis→GSAP master timeline),
│  │                          # SceneManager.ts (stations, activation windows), Quality.ts, Assets.ts
│  ├─ scenes/                 # s0_loader/ … s10_key/  (each: index.ts, timeline.ts, materials.ts)
│  ├─ actors/                 # Protagonist.ts, Crowd.ts (instancing), Claw.ts, Elevator.ts,
│  │                          # ChessSet.ts, Prism.ts, Dominoes.ts, Bridge.ts, KeyLock.ts, CVSwarm.ts
│  ├─ shaders/                # /chunks (fog, fresnel, dissolve) + per-effect .glsl (water, holo,
│  │                          # spectrumBand, paperSwarm, ripple, droplets)
│  ├─ ui/                     # overlay DOM: Hud.ts, ChapterDial.ts, Panels (careers/apply/legal),
│  │                          # ContactForm.ts, Cursor.ts, Audio.ts, a11y.ts
│  ├─ data/content.ts         # ALL copy/labels/stats in one typed file (CMS-swappable)
│  └─ styles/                 # tokens.css, overlay.css, type.css
├─ assets-src/                # Blender files, bake scripts (not shipped)
└─ tools/                     # gltf-transform pipeline, LUT baker
```

## Component hierarchy / scene management
- One renderer, one `Scene`, **stations along +X** every 200 units; SceneManager activates stations whose window overlaps camera t ±1 (others: `visible=false`, sims paused).
- Each scene exposes `init() / activate() / update(dt, localT) / deactivate() / dispose()` and registers a **GSAP sub-timeline** onto the master (label = scroll range). One master timeline = deterministic scrubbing both directions.
- Cross-scene actors (Protagonist, floor) live in `actors/` and are re-parented at match-cut boundaries.

## Asset pipeline & budgets
- **Modeling:** Blender; all hero meshes ≤ 40k tris; crowd figurine 1.2k / LOD1 400 / impostor quad.
- **glTF:** `gltf-transform` — weld, prune, quantize, **DRACO** meshes, **KTX2/UASTC** textures; bake AO into vertex color where possible (porcelain = mostly untextured PBR → tiny files).
- **Budgets (hard):** total transfer ≤ 22MB; critical path ≤ 3.5MB (JS ≤ 900KB gz incl. three; hero assets ≤ 2MB; HDRI 1k ≤ 300KB); per-scene GLB ≤ 1.5MB; textures ≤ 1024² except LUTs/HDRI.
- **Runtime:** ≤ 150 draw calls/scene, ≤ 500k rendered tris, VRAM ≤ 350MB, zero per-frame allocations in the loop (pooled vectors).
- **Baked physics:** domino cascade + claw grip exported as quantized keyframe tracks (no runtime physics engine at all).
- **Lazy loading:** IDLE prefetch queue by scroll direction & velocity; abortable fetches if user warps via dial.

## Shader organization
GLSL chunks injected via `onBeforeCompile` on `MeshPhysicalMaterial` (keeps PBR + adds dissolve/fresnel/tint uniforms driven by the master timeline). Fully custom `ShaderMaterial` only for: water plane, holo planes, spectrum bands, CV swarm (GPGPU), droplets pass. All uniforms namespaced `uStr*` and registered in a central UniformRegistry so timelines can tween them by key.

## Animation architecture
- **Single source of truth:** master GSAP timeline (0→1) driven by Lenis scroll; camera spline + fog + LUT + scene sub-timelines are all children ⇒ scrubbing, reversing, and dial-warping are free.
- Local loops (breathing, particles) run on `dt` clock, amplitude-modulated by timeline (so time-stop beats work).
- Baked clips via `AnimationMixer`, but their `time` is set from timeline progress (scrub-safe), not auto-played.

## State management
Tiny typed event-bus + a single `AppState` (quality tier, scroll t, act, audio on, panel open, reduced-motion). No external store. DOM overlay subscribes; WebGL reads directly each frame.

## Responsive behavior
- **Desktop ≥1024:** full experience.
- **Tablet:** same world; crowd 50%, DOF off, bands accordion via tap.
- **Mobile:** portrait camera framing offsets per scene (pre-authored `mobileLookAt`), crowd 25% + impostors, post = bloom-lite + grain only, DPR ≤ 2, tornado 800 cards. Copy blocks become DOM cards pinned between beats (world stays live behind).
- Resize: debounced 200ms; DPR adaptive (see below).

## Fallbacks / low-end
- **Quality tiers** via GPU benchmark (detect-gpu + 1s micro-bench at loader): T3 full · T2 no DOF/SSR-plane, half crowd · T1 static-lite: pre-rendered 2K WebP plates per scene + CSS parallax + DOM copy (full content parity, still elegant).
- `prefers-reduced-motion`: T1 mode + instant chapter jumps, no autoplaying loops.
- WebGL fail / bots: SSR-prerendered semantic HTML (all copy in `content.ts` renders to hidden DOM anyway → SEO is native).
- **Adaptive DPR:** frame-time governor — if 3-frame avg > 20ms, DPR steps 2.0→1.5→1.25→1.0 before any feature drops.

## Performance verification
Per-scene Lighthouse + custom HUD (`?debug`): ms/frame, draw calls, programs, VRAM. CI screenshot-diff at 12 scroll checkpoints (Playwright) to catch regressions in look AND perf.

---

# PHASE 7 — FINAL WEBSITE BLUEPRINT

## 7.1 Page flow (single page + overlays)
```
/            → THE RIGHT ONE (S0–S10, 1000vh)
  #sea #storm #below #engine #ascent #board #spectrum #cascade #bridge #contact
  [overlay] Chapter Dial (nav)
  [overlay] Careers panel → roles list → Apply (3-step form)
  [overlay] Legal / privacy (plain DOM)
/cv-drop     → (optional later) direct apply deep-link opening careers overlay
```

## 7.2 Scroll & camera timeline (master map)

| Scroll % | Scene | Camera (spline beats) | World / light | Key copy | DOM overlay |
|---|---|---|---|---|---|
| pre | S0 Loader | static hero of S-monolith | black→porcelain | wordmark, % | none |
| 0–6 | S1 | high 30° push across crowd | porcelain, cool | "WE DON'T SEARCH / WE SELECT." + hero sub | CTAs, stat chips |
| 6–10 | S1→2 | dive toward lens ring | — | — | chips fade |
| 10–16 | S2 | helix down tornado | lavender-grey | "Every role summons a storm." | quote shards |
| 16–20 | S2 | freeze beat; follow the one CV | dimming | pain copy | — |
| 20–26 | S3 | vertical dive through waterline | light→dark, CA pulse | "YOU SEE THE HIRE / WE BUILD WHAT'S BELOW" | depth labels |
| 26–31 | S4a | 270° orbit of scan | abyss + holograms | ANALYZE + 5 layers | layer cards on hover |
| 31–36 | S4b | push-ins per stamp | — | MATCH + 4 seals | — |
| 36–42 | S4c | crane up with claw | — | DELIVER copy | process rail |
| 42–50 | S5 | ride capsule; floor pauses at 45/49% | dark→glow ceiling | Mission (03) / Vision (05) | floor indicator |
| 50–60 | S6 | board-level dolly → king hero shot | porcelain returns | "We make moves." | piece labels |
| 60–64 | S7a | behind-prism silhouette → flare | **SPECTRUM IGNITES**, LUT warms, logo swaps | "DIFFERENT EXPERTISE." | — |
| 64–72 | S7b | top-down fan traverse | polychrome washes | 9 service bands | band cards (accordion) |
| 72–82 | S8 | low tracking with cascade, FOV 50→58 | warm porcelain | "One move. Endless impact." + 5 industries | counters |
| 82–92 | S9 | crane across bridge to city gate | dusk-warm | partnership + testimonials | testimonial ring, careers gate |
| 92–97 | S10a | key turn → through keyhole portal | violet flare → calm room | "The right talent unlocks everything." | — |
| 97–100 | S10b | settle on form room | soft godlight | contact CTA | form + footer |

## 7.3 Interaction map
- **Global:** Lenis scroll = timeline scrub · mouse = ±4° camera orbit + cursor states · hamburger = chapter dial warp · right rail dots = jump · Esc closes panels · full keyboard path (Tab through DOM mirrors; ←→ in bands/testimonials) · deep-link anchors.
- **S1** lens follows cursor, figures lift under it; idle auto-find protagonist. **S2** cursor repels cards; click shockwave. **S3** tilt dive. **S4** hover holo-layers → data cards; sonar rings. **S5** capsule lean; floor pings. **S6** hover pieces → role labels. **S7** band accordion drag/hover/keys. **S8** scroll-velocity drives cascade rate; hover industry panes. **S9** drag testimonial ring; careers gate → overlay; constellation glow. **S10** form focus parallax; submit → spectrum confetti + figurine salute.

## 7.4 Asset list (production)
**Models (GLB, DRACO):** porcelain figurine (3 LODs + impostor atlas) · magnifier · CV card (swarm base) · iceberg + waterline set · engine hall kit (platform, cylinder, gantry) · claw · stamp seals ×4 · elevator capsule + shaft rings · chess set (8 uniques) + board tiles kit · glass prism · domino + industry pane · bridge kit + city kit (instanced blocks) · client-logo chips ×N · key + lock ring + keyhole gate · contact room set · S-monolith.
**Textures:** KTX2 — data-glyph atlas (holo), paper/CV atlas, logo atlas, LUTs ×3, HDRI 1k, grain, caustic noise, impostor atlas.
**Type:** Archivo Black/Expanded (troika SDF + woff2), Inter, Space Grotesk.
**Audio:** 1 sprite sheet (bed ×2 + 10 spots).
**DOM:** SVG logo mono/poly, icon set (12), OG images per chapter.

## 7.5 Development milestones (10 weeks, 1 dev + 1 3D artist)
1. **W1 — Skeleton:** Vite+TS, Engine/ScrollDirector/SceneManager, camera spline scrub, gray-box all 10 stations, quality tiers. *Gate: full-scroll gray-box at 60fps.*
2. **W2 — Porcelain kit:** materials, lighting rig, fog/LUT system, 3D type pipeline, cursor, HUD. *Gate: S1 look-dev approved.*
3. **W3 — S1+S2:** crowd instancing/LOD, lens interaction, GPGPU CV swarm, quote shards.
4. **W4 — S3+S5:** waterline shader, dive, elevator, breach moment.
5. **W5 — S4:** engine hall, scan stack, stamps, claw (baked). *Gate: dark act approved.*
6. **W6 — S6+S7:** chess world, king morph, prism ignition, 9-band system + accordion. *Gate: climax approved.*
7. **W7 — S8+S9:** baked cascade, counters, bridge/city, testimonial ring, careers overlay + apply form.
8. **W8 — S10 + nav:** key portal, contact form, chapter dial with live thumbs, audio pass.
9. **W9 — Hardening:** mobile framings, T1/T2 fallbacks, a11y, SEO prerender, perf to budget on mid-tier Android.
10. **W10 — Polish & launch:** grading, sound mix, easing pass, CI visual diffs, analytics (scroll-depth per chapter), OG/meta, submission edits (Awwwards video capture).

## 7.6 Risks & mitigations
| Risk | Mitigation |
|---|---|
| Scroll-jacking fatigue / motion sickness | No wheel hijack — pure scrub; plateaus not locks; reduced-motion tier; 45 FOV base |
| GPGPU swarm on weak GPUs | Tiered sim size (2500→800→0/static plates) |
| Transmission/refraction cost (prism, capsule, king) | Use transmission only on ≤2 meshes/scene; fake dispersion with band planes |
| 22MB budget creep | gltf-transform CI gate fails build over budget |
| Match-cut seams visible on fast scrub | Overlap activation windows ±1 station; cross-fade fog/LUT keyed to same curve |
| Copy volume overwhelming 3D (9 services, 11 roles) | Accordion bands + overlay panels keep world clean; full copy still SEO-rendered |
| iOS Safari memory kills | VRAM cap 350MB, KTX2, dispose() discipline, DPR governor |
| Award-jury pacing (first 10s) | Loader ≤2.5s to hero; S1 interaction is instant candy (lens) |

## 7.7 Alternative ideas (pre-approved substitutions)
1. **S2 alt:** circular file-library maze (9f5dd289) with camera weaving shelves — calmer, cheaper than GPGPU tornado (use if perf risk materializes).
2. **S7 alt:** orchestra of porcelain instruments rising from floor, each section lighting per service ("We orchestrate excellence") — warmer but needs audio to land.
3. **S4 stamp alt:** passport pages flipping as hologram sheets (95c02603) instead of airlock seals.
4. **Hero alt:** "THE RIGHT MATCH" twin cards + chain-link (24f90fa1) if a more corporate opener is requested.
5. **Ending alt:** tuning-fork resonance aligning scattered spheres into the Strativa mark before the form ("We tune the right frequency").

## 7.8 Copy deck note
All final copy strings (headlines, service blurbs adapted from texperts-inc.com, testimonials, roles, form labels, ⚠ placeholders) live in `src/data/content.ts` — single file, typed, CMS-swappable. Items flagged ⚠ (stats, contact details, testimonial attributions, client logos) require Strativa sign-off before launch.

---

*End of blueprint. A Three.js developer can gray-box the world from §7.2, build actors from §7.4, and never make a creative decision.*
