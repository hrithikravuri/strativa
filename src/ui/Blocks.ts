import { state } from '../core/Bus'

/**
 * Scroll-ranged DOM copy blocks (Blueprint §5 — depth system / DOM welded to 3D).
 * Each block fades in inside its [a,b] scroll window with a slight parallax drift.
 */
export interface BlockDef {
  id: string
  range: [number, number]
  html: string
  className?: string
  style?: Partial<CSSStyleDeclaration>
  parallax?: number
  /** optional callback when visibility toggles */
  onToggle?: (on: boolean) => void
}

interface Entry extends BlockDef {
  el: HTMLElement
  on: boolean
}

export class Blocks {
  private entries: Entry[] = []
  constructor(private parent: HTMLElement) {}

  add(def: BlockDef): HTMLElement {
    const el = document.createElement('div')
    el.className = `block ${def.className ?? ''}`
    el.id = `blk-${def.id}`
    el.innerHTML = def.html
    Object.assign(el.style, def.style ?? {})
    this.parent.appendChild(el)
    this.entries.push({ ...def, el, on: false })
    return el
  }

  update(): void {
    const t = state.t
    for (const e of this.entries) {
      const inside = t >= e.range[0] && t <= e.range[1]
      if (inside !== e.on) {
        e.on = inside
        e.el.classList.toggle('on', inside)
        e.onToggle?.(inside)
      }
      if (inside && e.parallax) {
        const local = (t - e.range[0]) / (e.range[1] - e.range[0])
        e.el.style.setProperty('--drift', `${(local - 0.5) * -2 * e.parallax}px`)
        e.el.style.transform = `translateY(calc(${(local - 0.5) * -2 * e.parallax}px))`
      }
    }
  }
}
