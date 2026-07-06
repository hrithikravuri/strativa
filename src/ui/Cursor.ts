/** Custom cursor — ring + dot, states: link / drag / lens (Blueprint §5). */
export class Cursor {
  private el: HTMLElement
  private x = innerWidth / 2
  private y = innerHeight / 2
  private tx = this.x
  private ty = this.y

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div')
    this.el.className = 'cursor'
    this.el.innerHTML = `<div class="c-ring"><span class="c-label">DRAG</span></div><div class="c-dot"></div>`
    parent.appendChild(this.el)

    if (matchMedia('(hover: hover)').matches) {
      document.body.classList.add('no-native-cursor')
    }
    window.addEventListener('pointermove', (e) => { this.tx = e.clientX; this.ty = e.clientY }, { passive: true })

    document.addEventListener('pointerover', (e) => {
      const t = e.target as HTMLElement
      const interactive = t.closest('a, button, [role="button"], input, textarea, select, .role-item')
      const drag = t.closest('[data-cursor="drag"]')
      this.el.classList.toggle('mode-link', !!interactive && !drag)
      this.el.classList.toggle('mode-drag', !!drag)
      const native = t.closest('input, textarea, select')
      document.body.classList.toggle('no-native-cursor', !native && matchMedia('(hover: hover)').matches)
    })
  }

  update(dt: number): void {
    const k = 1 - Math.exp(-dt * 22)
    this.x += (this.tx - this.x) * k
    this.y += (this.ty - this.y) * k
    this.el.style.transform = `translate(${this.x}px, ${this.y}px)`
  }
}
