import {
  AdditiveBlending, CanvasTexture, CapsuleGeometry, CylinderGeometry, DoubleSide, Group,
  Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, SRGBColorSpace, TorusGeometry,
} from 'three'
import { chrome, makeGlowSprite } from '../materials/Palette'

/**
 * S2 — the premium floating search bar. Frosted-glass pill, chrome magnifier
 * icon, live-typed canvas text with a blinking caret, and a volumetric scan
 * beam that sweeps the crowd below.
 *
 * setProgress(p) types the query; setFound() swaps to the MATCH FOUND state.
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
    const glass = new MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.12, metalness: 0,
      transparent: true, opacity: 0.5, clearcoat: 1, clearcoatRoughness: 0.08,
      envMapIntensity: 1.3, side: DoubleSide, depthWrite: false,
    })
    const body = new Mesh(bodyGeo, glass)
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

    // soft glow behind the pill
    this.glow = makeGlowSprite(11, 'rgba(255,255,255,0.65)', 'rgba(196,181,253,0.28)', 'rgba(139,92,246,0)')
    this.glow.position.z = -0.4
    this.group.add(this.glow)

    // ——— volumetric scan beam (apex at the bar, spreading to the floor) ———
    const beamGeo = new CylinderGeometry(0.22, 2.6, 1, 28, 1, true)
    beamGeo.translate(0, -0.5, 0) // apex at origin, extends downward; scaled to reach floor
    this.beam = new Mesh(beamGeo, new MeshBasicMaterial({
      color: 0x8b9cf6, transparent: true, opacity: 0.16, blending: AdditiveBlending,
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
    // beam breathes
    ;(this.beam.material as MeshBasicMaterial).opacity = this.found
      ? 0.30 + Math.sin(time * 3.2) * 0.06
      : 0.13 + Math.sin(time * 1.8) * 0.04
  }

  private draw(): void {
    const label = this.found ? this.foundText : this.text
    const key = (this.found ? 'F:' : 'T:') + label + (this.caretOn ? '|' : '')
    if (key === this.lastDrawn) return
    this.lastDrawn = key

    const x = this.canvas.getContext('2d')!
    x.clearRect(0, 0, 1024, 160)
    x.textBaseline = 'middle'
    if (this.found) {
      const g = x.createLinearGradient(0, 0, 620, 0)
      g.addColorStop(0, '#4f46e5')
      g.addColorStop(1, '#8b5cf6')
      x.fillStyle = g
      x.font = '700 74px "Space Grotesk", Arial'
      ;(x as any).letterSpacing = '14px'
      x.fillText(this.foundText, 18, 86)
      // check circle
      x.strokeStyle = '#8b5cf6'
      x.lineWidth = 8
      x.beginPath(); x.arc(700, 80, 44, 0, 7); x.stroke()
      x.beginPath(); x.moveTo(678, 82); x.lineTo(695, 99); x.lineTo(726, 62); x.stroke()
    } else {
      x.fillStyle = 'rgba(11,16,46,0.78)'
      x.font = '500 62px "Space Grotesk", Arial'
      ;(x as any).letterSpacing = '2px'
      x.fillText(label, 18, 86)
      if (this.caretOn) {
        const w = x.measureText(label).width
        x.fillStyle = '#4f46e5'
        x.fillRect(24 + w, 42, 5, 86)
      }
    }
    this.tex.needsUpdate = true
  }
}
