import {
  AdditiveBlending, BufferGeometry, CanvasTexture, CapsuleGeometry, Color, DoubleSide,
  ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  Path, PlaneGeometry, SRGBColorSpace, ShaderMaterial, ShadowMaterial, Shape, SphereGeometry,
  TorusGeometry, UniformsLib, UniformsUtils, Vector4,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Text } from 'troika-three-text'

/* ————— Palette (Blueprint §5) ————— */
export const C = {
  porcelain: 0xf4f5f9,
  paper: 0xffffff,
  ink: 0x0b102e,
  abyss: 0x070a1f,
  indigo: 0x4f46e5,
  violet: 0x8b5cf6,
  signal: 0x3b82f6,
  spectrum: [0x22d3ee, 0x3b82f6, 0x4f46e5, 0x8b5cf6, 0xc026d3, 0xec4899, 0xf43f5e, 0xf97316, 0xf59e0b],
}

export const FONT_DISPLAY = '/fonts/ArchivoBlack.ttf'
export const FONT_MONO = '/fonts/SpaceGrotesk.ttf'

/* ————— Shared materials (V2: physical clearcoat ceramic) ————— */
export const porcelain = (opts: Partial<{ color: number; roughness: number }> = {}) =>
  new MeshPhysicalMaterial({
    color: opts.color ?? 0xfbfcff,
    roughness: opts.roughness ?? 0.38,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.0,
  })

export const chrome = () =>
  new MeshStandardMaterial({ color: 0xeceef6, roughness: 0.12, metalness: 1.0, envMapIntensity: 1.5 })

export const inkMat = () =>
  new MeshStandardMaterial({ color: C.ink, roughness: 0.5, metalness: 0.1 })

export const violetGlass = (opacity = 0.4) =>
  new MeshPhysicalMaterial({
    color: 0xd9d2ff, roughness: 0.08, metalness: 0, transparent: true, opacity,
    envMapIntensity: 1.1, clearcoat: 0.6, side: DoubleSide, depthWrite: false,
  })

/** Emissive indigo→violet gradient w/ fresnel — the protagonist & glowing heroes. */
export function gradientGlowMaterial(bottom = C.indigo, top = C.violet, intensity = 1.0, useFog = true): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uBottom: { value: new Color(bottom) },
      uTop: { value: new Color(top) },
      uIntensity: { value: intensity },
      uMinY: { value: 0 },
      uMaxY: { value: 1 },
      ...UniformsUtils.clone(UniformsLib.fog),
    },
    vertexShader: /* glsl */ `
      varying vec3 vWPos; varying vec3 vNormalW; varying vec3 vViewDir;
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uBottom; uniform vec3 uTop; uniform float uIntensity;
      uniform float uMinY; uniform float uMaxY;
      varying vec3 vWPos; varying vec3 vNormalW; varying vec3 vViewDir;
      #include <fog_pars_fragment>
      void main() {
        float h = clamp((vWPos.y - uMinY) / max(uMaxY - uMinY, 0.001), 0.0, 1.0);
        float fres = pow(1.0 - abs(dot(normalize(vNormalW), normalize(vViewDir))), 2.0);
        vec3 col = mix(uBottom, uTop, h) * (0.72 + fres * 1.1) * uIntensity;
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
      }`,
    fog: useFog,
  })
}

/* ————— The porcelain floor shader (shared across stations) ————— */
export interface FloorOpts {
  base?: number
  grid?: number        // grid line intensity 0..1
  cell?: number        // cell size
  circuit?: number     // animated circuit dashes intensity
  glow?: number        // glow color
  checker?: number     // checkerboard contrast (S6)
  dark?: boolean
}

export function makeFloor(size: number, opts: FloorOpts = {}): Mesh {
  const uniforms = {
    uBase: { value: new Color(opts.base ?? 0xf7f8fc) },
    uGlow: { value: new Color(opts.glow ?? C.indigo) },
    uGrid: { value: opts.grid ?? 0.0 },
    uCell: { value: opts.cell ?? 2.0 },
    uCircuit: { value: opts.circuit ?? 0.0 },
    uChecker: { value: opts.checker ?? 0.0 },
    uTime: { value: 0 },
    uBoot: { value: 1.0 },                       // radial reveal of circuit energy
    uRipple: { value: new Vector4(0, 0, -10, 0) }, // xy center, z startTime, w strength
    uSquare: { value: new Vector4(0, 0, 0, 0) },   // xy center, z halfsize, w intensity
    ...UniformsUtils.clone(UniformsLib.fog),
  }
  const mat = new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vXZ; varying vec3 vWPos;
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        // station-local floor coords: the plane is rotated -90° about X, so
        // object (x, y) → local ground (x, -y). World coords would break every
        // station except the first (stations sit at x = index·200).
        vWPos = wp.xyz; vXZ = vec2(position.x, -position.y);
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uBase; uniform vec3 uGlow;
      uniform float uGrid; uniform float uCell; uniform float uCircuit; uniform float uChecker;
      uniform float uTime; uniform float uBoot;
      uniform vec4 uRipple; uniform vec4 uSquare;
      varying vec2 vXZ; varying vec3 vWPos;
      #include <fog_pars_fragment>
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 cell = vXZ / uCell;
        vec2 gv = fract(cell) - 0.5;
        vec2 id = floor(cell);

        vec3 col = uBase;

        // checker (board)
        float ck = mod(id.x + id.y, 2.0);
        col = mix(col, col * 0.92, ck * uChecker);

        // grid seams
        vec2 aw = fwidth(cell);
        vec2 gl3 = smoothstep(vec2(0.5) - aw * 1.6, vec2(0.5), abs(gv));
        float line = max(gl3.x, gl3.y);
        col = mix(col, col * 0.86, line * uGrid);

        // circuit energy: dashes running along seams, random per cell edge
        float distFromO = length(vXZ - uSquare.xy);
        float boot = smoothstep(uBoot * 60.0 + 2.0, uBoot * 60.0 - 6.0, distFromO); // expanding radius
        float hx = hash(id + vec2(0.0, 7.0));
        float hy = hash(id + vec2(3.0, 0.0));
        float dashX = step(0.62, fract(cell.x * 0.5 + uTime * (0.12 + hx * 0.25) + hx * 7.0));
        float dashY = step(0.62, fract(cell.y * 0.5 + uTime * (0.12 + hy * 0.25) + hy * 3.0));
        float onX = step(0.55, hx) * gl3.y * dashX;
        float onY = step(0.55, hy) * gl3.x * dashY;
        float circuit = max(onX, onY) * uCircuit * boot;
        col += uGlow * circuit * 1.35;

        // ripple rings
        if (uRipple.w > 0.001) {
          float d = length(vXZ - uRipple.xy);
          float tt = uTime - uRipple.z;
          float ring = sin(d * 2.6 - tt * 5.0);
          float att = exp(-d * 0.12) * exp(-tt * 0.9);
          col += uGlow * max(ring, 0.0) * att * uRipple.w * 0.6;
        }

        // neon square underglow
        if (uSquare.w > 0.001) {
          vec2 q = abs(vXZ - uSquare.xy);
          float m = max(q.x, q.y);
          float edge = smoothstep(uSquare.z + 0.28, uSquare.z, m) * smoothstep(uSquare.z - 0.5, uSquare.z - 0.12, m);
          col += uGlow * edge * uSquare.w;
        }

        // soft radial falloff
        float fall = smoothstep(${(size * 0.62).toFixed(1)}, ${(size * 0.18).toFixed(1)}, length(vXZ - uSquare.xy * 0.0));
        col *= mix(0.94, 1.0, fall);

        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
      }`,
    fog: true,
  })
  const m = new Mesh(new PlaneGeometry(size, size, 1, 1), mat)
  m.rotation.x = -Math.PI / 2
  ;(m as any).uniforms = uniforms
  return m
}

/* ————— The human figure (pictogram style, per reference boards) —————
 * A soft extruded pictogram: rounded torso slab + capsule arms/legs + sphere head.
 * Stands on y=0, ~1.0 tall, facing +z. Edit the proportion constants to reshape.
 * 'low' = crowd instancing (cheap) · 'high' = hero close-ups (smooth). */
const figurineCache: Record<string, BufferGeometry> = {}
export function getFigurineGeometry(detail: 'low' | 'high' = 'low'): BufferGeometry {
  if (figurineCache[detail]) return figurineCache[detail]
  const hi = detail === 'high'

  // proportions per reference: head 23% · torso 35% · legs 42% of total height
  const W = 0.25   // torso width
  const H = 0.38   // torso height
  const R = 0.075  // torso corner radius
  const Y0 = 0.45  // torso bottom (legs below)

  const s = new Shape()
  s.moveTo(-W / 2 + R, Y0)
  s.lineTo(W / 2 - R, Y0)
  s.quadraticCurveTo(W / 2, Y0, W / 2, Y0 + R)
  s.lineTo(W / 2, Y0 + H - R)
  s.quadraticCurveTo(W / 2, Y0 + H, W / 2 - R, Y0 + H)
  s.lineTo(-W / 2 + R, Y0 + H)
  s.quadraticCurveTo(-W / 2, Y0 + H, -W / 2, Y0 + H - R)
  s.lineTo(-W / 2, Y0 + R)
  s.quadraticCurveTo(-W / 2, Y0, -W / 2 + R, Y0)
  const torso = new ExtrudeGeometry(s, {
    depth: 0.06, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.032,
    bevelSegments: hi ? 5 : 2, curveSegments: hi ? 10 : 4,
  })
  torso.translate(0, 0, -0.03)

  const parts: BufferGeometry[] = [torso]

  // head — big round pictogram head just above the shoulders
  const head = new SphereGeometry(0.13, hi ? 26 : 10, hi ? 18 : 8)
  head.translate(0, 0.97, 0)
  parts.push(head)

  // arms — hang alongside the torso, slightly splayed
  for (const side of [-1, 1]) {
    const arm = new CapsuleGeometry(0.04, 0.3, hi ? 6 : 2, hi ? 14 : 6)
    arm.rotateZ(side * 0.08)
    arm.translate(side * 0.175, 0.6, 0)
    parts.push(arm)
  }

  // legs — ≈42% of total height
  for (const side of [-1, 1]) {
    const leg = new CapsuleGeometry(0.058, 0.3, hi ? 6 : 2, hi ? 14 : 6)
    leg.translate(side * 0.073, 0.225, 0)
    parts.push(leg)
  }

  const geo = mergeGeometries(parts.map((g) => g.toNonIndexed()))!
  figurineCache[detail] = geo
  return geo
}

/* ————— 3D type helpers (troika) ————— */
export interface TypeOpts {
  size?: number
  color?: number | string
  font?: string
  anchorX?: number | string
  anchorY?: number | string
  letterSpacing?: number
  maxWidth?: number
  align?: string
  opacity?: number
  /** opt back into scene fog (display type is crisp/unfogged by default, like the boards) */
  fog?: boolean
}
export function makeText(str: string, o: TypeOpts = {}): Text {
  const t = new Text()
  t.text = str
  t.font = o.font ?? FONT_DISPLAY
  t.fontSize = o.size ?? 1
  t.color = o.color ?? C.ink
  t.anchorX = (o.anchorX ?? 'center') as any
  t.anchorY = (o.anchorY ?? 'middle') as any
  t.letterSpacing = o.letterSpacing ?? 0.01
  if (o.maxWidth) t.maxWidth = o.maxWidth
  t.textAlign = o.align ?? 'center'
  t.fillOpacity = o.opacity ?? 1
  ;(t.material as any).toneMapped = false
  ;(t.material as any).fog = o.fog ?? false
  t.sync()
  return t
}

/** Per-character gradient (indigo→violet by default) via troika colorRanges. */
export function makeGradientText(str: string, o: TypeOpts = {}, from = C.indigo, to = C.violet): Text {
  const t = makeText(str, o)
  const a = new Color(from)
  const b = new Color(to)
  const ranges: Record<number, string> = {}
  const n = Math.max(str.length - 1, 1)
  for (let i = 0; i < str.length; i++) {
    ranges[i] = '#' + a.clone().lerp(b, i / n).getHexString()
  }
  t.colorRanges = ranges
  t.sync()
  return t
}

/* ————— Canvas textures & story-shared props ————— */

/** Soft radial glow — the workhorse texture for flares, stars and portal blooms. */
export function glowTexture(
  inner = 'rgba(255,255,255,1)',
  mid = 'rgba(196,181,253,0.55)',
  outer = 'rgba(139,92,246,0)',
): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')!
  const g = x.createRadialGradient(128, 128, 2, 128, 128, 126)
  g.addColorStop(0, inner)
  g.addColorStop(0.3, mid)
  g.addColorStop(1, outer)
  x.fillStyle = g
  x.fillRect(0, 0, 256, 256)
  return new CanvasTexture(c)
}

/** Additive camera-facing glow quad. Caller billboards it (quaternion.copy(camera.quaternion)). */
export function makeGlowSprite(size = 4, inner?: string, mid?: string, outer?: string): Mesh {
  const m = new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({
    map: glowTexture(inner, mid, outer), transparent: true, depthWrite: false,
    blending: AdditiveBlending, fog: false, toneMapped: false,
  } as any))
  m.renderOrder = 5
  return m
}

/** Procedural nebula disc — the galaxy living inside the telescope & magnifier lenses. */
export function nebulaTexture(size = 1024): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const x = c.getContext('2d')!
  const h = size / 2
  // deep space base
  const base = x.createRadialGradient(h, h, size * 0.02, h, h, h)
  base.addColorStop(0, '#e8e2ff')
  base.addColorStop(0.18, '#6d5ae8')
  base.addColorStop(0.45, '#241a54')
  base.addColorStop(1, '#0a0820')
  x.fillStyle = base
  x.fillRect(0, 0, size, size)
  // spiral arms — translucent blobs swept around the core
  x.globalCompositeOperation = 'lighter'
  for (let a = 0; a < 4; a++) {
    for (let i = 0; i < 26; i++) {
      const u = i / 26
      const ang = a * (Math.PI / 2) + u * 3.4
      const r = size * (0.06 + u * 0.36)
      const px = h + Math.cos(ang) * r
      const py = h + Math.sin(ang) * r * 0.62
      const g = x.createRadialGradient(px, py, 1, px, py, size * 0.05 * (1 - u * 0.5))
      const hue = 248 - u * 36
      g.addColorStop(0, `hsla(${hue}, 88%, ${72 - u * 26}%, ${0.16 * (1 - u)})`)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      x.fillStyle = g
      x.beginPath()
      x.arc(px, py, size * 0.05, 0, 7)
      x.fill()
    }
  }
  // star speckles
  const rnd = mulberryTex(11)
  for (let i = 0; i < 420; i++) {
    const px = rnd() * size
    const py = rnd() * size
    const d = Math.hypot(px - h, py - h) / h
    if (d > 0.98) continue
    const s = rnd() * 1.7 + 0.3
    x.fillStyle = `rgba(255,255,255,${(0.25 + rnd() * 0.75) * (1 - d * 0.6)})`
    x.fillRect(px, py, s, s)
  }
  // bright core
  const core = x.createRadialGradient(h, h, 0, h, h, size * 0.15)
  core.addColorStop(0, 'rgba(255,255,255,0.95)')
  core.addColorStop(0.35, 'rgba(214,199,255,0.5)')
  core.addColorStop(1, 'rgba(160,140,255,0)')
  x.fillStyle = core
  x.beginPath()
  x.arc(h, h, size * 0.15, 0, 7)
  x.fill()
  x.globalCompositeOperation = 'source-over'
  // vignette to lens rim
  const vin = x.createRadialGradient(h, h, size * 0.36, h, h, h)
  vin.addColorStop(0, 'rgba(4,3,14,0)')
  vin.addColorStop(1, 'rgba(4,3,14,0.96)')
  x.fillStyle = vin
  x.fillRect(0, 0, size, size)
  // cut the ALPHA to a soft circular edge — in open sky the nebula must read as a
  // cloud of light, never as the square plane that carries it
  x.globalCompositeOperation = 'destination-out'
  const cut = x.createRadialGradient(h, h, size * 0.3, h, h, h)
  cut.addColorStop(0, 'rgba(0,0,0,0)')
  cut.addColorStop(0.72, 'rgba(0,0,0,0.55)')
  cut.addColorStop(1, 'rgba(0,0,0,1)')
  x.fillStyle = cut
  x.fillRect(0, 0, size, size)
  x.globalCompositeOperation = 'source-over'
  const tx = new CanvasTexture(c)
  tx.colorSpace = SRGBColorSpace
  tx.anisotropy = 8
  return tx
}

/** Gradient label pill — the floating "RIGHT SKILLS"-style chips from the reference boards. */
export function chipTexture(label: string, from = '#4f46e5', to = '#8b5cf6'): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 144
  const x = c.getContext('2d')!
  const g = x.createLinearGradient(0, 0, 512, 144)
  g.addColorStop(0, from)
  g.addColorStop(1, to)
  x.fillStyle = g
  x.beginPath()
  if (typeof (x as any).roundRect === 'function') (x as any).roundRect(6, 6, 500, 132, 66)
  else x.rect(6, 6, 500, 132)
  x.fill()
  x.fillStyle = 'rgba(255,255,255,0.96)'
  x.font = '600 44px Arial'
  x.textAlign = 'center'; x.textBaseline = 'middle'
  x.fillText(label, 256, 76)
  const tx = new CanvasTexture(c)
  tx.colorSpace = SRGBColorSpace
  tx.anisotropy = 4
  return tx
}

/** Engraved instrument dial — concentric rings + radial ticks, laid flat under hero objects. */
export function dialTexture(size = 1024, ink = 'rgba(11,16,46,0.30)', accent = 'rgba(99,82,236,0.55)'): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const x = c.getContext('2d')!
  const h = size / 2
  x.strokeStyle = ink
  for (const [r, w] of [[0.98, 2], [0.86, 1], [0.7, 2], [0.55, 1]] as const) {
    x.lineWidth = w
    x.beginPath()
    x.arc(h, h, h * r, 0, 7)
    x.stroke()
  }
  // radial ticks on the outer ring
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2
    const long = i % 8 === 0
    const r0 = h * (long ? 0.9 : 0.94)
    x.lineWidth = long ? 2.5 : 1
    x.beginPath()
    x.moveTo(h + Math.cos(a) * r0, h + Math.sin(a) * r0)
    x.lineTo(h + Math.cos(a) * h * 0.98, h + Math.sin(a) * h * 0.98)
    x.stroke()
  }
  // one violet arc — the accent sweep
  x.strokeStyle = accent
  x.lineWidth = 5
  x.beginPath()
  x.arc(h, h, h * 0.78, -0.4, 1.1)
  x.stroke()
  return new CanvasTexture(c)
}

/** Dashed focus circle (additive) — the "target acquired" ring on the floor. */
export function dashedRingTexture(size = 512, color = 'rgba(139,92,246,0.9)'): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const x = c.getContext('2d')!
  x.strokeStyle = color
  x.lineWidth = size * 0.016
  x.setLineDash([size * 0.035, size * 0.028])
  x.beginPath()
  x.arc(size / 2, size / 2, size * 0.46, 0, 7)
  x.stroke()
  return new CanvasTexture(c)
}

/** Thin chrome orbit ring with glowing beads — the reference boards' signature garnish. */
export function makeOrbitRing(radius: number, beads = 5, tiltX = 0.5, tiltZ = 0.08): Group {
  const g = new Group()
  const ring = new Mesh(
    new TorusGeometry(radius, 0.015, 8, 128),
    new MeshBasicMaterial({ color: 0xb9bede, transparent: true, opacity: 0.55, fog: false } as any),
  )
  g.add(ring)
  const beadGeo = new SphereGeometry(0.1, 12, 10)
  for (let i = 0; i < beads; i++) {
    const col = [C.indigo, C.violet, C.signal, 0xd4d8f0][i % 4]
    const b = new Mesh(beadGeo, new MeshBasicMaterial({ color: col, fog: false, toneMapped: false } as any))
    const a = (i / beads) * Math.PI * 2
    b.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius)
    b.scale.setScalar(0.7 + (i % 3) * 0.45)
    g.add(b)
  }
  g.rotation.x = Math.PI / 2 + tiltX
  g.rotation.z = tiltZ
  ;(g as any).userData.spin = 0.05 + (radius % 1) * 0.05
  return g
}

/** Jigsaw seam pattern — grid lines with alternating knob bumps (drawn, not modelled). */
export function jigsawTexture(cols: number, rows: number, color = 'rgba(11,16,46,0.16)', lineW = 3, size = 1024): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = size; c.height = Math.round(size * (rows / cols))
  const x = c.getContext('2d')!
  const cw = c.width / cols
  const ch = c.height / rows
  x.strokeStyle = color
  x.lineWidth = lineW
  x.lineCap = 'round'
  const knob = Math.min(cw, ch) * 0.16
  // vertical seams with knobs
  for (let i = 1; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const px = i * cw
      const y0 = j * ch
      const my = y0 + ch / 2
      const dir = (i + j) % 2 === 0 ? 1 : -1
      x.beginPath()
      x.moveTo(px, y0)
      x.lineTo(px, my - knob)
      x.arc(px + dir * knob * 0.9, my, knob, Math.PI * (dir > 0 ? 1.15 : -0.15), Math.PI * (dir > 0 ? 0.85 : 0.15), dir > 0)
      x.moveTo(px, my + knob)
      x.lineTo(px, y0 + ch)
      x.stroke()
    }
  }
  // horizontal seams with knobs
  for (let j = 1; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const py = j * ch
      const x0 = i * cw
      const mx = x0 + cw / 2
      const dir = (i + j) % 2 === 0 ? -1 : 1
      x.beginPath()
      x.moveTo(x0, py)
      x.lineTo(mx - knob, py)
      x.arc(mx, py + dir * knob * 0.9, knob, Math.PI * (dir > 0 ? -0.65 : 0.65), Math.PI * (dir > 0 ? -0.35 : 0.35), dir < 0)
      x.moveTo(mx + knob, py)
      x.lineTo(x0 + cw, py)
      x.stroke()
    }
  }
  const tx = new CanvasTexture(c)
  tx.anisotropy = 8
  return tx
}

/** Key silhouette (side profile, pointing +X, ~4.4 long × 1.4 tall, origin at blade center).
 *  Shared design language: chapter 4's key and chapter 5's missing puzzle piece are THIS shape. */
export function keyShape(): Shape {
  const s = new Shape()
  s.moveTo(2.2, 0)                    // tip
  s.lineTo(0.9, 0.3)                  // upper blade taper
  s.lineTo(-1.05, 0.3)
  s.absarc(-1.6, 0, 0.66, 0.5, Math.PI * 2 - 0.5, false) // bow (round head)
  s.lineTo(-0.4, -0.3)
  // teeth
  s.lineTo(0.7, -0.3)
  s.lineTo(0.7, -0.66)
  s.lineTo(0.96, -0.66)
  s.lineTo(0.96, -0.3)
  s.lineTo(1.14, -0.3)
  s.lineTo(1.14, -0.56)
  s.lineTo(1.38, -0.56)
  s.lineTo(1.38, -0.3)
  s.lineTo(1.8, -0.16)
  s.closePath()
  const hole = new Path()
  hole.absarc(-1.6, 0, 0.32, 0, Math.PI * 2, true)
  s.holes.push(hole)
  return s
}

/** The Strativa "S" monogram as a THREE.Shape — 1 unit tall, centered. (From the brand SVG.) */
export function sShape(): Shape {
  const X = (x: number) => x / 100 - 0.5
  const Y = (y: number) => 0.5 - y / 100
  const s = new Shape()
  s.moveTo(X(63), Y(12))
  s.lineTo(X(30), Y(12))
  s.quadraticCurveTo(X(18), Y(12), X(18), Y(24))
  s.lineTo(X(18), Y(40))
  s.quadraticCurveTo(X(18), Y(52), X(30), Y(52))
  s.lineTo(X(58), Y(52))
  s.quadraticCurveTo(X(66), Y(52), X(66), Y(58))
  s.quadraticCurveTo(X(66), Y(64), X(58), Y(64))
  s.lineTo(X(20), Y(88))
  s.lineTo(X(70), Y(88))
  s.quadraticCurveTo(X(82), Y(88), X(82), Y(76))
  s.lineTo(X(82), Y(60))
  s.quadraticCurveTo(X(82), Y(48), X(70), Y(48))
  s.lineTo(X(42), Y(48))
  s.quadraticCurveTo(X(34), Y(48), X(34), Y(42))
  s.quadraticCurveTo(X(34), Y(36), X(42), Y(36))
  s.lineTo(X(80), Y(12))
  s.closePath()
  return s
}

function mulberryTex(a: number) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* ————— V2 atmosphere & grounding helpers ————— */

/** Invisible plane that catches real soft shadows on top of the shader floor. */
export function makeShadowCatcher(size = 120, opacity = 0.16): Mesh {
  const m = new Mesh(new PlaneGeometry(size, size), new ShadowMaterial({ opacity, transparent: true }))
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.012
  m.receiveShadow = true
  return m
}

/** Soft radial contact shadow — grounds hero objects like the reference boards. */
let contactTex: CanvasTexture | null = null
export function makeContactShadow(radius = 2, opacity = 0.22): Mesh {
  if (!contactTex) {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const x = c.getContext('2d')!
    const g = x.createRadialGradient(128, 128, 8, 128, 128, 126)
    g.addColorStop(0, 'rgba(11,16,46,0.85)')
    g.addColorStop(0.55, 'rgba(11,16,46,0.32)')
    g.addColorStop(1, 'rgba(11,16,46,0)')
    x.fillStyle = g
    x.fillRect(0, 0, 256, 256)
    contactTex = new CanvasTexture(c)
  }
  const m = new Mesh(
    new PlaneGeometry(radius * 2, radius * 2),
    new MeshBasicMaterial({ map: contactTex, transparent: true, opacity, depthWrite: false, fog: false } as any),
  )
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.015
  m.renderOrder = 1
  return m
}

/** Soft round sprite for Points materials — square GL points read as cheap. */
let particleTex: CanvasTexture | null = null
export function getParticleTexture(): CanvasTexture {
  if (!particleTex) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const x = c.getContext('2d')!
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 30)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.55, 'rgba(255,255,255,0.5)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = g
    x.fillRect(0, 0, 64, 64)
    particleTex = new CanvasTexture(c)
  }
  return particleTex
}

/** Distant haze card — a soft gradient billboard that creates atmospheric depth bands. */
export function makeHazeCard(color: number, w = 90, h = 34, opacity = 0.5): Mesh {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 128
  const x = c.getContext('2d')!
  const col = new Color(color)
  const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`
  const g = x.createRadialGradient(128, 72, 6, 128, 72, 126)
  g.addColorStop(0, `rgba(${rgb},0.9)`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  x.fillStyle = g
  x.fillRect(0, 0, 256, 128)
  const tex = new CanvasTexture(c)
  const m = new Mesh(
    new PlaneGeometry(w, h),
    new MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, fog: false } as any),
  )
  m.renderOrder = -2
  return m
}

/** Drifting ground mist plane — thin animated haze hugging the floor. */
export function makeMist(size = 70, color = 0xffffff, opacity = 0.35): Mesh {
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uColor: { value: new Color(color) }, uOpacity: { value: opacity } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uColor; uniform float uOpacity;
      varying vec2 vUv;
      float n2(vec2 p) {
        return sin(p.x * 4.1 + uTime * 0.14) * sin(p.y * 3.3 - uTime * 0.11)
             + sin(p.x * 9.7 - uTime * 0.2) * sin(p.y * 7.9 + uTime * 0.16) * 0.5;
      }
      void main() {
        float n = n2(vUv * 3.0) * 0.5 + 0.5;
        float edge = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x)
                   * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
        gl_FragColor = vec4(uColor, n * edge * uOpacity);
      }`,
  })
  const m = new Mesh(new PlaneGeometry(size, size), mat)
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.35
  m.renderOrder = 2
  ;(m as any).uniforms = mat.uniforms
  return m
}

