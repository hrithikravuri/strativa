import {
  AdditiveBlending, BufferGeometry, CanvasTexture, CapsuleGeometry, Color, DoubleSide,
  ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  Path, PlaneGeometry, SRGBColorSpace, ShaderMaterial, ShadowMaterial, Shape, SphereGeometry,
  TorusGeometry, UniformsLib, UniformsUtils, Vector4,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Text } from 'troika-three-text'

/* ————— Palette — CARBON & SODIUM —————
 * Seven values. Sodium is a LIGHT, never a fill; bone is warm on purpose (#f5f1e8, never
 * #ffffff); there is no second hue anywhere before the prism chapter — emphasis is carried
 * by brightness and weight alone.
 *
 * The legacy keys (porcelain/paper/ink/abyss/indigo/violet/signal/spectrum) are kept because
 * every scene imports them; they are RE-POINTED at the new values rather than renamed.
 * Prefer the named carbon keys in new code. */
export const C = {
  /* — the seven — */
  carbon: 0x0a0a0b,   // the world. true neutral black
  ash:    0x141416,   // panels, cards, near-ground surfaces
  slate:  0x1d1d20,   // borders, seams, inert structure
  bone:   0xf5f1e8,   // the figures and the type. warm off-white
  smoke:  0x78736a,   // secondary type, labels, de-emphasised text
  sodium: 0xff5a00,   // THE ONE RIGHT PERSON. the only hue in the site
  ember:  0x7a1e00,   // glow falloff, tails, inactive heat

  /* — legacy keys, re-pointed — */
  porcelain: 0xf5f1e8, // → bone (the lit figure/prop albedo)
  paper:     0xf5f1e8, // → bone (never #ffffff — a pure white page reads as a cut-out)
  ink:       0xf5f1e8, // → bone. the world inverted: type is the light now, not the dark
  abyss:     0x0a0a0b, // → carbon
  indigo:    0x1d1d20, // → slate. it was structure (grid seams, plinth trim), so it stays structure
  violet:    0x78736a, // → smoke. de-emphasised light: haze, dim seams, secondary labels
  signal:    0xff5a00, // → sodium. this one genuinely marked "found / the right one"

  /* — the ONE colour release: the prism chapter's nine beams. A heat ramp that runs out of
       the sodium and cools, and never touches violet. Do not use before s09_spectrum. — */
  spectrum: [0xff2e00, 0xff5a00, 0xff8a00, 0xffb800, 0xffe14b, 0xa8d94a, 0x3fc4a0, 0x2a9ad6, 0x2b5fb8],
}

/** Alias for C.spectrum — the rule-4 heat ramp, named for what it is. */
export const HEAT = C.spectrum

export const FONT_DISPLAY = '/fonts/ArchivoBlack.ttf'
export const FONT_MONO = '/fonts/SpaceGrotesk.ttf'

/* ————— Shared materials —————
 * These are lit by the Engine's key light + a bright procedural room environment. In a WHITE
 * world you want the env doing most of the work; in a CARBON world that same env is what
 * washes everything out to a grey soup. So: env contribution is pulled well down, roughness
 * up, and the albedo goes warm-bone so what light does land reads as LIT rather than as a
 * pale surface sitting on black. Shadow sides are allowed to fall all the way to carbon. */
export const porcelain = (opts: Partial<{ color: number; roughness: number }> = {}) =>
  new MeshPhysicalMaterial({
    color: opts.color ?? C.bone,
    roughness: opts.roughness ?? 0.52,
    metalness: 0.0,
    // a mirror clearcoat on black just smears the room env across the form and reads as
    // wet plastic — keep a hint of sheen and let the key light define the silhouette
    clearcoat: 0.30,
    clearcoatRoughness: 0.40,
    envMapIntensity: 0.42,
  })

/** Metal against black: dark body, sharp specular. A 1.5× env mirror would read as white. */
export const chrome = () =>
  new MeshStandardMaterial({ color: 0xa39d93, roughness: 0.26, metalness: 1.0, envMapIntensity: 0.7 })

/** Inert structural solid — trim, seams, dead weight. (Was near-black ink on a white world;
 *  it is still the dark material, it just no longer has C.ink to point at.) */
export const inkMat = () =>
  new MeshStandardMaterial({ color: C.slate, roughness: 0.62, metalness: 0.1, envMapIntensity: 0.4 })

/** Neutral smoked glass — panes, shafts, echo volumes. No hue: it reads by brightness only. */
export const glass = (opacity = 0.4) =>
  new MeshPhysicalMaterial({
    color: 0x8f8a80, roughness: 0.07, metalness: 0, transparent: true, opacity,
    envMapIntensity: 0.55, clearcoat: 0.45, side: DoubleSide, depthWrite: false,
  })

/** @deprecated legacy name — kept because five scenes import it. Use `glass()`. */
export const violetGlass = glass

/** Emissive ember→sodium gradient w/ fresnel — the glowing heroes (king, bergs, beacons). */
export function gradientGlowMaterial(bottom = C.ember, top = C.sodium, intensity = 1.0, useFog = true): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uBottom: { value: new Color(bottom) },
      uTop: { value: new Color(top) },
      uIntensity: { value: intensity },
      uMinY: { value: 0 },
      uMaxY: { value: 1 },
      uSwing: { value: 0 },
      ...UniformsUtils.clone(UniformsLib.fog),
    },
    vertexShader: /* glsl */ `
      uniform float uSwing;
      varying vec3 vWPos; varying vec3 vNormalW; varying vec3 vViewDir;
      #include <fog_pars_vertex>
      void main() {
        vec3 pos = position;
        
        // Advanced jelly-animation: bend the legs of the solid 3D print so it can walk!
        if (abs(uSwing) > 0.001 && pos.y < 0.5) {
            // Only affect the lower body. 0 at hips (0.45), 1 at feet (0.0)
            float isLower = 1.0 - smoothstep(0.3, 0.45, pos.y);
            
            // Left leg vs right leg
            float side = sign(pos.x);
            
            // Calculate rigid rotation angle for the feet, soft blend for the thighs
            float angle = side * uSwing * 0.5 * isLower;
            
            // Pivot around the hips (Y=0.45)
            float dy = pos.y - 0.45;
            float dz = pos.z;
            float cy = cos(angle);
            float sy = sin(angle);
            
            pos.y = 0.45 + (dy * cy - dz * sy);
            pos.z = dy * sy + dz * cy;
        }
        
        vec4 wp = modelMatrix * vec4(pos, 1.0);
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

/** ————— The Right One (LEGACY — superseded by sodiumFigureMaterial) —————
 *  Duotone figure shading: a cold cyan key, a periwinkle body ramp and a blush rim along
 *  the silhouette. Same uniform set and the same leg-swing vertex rig as gradientGlowMaterial,
 *  so the Protagonist's existing uMinY/uMaxY/uIntensity/uSwing writes keep working.
 *  Retained (exported, unused) for reference — its lavender duotone is a second hue and
 *  cannot ship in the carbon direction. */
export function duotoneFigureMaterial(intensity = 1.0, useFog = true): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uShadow: { value: new Color(0x3b2f8f) },   // the turned-away side
      uMid:    { value: new Color(0x7b7fd0) },   // the body
      uHigh:   { value: new Color(0xa8d4f5) },   // where the cold key lands
      uRim:    { value: new Color(0xff8ab6) },   // the warm counter-rim
      uIntensity: { value: intensity },
      uMinY: { value: 0 },
      uMaxY: { value: 1 },
      uSwing: { value: 0 },
      ...UniformsUtils.clone(UniformsLib.fog),
    },
    vertexShader: /* glsl */ `
      uniform float uSwing;
      varying vec3 vWPos; varying vec3 vNormalW; varying vec3 vViewDir;
      #include <fog_pars_vertex>
      void main() {
        vec3 pos = position;
        // same jelly leg-bend rig as the gradient material, so the walk still works
        if (abs(uSwing) > 0.001 && pos.y < 0.5) {
            float isLower = 1.0 - smoothstep(0.3, 0.45, pos.y);
            float side = sign(pos.x);
            float angle = side * uSwing * 0.5 * isLower;
            float dy = pos.y - 0.45;
            float dz = pos.z;
            float cy = cos(angle);
            float sy = sin(angle);
            pos.y = 0.45 + (dy * cy - dz * sy);
            pos.z = dy * sy + dz * cy;
        }
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uShadow; uniform vec3 uMid; uniform vec3 uHigh; uniform vec3 uRim;
      uniform float uIntensity; uniform float uMinY; uniform float uMaxY;
      varying vec3 vWPos; varying vec3 vNormalW; varying vec3 vViewDir;
      #include <fog_pars_fragment>
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(vec3(0.55, 0.72, 0.62));   // cold key, upper-right-front

        // wrapped lambert — the shadow side stays readable instead of going black
        float ndl = dot(N, L) * 0.5 + 0.5;

        // slight head-to-toe lift, so it still reads as one figure like the old glow did
        float h = clamp((vWPos.y - uMinY) / max(uMaxY - uMinY, 0.001), 0.0, 1.0);
        ndl = clamp(ndl + h * 0.10, 0.0, 1.0);

        // The body must stay solidly periwinkle: the shadow->mid ramp gets most of the
        // range and the icy stop is reserved for the last sliver, or the figure washes out.
        vec3 col = mix(uShadow, uMid, smoothstep(0.0, 0.58, ndl));
        col = mix(col, uHigh, smoothstep(0.80, 1.0, ndl));

        // tight cyan specular — the lit shoulder and cheekbone
        vec3 H = normalize(L + V);
        col += vec3(0.86, 0.95, 1.0) * pow(max(dot(N, H), 0.0), 44.0) * 1.15;

        // blush rim on the silhouette, strongest away from the key
        float fres = pow(1.0 - abs(dot(N, V)), 2.6);
        float rimMask = fres * (1.0 - smoothstep(0.30, 0.85, ndl));
        col = mix(col, uRim, clamp(rimMask * 1.5, 0.0, 1.0) * 0.85);

        gl_FragColor = vec4(col * uIntensity, 1.0);
        #include <fog_fragment>
      }`,
    fog: useFog,
  })
}

/** ————— The Right One, in carbon —————
 *  The protagonist is the one that BURNS: an emissive figure whose shadow side is banked
 *  coal, whose body sits on sodium, whose lit core runs up into molten amber, and whose
 *  silhouette flares brighter than any of it so it blooms against the black.
 *
 *  Drop-in for duotoneFigureMaterial: identical uniform NAMES (uMinY / uMaxY / uIntensity /
 *  uSwing) and the identical leg-swing vertex rig, so Protagonist.walk()/syncGradient()/
 *  setIntensity() keep working untouched.
 *
 *  Colour-space note (fact A/B): this is a scene material, so it is rendered into the
 *  composer's HalfFloat target in LINEAR working space with tone mapping disabled. The stops
 *  are therefore built with `new Color(hex)` — three converts sRGB→linear for us — and then
 *  scaled ABOVE 1.0 on purpose. Those >1 values are real HDR headroom: they survive the
 *  float buffer, they are what crosses the bloom threshold (luminance 0.82), and they are
 *  what keeps the figure from resolving into a flat orange blob when it clips. */
export function sodiumFigureMaterial(intensity = 1.0, useFog = true): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      // banked coal — the turned-away side. Dark enough to sit in carbon, never black.
      uCoal:   { value: new Color(C.ember).multiplyScalar(0.30) },
      // ember — the falloff between shadow and body
      uEmber:  { value: new Color(C.ember) },
      // sodium — the body. THE hue.
      uSodium: { value: new Color(C.sodium) },
      // molten core, where the key lands: sodium driven up the heat ramp toward amber.
      // It carries a little blue ON PURPOSE — scenes push uIntensity to ~1.8 (the king
      // morph), and a stop with b=0 clips to acid chartreuse instead of going white-hot.
      uHot:    { value: new Color(0xff8a2a).multiplyScalar(2.35) },
      // the flare along the silhouette — hotter than the body so it crosses the bloom
      // threshold (luminance 0.82), but held saturated so the edge stays unmistakably sodium
      uRim:    { value: new Color(0xff7a1e).multiplyScalar(2.05) },
      uIntensity: { value: intensity },
      uMinY: { value: 0 },
      uMaxY: { value: 1 },
      uSwing: { value: 0 },
      ...UniformsUtils.clone(UniformsLib.fog),
    },
    vertexShader: /* glsl */ `
      uniform float uSwing;
      varying vec3 vWPos; varying vec3 vNormalW; varying vec3 vViewDir;
      #include <fog_pars_vertex>
      void main() {
        vec3 pos = position;
        // same jelly leg-bend rig as the gradient material, so the walk still works
        if (abs(uSwing) > 0.001 && pos.y < 0.5) {
            float isLower = 1.0 - smoothstep(0.3, 0.45, pos.y);
            float side = sign(pos.x);
            float angle = side * uSwing * 0.5 * isLower;
            float dy = pos.y - 0.45;
            float dz = pos.z;
            float cy = cos(angle);
            float sy = sin(angle);
            pos.y = 0.45 + (dy * cy - dz * sy);
            pos.z = dy * sy + dz * cy;
        }
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uCoal; uniform vec3 uEmber; uniform vec3 uSodium; uniform vec3 uHot; uniform vec3 uRim;
      uniform float uIntensity; uniform float uMinY; uniform float uMaxY;
      varying vec3 vWPos; varying vec3 vNormalW; varying vec3 vViewDir;
      #include <fog_pars_fragment>
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(vec3(0.42, 0.78, 0.55));   // the key, upper-right-front

        // wrapped lambert — this is an emitter, not a lit solid, so the dark side still glows
        float ndl = dot(N, L) * 0.5 + 0.5;

        // head-to-toe lift: the figure burns hottest through the chest and head and cools
        // into the feet, which grounds it in the carbon instead of hovering
        float h = clamp((vWPos.y - uMinY) / max(uMaxY - uMinY, 0.001), 0.0, 1.0);
        float heat = clamp(ndl * 0.86 + h * 0.24 - 0.06, 0.0, 1.0);

        // four-stop heat ramp. Most of the range lives in coal→ember→sodium so the figure
        // keeps real modelling; the molten stop is reserved for the last third, or the
        // whole thing flattens into one orange silhouette.
        vec3 col = mix(uCoal, uEmber, smoothstep(0.00, 0.30, heat));
        col = mix(col, uSodium, smoothstep(0.26, 0.68, heat));
        col = mix(col, uHot, smoothstep(0.72, 1.00, heat));

        // tight molten specular — the lit shoulder and cheekbone catching their own light
        vec3 H = normalize(L + V);
        col += uHot * pow(max(dot(N, H), 0.0), 46.0) * 0.6;

        // fresnel flare on the silhouette. Additive, and hotter than anything in the body,
        // so the edge is what crosses the bloom threshold and halos into the black.
        float fres = pow(1.0 - abs(dot(N, V)), 2.4);
        col += uRim * fres * 0.55;
        // and again, doubled where the rim turns away from the key — the backlit edge
        col += uRim * fres * (1.0 - ndl) * 0.9;

        gl_FragColor = vec4(col * uIntensity, 1.0);
        #include <fog_fragment>
      }`,
    fog: useFog,
  })
}

/* ————— The floor shader (shared across stations) ————— */
export interface FloorOpts {
  base?: number
  grid?: number        // grid line intensity 0..1
  cell?: number        // cell size
  circuit?: number     // animated circuit dashes intensity
  glow?: number        // glow color — the circuit/ripple/underglow energy. Spend sodium here sparingly.
  seam?: number        // seam + checker color (defaults to a dimmed smoke)
  checker?: number     // checkerboard contrast (king board)
  dark?: boolean
}

export function makeFloor(size: number, opts: FloorOpts = {}): Mesh {
  const uniforms = {
    uBase: { value: new Color(opts.base ?? C.carbon) },
    uGlow: { value: new Color(opts.glow ?? C.smoke) },
    // seams and checker squares are LIFTED out of the carbon, never multiplied down
    uSeam: { value: new Color(opts.seam ?? C.smoke).multiplyScalar(0.55) },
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
      uniform vec3 uBase; uniform vec3 uGlow; uniform vec3 uSeam;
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

        // checker (board) — on carbon there is nothing left to darken, so the alternating
        // squares are lifted out of the black instead of multiplied down
        float ck = mod(id.x + id.y, 2.0);
        col += uSeam * 0.42 * ck * uChecker;

        // grid seams — same inversion: light structure on a black ground
        vec2 aw = fwidth(cell);
        vec2 gl3 = smoothstep(vec2(0.5) - aw * 1.6, vec2(0.5), abs(gv));
        float line = max(gl3.x, gl3.y);
        col += uSeam * line * uGrid;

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

        // radial falloff. In the white world this was a 6% vignette; in carbon it is the
        // only thing stopping the grid tiling to infinity, so the structure is allowed to
        // fall all the way back into the black toward the horizon.
        float fall = smoothstep(${(size * 0.62).toFixed(1)}, ${(size * 0.18).toFixed(1)}, length(vXZ - uSquare.xy * 0.0));
        col *= mix(0.22, 1.0, fall);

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
 * Stands on y=0, ~1.0 tall, facing +z.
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
  t.color = o.color ?? C.bone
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

/** Per-character gradient via troika colorRanges. Defaults to a smoke→bone BRIGHTNESS ramp:
 *  before the prism chapter, emphasis is carried by value and weight, never by a second hue. */
export function makeGradientText(str: string, o: TypeOpts = {}, from = C.smoke, to = C.bone): Text {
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

/** Soft radial glow — the workhorse texture for flares, stars and portal blooms.
 *
 *  COLOUR SPACE (fact A): this CanvasTexture is deliberately left untagged, so three treats
 *  its bytes as LINEAR data — an sRGB hex written here comes out far brighter and yellower
 *  than authored. The defaults below are therefore the LINEAR bytes of the palette:
 *    sodium #ff5a00 → rgb(255, 26, 0)   ·   ember #7a1e00 → rgb(50, 3, 0)
 *  White-hot core → sodium body → ember falloff to nothing. */
export function glowTexture(
  inner = 'rgba(255,196,120,1)',
  mid = 'rgba(255,26,0,0.55)',
  outer = 'rgba(50,3,0,0)',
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

/** Label pill — the floating "RIGHT SKILLS"-style chips from the reference boards.
 *  Carbon default: an ash/slate capsule with a smoke hairline and bone type. These appear in
 *  multiples, so they are structure — pass sodium only for a single, earned CTA pill.
 *  (This texture IS tagged sRGB, so plain sRGB hex is correct here.) */
export function chipTexture(label: string, from = '#1f1f22', to = '#141416'): CanvasTexture {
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
  // hairline — on carbon a filled pill has no edge without one
  x.strokeStyle = 'rgba(120,115,106,0.55)'
  x.lineWidth = 3
  x.stroke()
  x.fillStyle = 'rgba(245,241,232,0.96)'
  x.font = '600 44px Arial'
  x.textAlign = 'center'; x.textBaseline = 'middle'
  x.fillText(label, 256, 76)
  const tx = new CanvasTexture(c)
  tx.colorSpace = SRGBColorSpace
  tx.anisotropy = 4
  return tx
}

/** Dashed focus circle (additive) — the "target acquired" ring on the floor. This one marks
 *  the found/right one, so it is sodium. Untagged canvas → LINEAR bytes: rgb(255,26,0). */
export function dashedRingTexture(size = 512, color = 'rgba(255,26,0,0.92)'): CanvasTexture {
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
    new MeshBasicMaterial({ color: C.smoke, transparent: true, opacity: 0.7, fog: false } as any),
  )
  g.add(ring)
  const beadGeo = new SphereGeometry(0.1, 12, 10)
  for (let i = 0; i < beads; i++) {
    // exactly one bead is lit — the rest are dead weight on the wire
    const col = i === 0 ? C.sodium : [C.smoke, C.bone, C.slate][i % 3]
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

/** Résumé sheet — the paper of Act I. Bone page (never #ffffff), header band, avatar, type
 *  lines. Held a touch below full bone: hundreds of these fly at once and they must not
 *  out-shout the one figure that burns. (Tagged sRGB — plain sRGB hex is correct here.) */
let cvTex: CanvasTexture | null = null
export function cvTexture(): CanvasTexture {
  if (cvTex) return cvTex
  const c = document.createElement('canvas')
  c.width = 256; c.height = 356
  const x = c.getContext('2d')!
  // page
  x.fillStyle = '#e9e4d9'
  x.fillRect(0, 0, 256, 356)
  x.strokeStyle = 'rgba(10,10,11,0.14)'
  x.lineWidth = 3
  x.strokeRect(1.5, 1.5, 253, 353)
  // header band
  x.fillStyle = 'rgba(10,10,11,0.09)'
  x.fillRect(0, 0, 256, 74)
  // avatar
  x.fillStyle = '#b3ada1'
  x.beginPath(); x.arc(42, 37, 20, 0, 7); x.fill()
  x.fillStyle = '#d6d0c4'
  x.beginPath(); x.arc(42, 30, 8, 0, 7); x.fill()
  x.beginPath(); x.arc(42, 52, 14, Math.PI, 0); x.fill()
  // name + title bars
  x.fillStyle = '#3a3733'
  x.fillRect(74, 24, 118, 9)
  x.fillStyle = 'rgba(120,115,106,0.8)'
  x.fillRect(74, 42, 74, 6)
  // body text lines
  const rnd = mulberryTex(5)
  x.fillStyle = 'rgba(10,10,11,0.24)'
  let y = 100
  for (let i = 0; i < 12; i++) {
    const w = 150 + rnd() * 76
    x.fillRect(24, y, i % 4 === 0 ? 90 : w, i % 4 === 0 ? 7 : 4.5)
    y += i % 4 === 0 ? 20 : 15
    if (i % 4 === 3) y += 8
  }
  // ——— the highlights ———
  // White paper, and the only colour on it is what someone marked as worth reading. Drawn
  // as a translucent highlighter pass UNDER nothing and over the page, so the dark rules
  // still show through it exactly like a real marker. This is where sodium belongs on a
  // CV: on the two or three lines that made this one different.
  x.globalAlpha = 0.85
  x.fillStyle = '#ff5a00'
  x.fillRect(24, 96, 132, 11)      // a highlighted headline in the experience block
  x.fillStyle = '#ff7a1f'
  x.fillRect(24, 176, 96, 9)       // a marked skill
  x.fillStyle = '#ff5a00'
  x.fillRect(24, 251, 116, 9)      // and one more, further down
  x.globalAlpha = 1

  // accent chip — now sodium, matching the marks above
  x.fillStyle = 'rgba(255,90,0,0.85)'
  if (typeof (x as any).roundRect === 'function') {
    ;(x as any).roundRect(24, 318, 66, 18, 9); x.fill()
  } else x.fillRect(24, 318, 66, 18)
  cvTex = new CanvasTexture(c)
  cvTex.colorSpace = SRGBColorSpace
  cvTex.anisotropy = 4
  return cvTex
}

/** Circular verification seal — engine "stamps" (TECHNOLOGY VERIFIED …). Smoke by default
 *  because the stamps come in a set; pass '#ff5a00' for the single one that actually lands.
 *  (Tagged sRGB — plain sRGB hex is correct here.) */
export function badgeTexture(lines: string[], accent = '#78736a'): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const x = c.getContext('2d')!
  x.translate(256, 256)
  // outer ring
  x.strokeStyle = accent
  x.lineWidth = 10
  x.beginPath(); x.arc(0, 0, 236, 0, 7); x.stroke()
  x.lineWidth = 3
  x.beginPath(); x.arc(0, 0, 214, 0, 7); x.stroke()
  // radial ticks
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2
    x.lineWidth = i % 4 === 0 ? 4 : 2
    x.beginPath()
    x.moveTo(Math.cos(a) * 196, Math.sin(a) * 196)
    x.lineTo(Math.cos(a) * 208, Math.sin(a) * 208)
    x.stroke()
  }
  // check mark
  x.strokeStyle = '#f5f1e8'
  x.lineWidth = 16
  x.lineCap = 'round'
  x.beginPath()
  x.moveTo(-44, -58); x.lineTo(-8, -22); x.lineTo(62, -96)
  x.stroke()
  // label lines
  x.fillStyle = '#f5f1e8'
  x.textAlign = 'center'; x.textBaseline = 'middle'
  x.font = '700 44px Arial'
  lines.forEach((l, i) => x.fillText(l.toUpperCase(), 0, 42 + i * 54))
  const tx = new CanvasTexture(c)
  tx.colorSpace = SRGBColorSpace
  tx.anisotropy = 4
  return tx
}

function mulberryTex(a: number) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* ————— Atmosphere & grounding helpers ————— */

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
    // carbon, not navy. On a black floor this no longer reads as a shadow so much as an
    // occluder that eats the lifted grid seams under an object — which is the grounding.
    g.addColorStop(0, 'rgba(6,6,7,0.9)')
    g.addColorStop(0.55, 'rgba(6,6,7,0.34)')
    g.addColorStop(1, 'rgba(6,6,7,0)')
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

/** The counterpart to the contact shadow, for whatever is BURNING: a floor-flat additive
 *  pool of spilt sodium light. On carbon a shadow cannot ground an emitter — only its own
 *  spill can. Lay one under the protagonist / any hot hero and scale it with uIntensity.
 *  Additive on black, so it adds light and never lays a grey film. */
export function makeHeatPool(radius = 2, intensity = 0.55): Mesh {
  const m = new Mesh(
    new PlaneGeometry(radius * 2, radius * 2),
    new MeshBasicMaterial({
      map: glowTexture(),                 // white-hot core → sodium → ember, in linear bytes
      transparent: true, opacity: intensity, depthWrite: false,
      blending: AdditiveBlending, fog: false, toneMapped: false,
    } as any),
  )
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.02
  m.renderOrder = 2
  return m
}

/** Soft round sprite for Points materials — square GL points read as cheap.
 *  Intentionally left pure white: this is a MASK, multiplied by the PointsMaterial's own
 *  color. Tinting it here would tint every dust/particle system at once. */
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

/** Distant haze card — a soft gradient billboard that creates atmospheric depth bands.
 *
 *  Now ADDITIVE. Over a white world an alpha-blended card tinted the ground behind it; over
 *  carbon there is nothing to tint, and a grey film laid across a lit figure only kills it.
 *  Atmosphere on black has to be light that is ADDED to the air. The falloff also gets a mid
 *  stop so the card never shows a hot core against the black.
 *
 *  (The canvas is untagged, and `new Color(color)` already holds LINEAR channels, so writing
 *  col.r*255 into it and reading it back untagged round-trips correctly — leave that alone.) */
export function makeHazeCard(color: number, w = 90, h = 34, opacity = 0.5): Mesh {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 128
  const x = c.getContext('2d')!
  const col = new Color(color)
  const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`
  const g = x.createRadialGradient(128, 72, 6, 128, 72, 126)
  g.addColorStop(0, `rgba(${rgb},0.8)`)
  g.addColorStop(0.45, `rgba(${rgb},0.26)`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  x.fillStyle = g
  x.fillRect(0, 0, 256, 128)
  const tex = new CanvasTexture(c)
  const m = new Mesh(
    new PlaneGeometry(w, h),
    new MeshBasicMaterial({
      map: tex, transparent: true, opacity, depthWrite: false,
      blending: AdditiveBlending, fog: false, toneMapped: false,
    } as any),
  )
  m.renderOrder = -2
  return m
}

/** Drifting ground mist plane — thin animated haze hugging the floor. Carbon default: mist
 *  is barely lifted out of the black, a suggestion of a ground plane, not a white sheet. */
export function makeMist(size = 70, color = C.slate, opacity = 0.35): Mesh {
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
