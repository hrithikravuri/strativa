import {
  AdditiveBlending, CanvasTexture, CapsuleGeometry, CylinderGeometry, DoubleSide, Group,
  Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, TorusGeometry,
} from 'three'
import { C, chrome, glass, makeGlowSprite } from '../materials/Palette'

/**
 * S2 — the premium floating search bar. Frosted-glass pill, chrome magnifier
 * icon, live-typed canvas text with a blinking caret, and a volumetric scan
 * beam that sweeps the crowd below.
 *
 * setProgress(p) types the query; setFound() swaps to the MATCH FOUND state.
 *
 * Carbon direction: the search bar is APPARATUS, not the person — so it spends no sodium,
 * not even on MATCH FOUND. The instrument reports the find in bone; the figure it found is
 * the only thing in the frame that burns. Everything here that used to be indigo/violet is
 * now carried by value and weight instead: smoke for the de-emphasised, bone for the live.
 *
 * The typed panel also had to INVERT. Its type was near-black navy on a bright world; on
 * carbon dark type on a dark pill is simply invisible, so the type is the light now.
 */
export class SearchBar {
  group = new Group()
  beam: Mesh
  private panel: Mesh
  private canvas: HTMLCanvasElement
  private tex: CanvasTexture
  private text = ''
  private target = 'Searching for the right person…'
  private foundText = 'MATCH FOUND'
  private found = false
  private lastDrawn = ''
  private caretOn = true
  private glow: Mesh

  constructor() {
    // ——— glass pill body ———
    const bodyGeo = new CapsuleGeometry(0.62, 7.6, 6, 24)
    bodyGeo.rotateZ(Math.PI / 2)
    // Neutral smoked glass from the shared library instead of a hand-rolled 0xffffff pane.
    // A white pill on carbon is a hole punched in the frame; a smoked one reads by its
    // specular edge. Env is pushed above the factory's 0.55 because on black the ONLY thing
    // that gives this pill a silhouette is what it catches off the rig's light cards.
    const pill = glass(0.40)
    pill.envMapIntensity = 0.9
    const body = new Mesh(bodyGeo, pill)
    this.group.add(body)

    // chrome end caps hint (thin rings at both ends)
    for (const sx of [-3.8, 3.8]) {
      const ring = new Mesh(new TorusGeometry(0.63, 0.035, 10, 40), chrome())
      ring.position.x = sx
      ring.rotation.y = Math.PI / 2
      this.group.add(ring)
    }

    // ——— chrome magnifier icon (left end) ———
    const icon = new Group()
    const lens = new Mesh(new TorusGeometry(0.21, 0.05, 10, 32), chrome())
    const handle = new Mesh(new CylinderGeometry(0.045, 0.045, 0.34, 10), chrome())
    handle.position.set(0.24, -0.26, 0)
    handle.rotation.z = Math.PI / 4
    icon.add(lens, handle)
    icon.position.set(-3.1, 0.05, 0.5)
    this.group.add(icon)

    // ——— typed text panel (double-sided, faces camera via parent billboard) ———
    this.canvas = document.createElement('canvas')
    this.canvas.width = 1024
    this.canvas.height = 160
    this.tex = new CanvasTexture(this.canvas)
    this.tex.colorSpace = SRGBColorSpace
    this.tex.anisotropy = 4
    this.panel = new Mesh(
      new PlaneGeometry(6.6, 1.03),
      new MeshBasicMaterial({ map: this.tex, transparent: true, fog: false, toneMapped: false } as any),
    )
    this.panel.position.set(0.45, 0, 0.58)
    this.group.add(this.panel)

    // Soft glow behind the pill — was a white core falling off through periwinkle into
    // violet. Now a single warm bone halo: the thing that lifts the bar off the black.
    // glowTexture's canvas is deliberately UNTAGGED, so three reads these bytes as LINEAR
    // (fact A) — these are the linear channels of bone #f5f1e8, i.e. rgb(233,224,206), NOT
    // its sRGB bytes. Writing 245,241,232 here would come out hotter and yellower than bone.
    // Core alpha cut 0.65 → 0.30: at 0.42 the halo measured 0.37 linear luma, i.e. BRIGHTER
    // than the protagonist's own body (0.29) — the instrument out-shining the person is
    // precisely the failure this direction is built to avoid. 0.30 leaves it a clear halo
    // (0.26, still over the 0.16 bloom threshold) that sits under the one that burns.
    this.glow = makeGlowSprite(11, 'rgba(233,224,206,0.30)', 'rgba(233,224,206,0.10)', 'rgba(233,224,206,0)')
    this.glow.position.z = -0.4
    this.group.add(this.glow)

    // ——— volumetric scan beam (apex at the bar, spreading to the floor) ———
    const beamGeo = new CylinderGeometry(0.22, 2.6, 1, 28, 1, true)
    beamGeo.translate(0, -0.5, 0) // apex at origin, extends downward; scaled to reach floor
    // The scan beam is LIGHT, and in this world light is bone — it was a periwinkle-blue
    // shaft, which is a second hue doing the job of a searchlight. It also stays a beam and
    // never becomes sodium: the beam is still looking, and sodium means found.
    this.beam = new Mesh(beamGeo, new MeshBasicMaterial({
      color: C.bone, transparent: true, opacity: 0.11, blending: AdditiveBlending,
      side: DoubleSide, depthWrite: false, fog: false,
    } as any))
    this.group.add(this.beam)

    this.draw()
  }

  /** typing progress 0..1 over the query string */
  setProgress(p: number): void {
    if (this.found) return
    const n = Math.round(Math.min(1, Math.max(0, p)) * this.target.length)
    this.text = this.target.slice(0, n)
  }

  setFound(on: boolean): void {
    this.found = on
  }

  update(time: number): void {
    // gentle float
    this.group.position.y += Math.sin(time * 0.9) * 0.0022
    this.group.rotation.z = Math.sin(time * 0.5) * 0.012

    const caret = Math.sin(time * 4.4) > 0
    if (caret !== this.caretOn) { this.caretOn = caret; this.lastDrawn = '' }
    this.draw()
    // Beam breathes. Opacities pulled down roughly a third from the porcelain-world values:
    // an additive shaft that was a faint wash over white is a solid cone over carbon, and it
    // would sit above the 0.16 bloom threshold for the whole sweep.
    ;(this.beam.material as MeshBasicMaterial).opacity = this.found
      ? 0.20 + Math.sin(time * 3.2) * 0.04
      : 0.09 + Math.sin(time * 1.8) * 0.03
  }

  private draw(): void {
    const label = this.found ? this.foundText : this.text
    const key = (this.found ? 'F:' : 'T:') + label + (this.caretOn ? '|' : '')
    if (key === this.lastDrawn) return
    this.lastDrawn = key

    // NOTE: this.tex IS tagged SRGBColorSpace (see the constructor), so plain sRGB palette
    // hex is correct in here — unlike the untagged glow canvas above.
    const x = this.canvas.getContext('2d')!
    x.clearRect(0, 0, 1024, 160)
    x.textBaseline = 'middle'
    if (this.found) {
      // Was an indigo→violet gradient. The find is now announced the way every other
      // emphasis in this world is announced — by VALUE: the word ramps out of smoke and
      // resolves into full bone, so it lands without borrowing a hue. The sodium at this
      // exact moment belongs to the figure standing under the beam, not to the readout.
      const g = x.createLinearGradient(0, 0, 620, 0)
      g.addColorStop(0, '#78736a')
      g.addColorStop(1, '#f5f1e8')
      x.fillStyle = g
      x.font = '700 74px "Space Grotesk", Arial'
      ;(x as any).letterSpacing = '14px'
      x.fillText(this.foundText, 18, 86)
      // check circle — bone, the brightest thing on the panel
      x.strokeStyle = '#f5f1e8'
      x.lineWidth = 8
      x.beginPath(); x.arc(700, 80, 44, 0, 7); x.stroke()
      x.beginPath(); x.moveTo(678, 82); x.lineTo(695, 99); x.lineTo(726, 62); x.stroke()
    } else {
      // Inverted: this was navy ink, which on a dark pill is invisible. Held a touch under
      // full bone so the query in progress sits below the MATCH FOUND state it resolves to.
      x.fillStyle = 'rgba(245,241,232,0.86)'
      x.font = '500 62px "Space Grotesk", Arial'
      ;(x as any).letterSpacing = '2px'
      x.fillText(label, 18, 86)
      if (this.caretOn) {
        const w = x.measureText(label).width
        // the caret is a UI tick, not a find — bone, never sodium
        x.fillStyle = '#f5f1e8'
        x.fillRect(24 + w, 42, 5, 86)
      }
    }
    this.tex.needsUpdate = true
  }
}
