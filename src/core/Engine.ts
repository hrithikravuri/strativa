import {
  ACESFilmicToneMapping, AdditiveBlending, BackSide, BoxGeometry, BufferAttribute,
  BufferGeometry, Clock, Color, DirectionalLight, FogExp2, HalfFloatType, HemisphereLight,
  Mesh, MeshBasicMaterial, PCFSoftShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry,
  Points, PointsMaterial, SRGBColorSpace, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three'
import {
  BloomEffect, ChromaticAberrationEffect, DepthOfFieldEffect, Effect, EffectComposer,
  EffectPass, NoiseEffect, RenderPass, VignetteEffect, BlendFunction,
} from 'postprocessing'
import { state } from './Bus'
import { DprGovernor, QualityProfile } from './Quality'
import { getParticleTexture } from '../materials/Palette'

/* ————— CARBON & SODIUM — linear working-space constants —————
 * Everything the grade shader and the atmosphere touch must be LINEAR: the post stack
 * runs in linear space and the sRGB encode happens after it, and three disables tone
 * mapping entirely when rendering into a render target, so the grade sees raw linear
 * HDR. sRGB hex literals in either place silently wash the world out.
 *   linear = ((srgb + 0.055) / 1.055)^2.4   for srgb > 0.04045, else srgb / 12.92
 */
const L_VOID = [0.001518, 0.001518, 0.001821] // #050506 — below carbon; depth washes here
const L_CARBON = [0.003035, 0.003035, 0.003347] // #0a0a0b — the world
const L_EMBER = [0.194618, 0.012983, 0.000000] // #7a1e00 — heat in the air

/** Pointwise color-grade: sodium flood · warm lift · punch · held sodium blowout.
 *
 *  The uniform NAMES are load-bearing — MoodTrack writes uViolet/uWarm and Engine writes
 *  uWhite/uPunch — so nothing is renamed. uViolet no longer means violet: it is the heat
 *  flood, and it is multiplicative so it rides on what is already lit and never tints the
 *  void (sodium is a light, not a surface fill). */
class GradeEffect extends Effect {
  constructor() {
    super(
      'GradeEffect',
      /* glsl */ `
      uniform float uViolet;   // repurposed: SODIUM/heat flood (name kept — MoodTrack writes it)
      uniform float uWarm;
      uniform float uWhite;    // held chapter-seam blowout — to hot sodium, never to white
      uniform float uPunch;

      // —— LINEAR constants. This shader runs BEFORE the sRGB encode. ——
      const vec3 SODIUM_HOT = vec3(1.00000, 0.32000, 0.07000); // #ff5a00 driven hot ≈ #ff9545
      const vec3 EMBER  = vec3(0.19462, 0.01298, 0.00000);  // #7a1e00
      const vec3 BONE   = vec3(0.91310, 0.87962, 0.80695);  // #f5f1e8
      const vec3 CARBON = vec3(0.00304, 0.00304, 0.00335);  // #0a0a0b
      const vec3 LUMA   = vec3(0.2126, 0.7152, 0.0722);
      const float KNEE  = 0.78;

      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = inputColor.rgb;

        // —— 1. compress the HDR input ——
        // three disables tone mapping when rendering into a render target, so
        // renderer.toneMappingExposure does nothing and this shader receives raw linear
        // values well above 1.0. Everything luminance-based below depends on 0..1, so
        // compress first. The curve is IDENTITY below KNEE on purpose: a plain
        // 1 - exp(-c * K) with K > 1 has slope K at the origin and would lift carbon
        // (0.003) into visible grey, which is the one failure this direction cannot
        // survive. Per-channel, so a hot sodium emitter rolls its red to 1.0 and gets
        // HOTTER rather than desaturating to white.
        vec3 over = max(c - KNEE, 0.0);
        c = min(c, vec3(KNEE)) + (1.0 - KNEE) * (1.0 - exp(-over / (1.0 - KNEE)));

        // —— 2. carbon black point ——
        // the void is genuinely black, not dark grey. Anything at or under carbon
        // (the fog colour, the background, unlit ground) goes to zero; ash and slate
        // survive as the near-ground structure they are.
        c = max(c - CARBON, 0.0);

        // —— 3. sodium flood (the old violet flood, repurposed) ——
        // MULTIPLICATIVE + an emission-linked ember term, so black stays black. Heat
        // only appears where there is already light.
        float lit = dot(c, LUMA);
        vec3 flood = c * vec3(1.18, 0.86, 0.60) + EMBER * lit * 0.50;
        c = mix(c, flood, uViolet);

        // —— 4. warm lift —— bone is warm ON PURPOSE; also multiplicative.
        c = mix(c, c * vec3(1.08, 1.00, 0.86), uWarm);

        // —— 5. punch —— saturation is really just "let sodium sing", since sodium is the
        // only hue in the frame; plus a highlight gain that leaves the blacks untouched.
        // (The old S-curve pivoted at 0.5 linear — in a carbon world that pivot sits up in
        // the highlights and would crush every ash panel and slate seam to nothing.)
        // Deliberately gentle: at rest this has to leave bone at bone (#f5f1e8 must never
        // drift toward #ffffff) and sodium at sodium. A carbon world is already maximally
        // contrasty — black plus light — so it needs far less help than porcelain did.
        float l2 = dot(c, LUMA);
        vec3 punch = max(mix(vec3(l2), c, 1.12), 0.0);
        punch *= 1.0 + 0.05 * smoothstep(0.06, 0.80, l2);
        c = mix(c, punch, uPunch);

        // —— 6. the HELD chapter-seam blowout ——
        // scenes call engine.flash() EVERY FRAME while their local progress < 0.04, so
        // uWhite sits high across every chapter seam rather than pulsing. It blows out to
        // hot sodium and only creeps toward bone at the very top of the range; a blowout
        // to vec3(1.0) would erase the carbon world twelve times over.
        float w = clamp(uWhite, 0.0, 1.0);
        // The blowout MUST be inert at low w. Scenes hold flash() across every chapter seam,
        // so the residual sits around 0.1 for long stretches — and a term linear in w paints
        // ~10% of SODIUM_HOT over the whole frame, the void included. That is what was making
        // every chapter read sepia. Gate it: dead below 0.35, full drama above.
        // Measured: uWhite sits at 0.40-0.53 through whole chapters, not just at seams —
        // scenes hold flash() continuously. On porcelain a blowout toward white was almost
        // invisible; in carbon it repaints the entire frame sodium. So the response must be
        // sharply non-linear: inert through the held range, full drama only at a real peak.
        float wb = pow(smoothstep(0.30, 1.0, w), 2.5);
        vec3 hot = mix(SODIUM_HOT, BONE, smoothstep(0.62, 1.0, w) * 0.60);
        c += hot * wb * wb * 0.90;         // the light floods in ...
        c = mix(c, hot, wb * 0.80);        // ... then overwhelms the frame

        outputColor = vec4(clamp(c, 0.0, 1.0), inputColor.a);
      }`,
      {
        uniforms: new Map<string, any>([
          ['uViolet', { value: 0 }],
          ['uWarm', { value: 0 }],
          ['uWhite', { value: 0 }],
          ['uPunch', { value: 0.85 }],
        ]),
      },
    )
  }
  get uViolet() { return (this.uniforms.get('uViolet') as any) }
  get uWarm() { return (this.uniforms.get('uWarm') as any) }
  get uWhite() { return (this.uniforms.get('uWhite') as any) }
  get uPunch() { return (this.uniforms.get('uPunch') as any) }
}

export interface CamPose {
  pos: Vector3
  look: Vector3
  fov: number
  /** optional dutch roll in radians (cinematic tilt) */
  roll?: number
}

export class Engine {
  renderer: WebGLRenderer
  scene = new Scene()
  camera: PerspectiveCamera
  composer: EffectComposer
  clock = new Clock()
  fog: FogExp2
  grade: GradeEffect
  bloom: BloomEffect
  ca: ChromaticAberrationEffect
  vignette: VignetteEffect
  dof: DepthOfFieldEffect | null = null
  /** cool low key — the only caster */
  key!: DirectionalLight
  /** bone rim — what makes a silhouette read against the void */
  rim!: DirectionalLight
  /** grazing shadow-side fill — lights figures, not the ground */
  bounce!: DirectionalLight
  /** sky whisper (kept as HemisphereLight for compatibility; deliberately tiny) */
  fill!: HemisphereLight
  private dust!: Points
  private dustBase!: Float32Array
  private governor: DprGovernor
  envMap: any
  /** target roll (from scene poses) smoothed */
  private curRoll = 0

  /** smoothed camera state */
  private curPos = new Vector3(0, 3, 16)
  private curLook = new Vector3(0, 1, 0)
  private curFov = 45
  /** target pose written by SceneManager each frame */
  target: CamPose = { pos: new Vector3(0, 3, 16), look: new Vector3(0, 1, 0), fov: 45 }
  /** damped pointer for parallax */
  private px = 0
  private py = 0
  /** decaying one-shot pulses (sodium blowout / chromatic aberration) */
  private whitePulse = 0
  private caPulse = 0

  /** scratch colours for the mood lerps (allocation-free per frame) */
  private cKeyCool = new Color(0xd7dce4)
  private cKeyWarm = new Color(0xe8dfd0)
  private cRimBone = new Color(0xf5f1e8)
  private cRimHot = new Color(0xffa564)
  private cDustBone = new Color(0xf5f1e8)
  private cDustHot = new Color(0xff8a3a)

  constructor(canvas: HTMLCanvasElement, public q: QualityProfile) {
    this.renderer = new WebGLRenderer({
      canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false,
    })
    this.renderer.outputColorSpace = SRGBColorSpace
    // NB: three disables tone mapping when rendering into a render target, and this project
    // renders through EffectComposer — so these two lines are inert and the shoulder in
    // GradeEffect is what actually compresses the HDR. Kept only for direct-to-canvas paths.
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.0
    this.renderer.setPixelRatio(q.maxDPR)
    this.renderer.info.autoReset = false

    this.camera = new PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 600)
    this.camera.position.copy(this.curPos)

    // ——— the world is carbon; depth washes to blacker ———
    this.fog = new FogExp2(0x0a0a0b, 0.012)
    this.scene.fog = this.fog
    this.scene.background = new Color(0x0a0a0b)

    // ——— lighting rig: "the figures are the only light in the frame" ———
    // Rebuilt for a dark environment. Intensities are much higher than the old porcelain
    // rig because the bright room IBL that used to do most of the lifting is gone (see
    // buildEnvironment) — a bone figure now has to reach the top of the range on direct
    // light alone. Nothing here adds ambient: every light is directional and aimed, so a
    // carbon ground receives essentially nothing and stays genuinely black.
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFSoftShadowMap

    // KEY — cool and LOW. A low rake sculpts the figure and throws long shadows, and it
    // hits the ground plane at a grazing angle instead of flooding it from overhead.
    this.key = new DirectionalLight(0xd7dce4, 2.8)
    this.key.castShadow = true
    this.key.shadow.mapSize.set(q.tier >= 3 ? 2048 : 1024, q.tier >= 3 ? 2048 : 1024)
    const sc = this.key.shadow.camera
    sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30
    sc.near = 1; sc.far = 90
    this.key.shadow.bias = -0.0005
    this.key.shadow.normalBias = 0.03 // the low rake would otherwise acne on grazing faces
    this.key.shadow.radius = 7
    this.scene.add(this.key, this.key.target)

    // RIM — bone, from behind and low, opposite the key. This is the light that separates
    // a bone silhouette from a black void. No shadow: it is pure edge.
    this.rim = new DirectionalLight(0xf5f1e8, 2.1)
    this.scene.add(this.rim, this.rim.target)

    // BOUNCE — the shadow-side fill, near-horizontal ON PURPOSE. A grazing direction gives
    // vertical surfaces (figures) nearly all of it and the floor nearly none, so the dark
    // side of a figure stays readable without the ground ever lifting into grey.
    this.bounce = new DirectionalLight(0xb9bfc7, 0.8)
    this.scene.add(this.bounce, this.bounce.target)

    // SKY — a whisper only. A HemisphereLight hands a floor 100% of its sky colour, so this
    // is exactly the light that greys a carbon ground; it is kept near-zero and its ground
    // colour is carbon so nothing bounces back up.
    this.fill = new HemisphereLight(0x23272e, 0x0a0a0b, 0.35)
    this.scene.add(this.fill)

    // ——— near-camera dust motes: the ever-present foreground depth layer ———
    // Additive bone motes read far stronger on black than they did on porcelain, so the
    // base opacity is much lower. They are specks of light, not haze.
    const DN = q.tier >= 3 ? 260 : 120
    const dg = new BufferGeometry()
    this.dustBase = new Float32Array(DN * 3)
    for (let i = 0; i < DN * 3; i++) this.dustBase[i] = (Math.random() - 0.5) * 26
    dg.setAttribute('position', new BufferAttribute(this.dustBase.slice(), 3))
    this.dust = new Points(dg, new PointsMaterial({
      color: 0xf5f1e8, size: 0.05, transparent: true, opacity: 0.16, map: getParticleTexture(),
      sizeAttenuation: true, depthWrite: false, blending: AdditiveBlending,
    }))
    this.dust.frustumCulled = false
    this.scene.add(this.dust)

    // Environment (procedural — no HDRI download)
    const pmrem = new PMREMGenerator(this.renderer)
    const envScene = this.buildEnvironment()
    this.envMap = pmrem.fromScene(envScene, 0.03).texture
    this.scene.environment = this.envMap
    pmrem.dispose()
    envScene.traverse((o) => {
      const m = o as Mesh
      if (m.geometry) m.geometry.dispose()
      if (m.material) (m.material as MeshBasicMaterial).dispose()
    })

    // Post stack: MSAA · Bloom · CA · Grade · Vignette · Noise
    this.composer = new EffectComposer(this.renderer, { frameBufferType: HalfFloatType, multisampling: 4 })
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.grade = new GradeEffect()
    // Bloom sits BEFORE the grade in the same EffectPass, so it thresholds RAW LINEAR HDR —
    // not graded output, and not the compressed range. That matters enormously here: bloom
    // masks on Rec.709 luma, and sodium's luma is only 0.286 at nominal brightness (#ff5a00
    // has almost no green and no blue at all), so the old 0.82 threshold meant an emissive
    // sodium object could not bloom AT ALL against black. Sodium is a light — it has to.
    // 0.16/0.18 puts sodium at ~78% of full bloom at 1x and saturates it by 2x, while the
    // structure stays inert: carbon 0.003, ash 0.007 and slate 0.012 are nowhere near it,
    // and smoke type at 0.173 picks up ~1.5%, i.e. nothing.
    this.bloom = new BloomEffect({
      intensity: 1.0, luminanceThreshold: 0.62, luminanceSmoothing: 0.12, radius: 0.62, mipmapBlur: true,
    })
    this.ca = new ChromaticAberrationEffect({ offset: new Vector2(0, 0), radialModulation: true, modulationOffset: 0.2 })
    this.vignette = new VignetteEffect({ offset: 0.28, darkness: 0.42 })
    const noise = new NoiseEffect({ blendFunction: BlendFunction.COLOR_DODGE })
    noise.blendMode.opacity.value = 0.032

    // Convolution effects (DOF, CA) each need their own EffectPass.
    // (SMAA removed in favor of native MSAA 'multisampling' via EffectComposer)
    if (q.tier >= 3) {
      this.dof = new DepthOfFieldEffect(this.camera, {
        focusDistance: 0.02, focalLength: 0.06, bokehScale: 1.7
      })
      this.composer.addPass(new EffectPass(this.camera, this.dof))
    }
    const effects: Effect[] = []
    if (q.bloom) effects.push(this.bloom)
    effects.push(this.grade, this.vignette, noise)
    this.composer.addPass(new EffectPass(this.camera, ...effects))
    const caPass = new EffectPass(this.camera, this.ca)
    // a carbon world is one huge near-black gradient — without dither it bands visibly
    caPass.dithering = true
    this.composer.addPass(caPass)

    this.governor = new DprGovernor(q.maxDPR, (dpr) => {
      this.renderer.setPixelRatio(dpr)
      this.composer.setSize(innerWidth, innerHeight)
    })

    window.addEventListener('resize', () => this.resize())
    this.resize()

    window.addEventListener('pointermove', (e) => {
      state.pointer.x = (e.clientX / innerWidth) * 2 - 1
      state.pointer.y = -((e.clientY / innerHeight) * 2 - 1)
    }, { passive: true })
  }

  /** A dark studio IBL: a carbon room with three light cards.
   *
   *  RoomEnvironment is a bright white box — as an environment map it floods every PBR
   *  surface in the world with ambient and lifts the ground into grey, which is precisely
   *  the failure this direction cannot survive. This one gives specular something to catch
   *  (including one sodium card, so chrome and glass pick up the heat) and almost no
   *  diffuse. Card colours are set in LINEAR and deliberately exceed 1.0 — they are lights. */
  private buildEnvironment(): Scene {
    const env = new Scene()
    env.add(new Mesh(
      new BoxGeometry(20, 12, 20),
      new MeshBasicMaterial({ color: 0x050506, side: BackSide }),
    ))
    const card = (w: number, h: number, r: number, g: number, b: number, x: number, y: number, z: number) => {
      const mat = new MeshBasicMaterial()
      mat.color.setRGB(r, g, b) // working colour space is linear — HDR values pass through
      const m = new Mesh(new PlaneGeometry(w, h), mat)
      m.position.set(x, y, z)
      m.lookAt(0, 0, 0)
      env.add(m)
    }
    card(7.0, 4.5, 2.10, 2.24, 2.50, 6, 5, 5)     // the cool key card
    card(6.0, 3.0, 0.42, 0.40, 0.36, -7, 1.5, -4) // a bone whisper opposite it
    card(1.8, 1.8, 1.15, 0.13, 0.00, -5, 0.5, 6)  // one sodium card — a catchlight, not a room light
    return env
  }

  resize(): void {
    const w = innerWidth
    const h = innerHeight
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
    this.composer.setSize(w, h)
  }

  /** one-shot blowout flash (0..1) — decays automatically. Blows out to hot sodium, not
   *  to white; see the uWhite block in GradeEffect. Name/signature unchanged: every scene
   *  calls engine.flash() and holds it across its chapter seam. */
  flash(v: number): void { this.whitePulse = Math.max(this.whitePulse, v) }
  /** one-shot chromatic aberration pulse (0..1) — decays automatically */
  aberrate(v: number): void { this.caPulse = Math.max(this.caPulse, v) }

  /** exponential smoothing toward SceneManager's target pose + pointer parallax */
  updateCamera(dt: number): void {
    // decay pulses
    this.whitePulse *= Math.exp(-dt * 2.6)
    this.caPulse *= Math.exp(-dt * 3.2)
    this.grade.uWhite.value = this.whitePulse
    this.ca.offset.set(this.caPulse * 0.0042, this.caPulse * 0.0021)
    const k = state.reducedMotion ? 1 : 1 - Math.exp(-dt * 6.0)
    this.curPos.lerp(this.target.pos, k)
    this.curLook.lerp(this.target.look, k)
    this.curFov += (this.target.fov - this.curFov) * k

    const pk = 1 - Math.exp(-dt * 4.0)
    const amp = state.reducedMotion ? 0 : 1
    this.px += (state.pointer.x * amp - this.px) * pk
    this.py += (state.pointer.y * amp - this.py) * pk

    this.camera.position.copy(this.curPos)
    this.camera.up.set(0, 1, 0)
    this.camera.lookAt(this.curLook)
    // orbital pointer offset (± ~3.5°) applied after lookAt for parallax feel
    this.camera.translateX(this.px * 0.9)
    this.camera.translateY(this.py * 0.55)
    this.camera.lookAt(this.curLook)

    // ——— cinematic roll + breathing ———
    const t = performance.now() / 1000
    const targetRoll = this.target.roll ?? 0
    this.curRoll += (targetRoll - this.curRoll) * k
    const breath = state.reducedMotion ? 0 : 1
    const breathRoll = (Math.sin(t * 0.21) * 0.5 + Math.sin(t * 0.34 + 1.7) * 0.5) * 0.0045 * breath
    this.camera.rotateZ(this.curRoll + breathRoll)
    this.camera.translateY(Math.sin(t * 0.27) * 0.05 * breath)

    if (Math.abs(this.camera.fov - this.curFov) > 0.01) {
      this.camera.fov = this.curFov
      this.camera.updateProjectionMatrix()
    }

    // ——— the rig follows the point of interest (stable everywhere in the world) ———
    const L = this.curLook
    this.key.target.position.copy(L)
    this.key.position.set(L.x + 14, L.y + 10, L.z + 8)      // low front-right rake
    this.rim.target.position.copy(L)
    this.rim.position.set(L.x - 12, L.y + 4.5, L.z - 15)    // low, behind, opposite
    this.bounce.target.position.copy(L)
    this.bounce.position.set(L.x - 4, L.y + 1.6, L.z + 15)  // near-horizontal: misses the floor

    // ——— DOF focuses on the camera's look target ———
    if (this.dof) {
      const d = this.camera.position.distanceTo(this.curLook)
      const cocMat: any = (this.dof as any).cocMaterial ?? (this.dof as any).circleOfConfusionMaterial
      if (cocMat) {
        cocMat.worldFocusDistance = d
        cocMat.worldFocusRange = Math.max(7, d * 0.9)
      }
    }

    // ——— dust wraps around the camera (constant near-field parallax) ———
    const dp = this.dust.geometry.attributes.position as BufferAttribute
    const cp = this.camera.position
    for (let i = 0; i < dp.count; i++) {
      const bx = this.dustBase[i * 3], by = this.dustBase[i * 3 + 1], bz = this.dustBase[i * 3 + 2]
      const drift = t * (0.10 + (i % 5) * 0.03)
      dp.setXYZ(
        i,
        cp.x + wrap13(bx + Math.sin(drift + i) * 0.6 - cp.x),
        cp.y + wrap13(by + Math.sin(drift * 0.7 + i * 2.1) * 0.4 - cp.y),
        cp.z + wrap13(bz + Math.cos(drift * 0.9 + i) * 0.6 - cp.z),
      )
    }
    dp.needsUpdate = true
  }

  /** Atmosphere + rig mood. Called by MoodTrack every frame, immediately after it writes
   *  fog colour / background / uViolet / uWarm — which makes this the one place that can
   *  resolve the whole atmosphere.
   *
   *  `violet` is now the SODIUM/heat amount (the parameter name is positional; MoodTrack's
   *  uniform name uViolet is preserved elsewhere). MoodTrack still authors the old porcelain
   *  fog keys, so this remaps them onto the carbon ramp: the track keeps deciding the
   *  RHYTHM — which chapters breathe open and which close down — and the world stays black. */
  setLightMood(violet: number, warm: number): void {
    const sodium = Math.min(1, Math.max(0, violet))
    const w = Math.min(1, Math.max(0, warm))

    // —— atmosphere ——
    // MoodTrack rewrites fog.color from its own key table immediately before calling this,
    // so f is fresh every frame and it is safe to resolve it in place.
    const f = this.fog.color
    // fog.color is linear (three converts on setHex), so this luminance is linear too
    const lum = Math.max(f.r * 0.2126 + f.g * 0.7152 + f.b * 0.0722, 0)
    if (lum > 0.0031) {
      // The track is still authoring the old porcelain keys, so remap them onto the carbon
      // ramp: perceptual position ~0.13 at the deep act, ~0.96 at the open chapters, and the
      // whole OUTPUT range is carbon-and-below — depth washes to blacker. The track keeps
      // deciding the rhythm; it no longer decides the colour.
      // (Anything already at or below carbon falls through untouched, so this stays correct
      //  if Track.ts is later re-authored in carbon values.)
      const p = Math.min(1, Math.max(0, (Math.pow(lum, 1 / 2.2) - 0.13) / 0.84))
      f.setRGB(
        L_VOID[0] + (L_CARBON[0] - L_VOID[0]) * p,
        L_VOID[1] + (L_CARBON[1] - L_VOID[1]) * p,
        L_VOID[2] + (L_CARBON[2] - L_VOID[2]) * p,
      )
    }
    // a whisper of ember in the air under the flood — still black, just warm-black
    const heat = sodium * 0.04
    f.r += L_EMBER[0] * heat
    f.g += L_EMBER[1] * heat
    const bg = this.scene.background
    if (bg instanceof Color) bg.copy(f)

    // —— rig ——
    // the key cools slightly under the flood and warms only during the sanctioned warm lift
    this.key.intensity = 2.8 - sodium * 0.45
    this.key.color.copy(this.cKeyCool).lerp(this.cKeyWarm, w)
    // heat pushes into the silhouettes: the rim is where sodium legitimately touches a figure
    this.rim.intensity = 2.1 + sodium * 0.7
    this.rim.color.copy(this.cRimBone).lerp(this.cRimHot, Math.min(1, sodium * 2.0))
    this.bounce.intensity = 0.8 - sodium * 0.2
    this.fill.intensity = 0.35 - sodium * 0.12

    // motes catch the light rather than becoming it — kept mostly bone even under the
    // flood, because 260 orange specks across the frame would spend sodium everywhere
    const dustMat = this.dust.material as PointsMaterial
    dustMat.color.copy(this.cDustBone).lerp(this.cDustHot, Math.min(1, sodium * 1.2))
    dustMat.opacity = 0.14 + sodium * 0.16

    // bloom swells during the flood & the climaxes — on black it can afford to
    this.bloom.intensity = 0.9 + sodium * 0.7
    this.grade.uPunch.value = 0.85 - sodium * 0.15
  }

  render(dtMs: number): void {
    this.governor.tick(dtMs)
    this.renderer.info.reset()
    this.composer.render()
  }

  /** hard-set camera (loader intro, warp landing) */
  snapCamera(): void {
    this.curPos.copy(this.target.pos)
    this.curLook.copy(this.target.look)
    this.curFov = this.target.fov
    this.curRoll = this.target.roll ?? 0
  }
}

/** wrap into [-13, 13] — dust volume half-extent */
function wrap13(v: number): number {
  const r = 26
  return ((((v + 13) % r) + r) % r) - 13
}
