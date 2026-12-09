import { bus, state } from '../core/Bus'
import { CHAPTERS } from '../data/content'
import { Engine } from '../core/Engine'

/** Chapter Dial — fullscreen warp navigation with live-captured scene thumbnails. */
export class Dial {
  private el: HTMLElement
  private thumbs: (string | null)[] = CHAPTERS.map(() => null)

  constructor(parent: HTMLElement, private engine: Engine, private onJump: (t: number) => void) {
    this.el = document.createElement('div')
    this.el.className = 'dial'
    this.el.setAttribute('role', 'dialog')
    this.el.setAttribute('aria-label', 'Chapters')
    // Chapter 01 (the vortex) is the load-in — omit it from the chapter menu
    this.el.innerHTML = `<div class="dial-list">${CHAPTERS.map((c, i) => i === 0 ? '' : `
      <button class="dial-item" data-i="${i}">
        <span class="d-num">${c.num}</span>
        <span class="d-name">${c.name}</span>
        <span class="d-thumb"></span>
      </button>`).join('')}</div>`
    parent.appendChild(this.el)

    this.el.querySelectorAll('.dial-item').forEach((b) =>
      b.addEventListener('click', () => {
        const i = parseInt((b as HTMLElement).dataset.i!, 10)
        bus.emit('dial', false)
        this.onJump(CHAPTERS[i].range[0] + 0.001)
      }))

    this.el.addEventListener('click', (e) => { if (e.target === this.el) bus.emit('dial', false) })
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.dialOpen) bus.emit('dial', false) })

    bus.on('dial', (open: boolean) => {
      state.dialOpen = open
      this.el.classList.toggle('on', open)
      if (open) this.refresh()
    })

    // capture a thumbnail when entering a chapter (throttled to once per chapter)
    bus.on('chapter', (i: number) => {
      if (this.thumbs[i]) return
      setTimeout(() => {
        try {
          this.thumbs[i] = this.engine.renderer.domElement.toDataURL('image/jpeg', 0.4)
        } catch { /* tainted canvas — keep gradient fallback */ }
      }, 600)
    })
  }

  private refresh(): void {
    this.el.querySelectorAll('.dial-item').forEach((b, i) => {
      b.classList.toggle('current', Number((b as HTMLElement).dataset.i) === state.chapterIndex)
      const th = b.querySelector('.d-thumb') as HTMLElement
      if (this.thumbs[i]) th.style.backgroundImage = `url(${this.thumbs[i]})`
    })
  }
}
