import {
  ACESFilmicToneMapping, AdditiveBlending, BufferAttribute, BufferGeometry, Clock, Color,
  DirectionalLight, FogExp2, HalfFloatType, HemisphereLight, PCFSoftShadowMap,
  PMREMGenerator, PerspectiveCamera, Points, PointsMaterial, SRGBColorSpace, Scene,
  Vector2, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import {
  BloomEffect, ChromaticAberrationEffect, DepthOfFieldEffect, Effect, EffectComposer,
  EffectPass, NoiseEffect, RenderPass, SMAAEffect, VignetteEffect, BlendFunction,
} from 'postprocessing'
import { state } from './Bus'
import { DprGovernor, QualityProfile } from './Quality'
import { getParticleTexture } from '../materials/Palette'

/** Pointwise color-grade: violet flood (the unlock) · post-prism warm lift · whiteout flash. */
class GradeEffect extends Effect {
  constructor() {
    super(
      'GradeEffect',
      /* glsl */ `
      uniform float uViolet;
      uniform float uWarm;
      uniform float uWhite;
      uniform float uPunch;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = inputColor.rgb;
        // purple light floods the environment (chapter 4 — the unlock)
        vec3 vio = c * vec3(0.82, 0.72, 1.16) + vec3(0.040, 0.006, 0.115);
        c = mix(c, vio, uViolet);
        vec3 warm = c * vec3(1.055, 1.0, 0.945) + vec3(0.02, 0.01, 0.0);
        c = mix(c, warm, uWarm);
        // porcelain punch — saturation + gentle S-curve so the white world keeps
        // its crisp navy/indigo accents instead of washing to milk
        float l2 = dot(c, vec3(0.2126, 0.7152, 0.0722));
        vec3 punch = (mix(vec3(l2), c, 1.16) - 0.5) * 1.06 + 0.5;
        c = mix(c, clamp(punch, 0.0, 1.0), uPunch);
        c = mix(c, vec3(1.0), uWhite);
        outputColor = vec4(c, inputColor.a);
      }`,
      {
        uniforms: new Map<string, any>([
          ['uViolet', { value: 0 }],
          ['uWarm', { value: 0 }],
          ['uWhite', { value: 0 }],
          ['uPunch', { value: 0.8 }],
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
  key!: DirectionalLight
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
  /** decaying one-shot pulses (whiteout flash / chromatic aberration) */
  private whitePulse = 0
  private caPulse = 0

  constructor(canvas: HTMLCanvasElement, public q: QualityProfile) {
    this.renderer = new WebGLRenderer({
      canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false,
    })
    this.renderer.outputColorSpace = SRGBColorSpace
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.06
    this.renderer.setPixelRatio(q.maxDPR)
    this.renderer.info.autoReset = false

    this.camera = new PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 600)
    this.camera.position.copy(this.curPos)

    this.fog = new FogExp2(0xf4f5f9, 0.012)
    this.scene.fog = this.fog
    this.scene.background = new Color(0xf4f5f9)

    // ——— cinematic lighting rig (V2): warm key with soft shadows + cool sky fill ———
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFSoftShadowMap
    this.key = new DirectionalLight(0xfff4e8, 1.05)
    this.key.castShadow = true
    this.key.shadow.mapSize.set(q.tier >= 3 ? 2048 : 1024, q.tier >= 3 ? 2048 : 1024)
    const sc = this.key.shadow.camera
    sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22
    sc.near = 1; sc.far = 80
    this.key.shadow.bias = -0.0004
    this.key.shadow.radius = 7
    this.scene.add(this.key, this.key.target)
    this.fill = new HemisphereLight(0xdfe6ff, 0xc9ccdd, 0.4)
    this.scene.add(this.fill)

    // ——— near-camera dust motes: the ever-present foreground depth layer ———
    const DN = q.tier >= 3 ? 260 : 120
    const dg = new BufferGeometry()
    this.dustBase = new Float32Array(DN * 3)
    for (let i = 0; i < DN * 3; i++) this.dustBase[i] = (Math.random() - 0.5) * 26
    dg.setAttribute('position', new BufferAttribute(this.dustBase.slice(), 3))
    this.dust = new Points(dg, new PointsMaterial({
      color: 0xbfc6e8, size: 0.05, transparent: true, opacity: 0.4, map: getParticleTexture(),
      sizeAttenuation: true, depthWrite: false, blending: AdditiveBlending,
    }))
    this.dust.frustumCulled = false
    this.scene.add(this.dust)

    // Environment (procedural — no HDRI download, Blueprint allows RoomEnvironment)
    const pmrem = new PMREMGenerator(this.renderer)
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environment = this.envMap
    pmrem.dispose()

    // Post stack (Blueprint §5): SMAA · Bloom · CA · Grade · Vignette · Noise
    this.composer = new EffectComposer(this.renderer, { frameBufferType: HalfFloatType })
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.grade = new GradeEffect()
    // threshold sits ABOVE the porcelain world's whites — bloom is reserved for
    // true emissives; a lower threshold turns the whole frame into a milky veil
    // that lifts ink type to grey.
    this.bloom = new BloomEffect({ intensity: 0.18, luminanceThreshold: 0.94, luminanceSmoothing: 0.12, mipmapBlur: true })
    this.ca = new ChromaticAberrationEffect({ offset: new Vector2(0, 0), radialModulation: true, modulationOffset: 0.2 })
    this.vignette = new VignetteEffect({ offset: 0.28, darkness: 0.42 })
    const noise = new NoiseEffect({ blendFunction: BlendFunction.COLOR_DODGE })
    noise.blendMode.opacity.value = 0.028

    // Convolution effects (SMAA, DOF, CA) each need their own EffectPass.
    if (q.smaa) this.composer.addPass(new EffectPass(this.camera, new SMAAEffect()))
    if (q.tier >= 3) {
      this.dof = new DepthOfFieldEffect(this.camera, {
        focusDistance: 0.02, focalLength: 0.06, bokehScale: 1.7, height: 480,
      })
      this.composer.addPass(new EffectPass(this.camera, this.dof))
    }
    const effects: Effect[] = []
    if (q.bloom) effects.push(this.bloom)
    effects.push(this.grade, this.vignette, noise)
    this.composer.addPass(new EffectPass(this.camera, ...effects))
    this.composer.addPass(new EffectPass(this.camera, this.ca))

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

  resize(): void {
    const w = innerWidth
    const h = innerHeight
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
    this.composer.setSize(w, h)
  }

  /** one-shot whiteout flash (0..1) — decays automatically */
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

    // ——— cinematic roll + breathing (V2) ———
    const t = performance.now() / 1000
    const targetRoll = this.target.roll ?? 0
    this.curRoll += (targetRoll - this.curRoll) * k
    const breath = state.reducedMotion ? 0 : 1
    const breathRoll = (Math.sin(t * 0.21) * 0.5 + Math.sin(t * 0.34 + 1.7) * 0.5) * 0.0045 * breath
    this.camera.rotateZ(this.curRoll + breathRoll)
    this.camera.translateY(Math.sin(t * 0.27) * 0.05 * breath)

    // portrait recomposition: widen the view so hero objects don't crop —
    // every chapter is authored for landscape framing
    const aspect = this.camera.aspect
    const fovBoost = aspect < 0.9 ? 1.24 : aspect < 1.2 ? 1.1 : 1
    const wantFov = Math.min(70, this.curFov * fovBoost)
    if (Math.abs(this.camera.fov - wantFov) > 0.01) {
      this.camera.fov = wantFov
      this.camera.updateProjectionMatrix()
    }

    // ——— key light follows the point of interest (stable shadows everywhere) ———
    this.key.target.position.copy(this.curLook)
    this.key.position.set(this.curLook.x + 14, this.curLook.y + 24, this.curLook.z + 10)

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

  /** violet flood tints light & dust; bloom swells with it; called by MoodTrack */
  setLightMood(violet: number, warm: number): void {
    this.key.intensity = 1.05 - violet * 0.3
    this.key.color.setHex(warm > 0.3 ? 0xffeeda : violet > 0.4 ? 0xf3e8ff : 0xfff4e8)
    this.fill.intensity = 0.4 - violet * 0.1
    const dustMat = this.dust.material as PointsMaterial
    dustMat.color.setHex(violet > 0.4 ? 0xa89bf2 : 0xbfc6e8)
    dustMat.opacity = 0.28 + violet * 0.3
    // bloom swells during the flood & the climaxes — but must not milk the porcelain
    this.bloom.intensity = 0.18 + violet * 0.8
    this.grade.uPunch.value = 0.8 - violet * 0.35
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
