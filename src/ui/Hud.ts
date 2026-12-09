import { bus, state } from '../core/Bus'
import { BRAND, CHAPTERS } from '../data/content'
import { HEAT } from '../materials/Palette'

const S_PATH = 'M63 12 L30 12 Q18 12 18 24 L18 40 Q18 52 30 52 L58 52 Q66 52 66 58 Q66 64 58 64 L20 88 L70 88 Q82 88 82 76 L82 60 Q82 48 70 48 L42 48 Q34 48 34 42 Q34 36 42 36 L80 12 Z'

const hex = (v: number): string => `#${v.toString(16).padStart(6, '0')}`

/**
 * The mark, in the two states the story gives it.
 *
 * mono — chapters 01–08. Rule 3: no second hue before the prism, so the mark is
 * a smoke→bone BRIGHTNESS ramp, the same one `--grad` and the `.g` headline
 * spans use. It reads as lit metal rather than as a coloured badge.
 *
 * spectrum — chapter 09 fires 'spectrum' and the mark splits into the rule-4
 * heat ramp. Stops are sampled straight out of HEAT (== C.spectrum ==
 * --sp-1..--sp-9 == SERVICES[].color) so the logo can never drift away from the
 * nine beams it is supposed to be echoing.
 */
export function logoSVG(spectrum = false): string {
  const stops = spectrum
    ? [0, 2, 4, 6, 8]
        .map((i, n, a) => `<stop offset="${(n / (a.length - 1)).toFixed(2)}" stop-color="${hex(HEAT[i])}"/>`)
        .join('')
    : `<stop class="a" offset="0" stop-color="#78736a"/><stop class="b" offset="1" stop-color="#f5f1e8"/>`
  const id = spectrum ? 'sgradPoly' : 'sgradMono'
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1" class="s-mono">${stops}</linearGradient></defs><path fill="url(#${id})" d="${S_PATH}"/></svg>`
}

export class Hud {
  root: HTMLElement
  private railBtns: HTMLButtonElement[] = []
  private chapterLabel!: HTMLElement
  private brandLogo!: HTMLElement

  constructor(parent: HTMLElement, private onJump: (t: number) => void) {
    this.root = document.createElement('div')
    this.root.className = 'hud'
    this.root.innerHTML = `
      <div class="hud-top">
        <a class="brand" href="#page" aria-label="Strativa home">
          <span class="brand-logo">${logoSVG(false)}</span>
          <span>
            <div class="brand-name">${BRAND.name}</div>
            <div class="brand-sub">${BRAND.sub}</div>
          </span>
        </a>
        <div class="hud-actions">
          <button class="hud-btn audio" aria-label="Toggle sound" aria-pressed="false">
            <span class="eq"><i></i><i></i><i></i></span><span class="audio-lbl">SOUND</span>
          </button>
          <button class="hud-btn connect">LET'S CONNECT</button>
          <button class="hud-btn burger" aria-label="Open chapters" aria-expanded="false"><i></i><i></i></button>
        </div>
      </div>
      <div class="rail" role="navigation" aria-label="Chapters"></div>
      <div class="chapter-label">01 · THE PAGE</div>
      <div class="scroll-hint"><span>SCROLL TO EXPLORE</span></div>
    `
    parent.appendChild(this.root)

    this.brandLogo = this.root.querySelector('.brand-logo')!
    this.chapterLabel = this.root.querySelector('.chapter-label')!
    const rail = this.root.querySelector('.rail')!
    // Chapter 01 (the vortex) is the load-in, not a scroll section — skip it in nav
    CHAPTERS.forEach((c, i) => {
      if (i === 0) return
      const b = document.createElement('button')
      b.setAttribute('aria-label', `${c.name}`)
      b.dataset.idx = String(i)
      b.addEventListener('click', () => this.onJump(c.range[0] + 0.001))
      rail.appendChild(b)
      this.railBtns.push(b)
    })

    this.root.querySelector('.burger')!.addEventListener('click', () => bus.emit('dial', !state.dialOpen))
    this.root.querySelector('.connect')!.addEventListener('click', () => this.onJump(0.952))
    this.root.querySelector('.audio')!.addEventListener('click', () => bus.emit('audio', !state.audioOn))

    bus.on('chapter', (i: number) => this.setChapter(i))
    bus.on('spectrum', (on: boolean) => { this.brandLogo.innerHTML = logoSVG(on) })
    bus.on('darkact', (on: boolean) => this.root.classList.toggle('dark-act', on))
    bus.on('audio', (on: boolean) => {
      const btn = this.root.querySelector('.audio')!
      btn.classList.toggle('playing', on)
      btn.setAttribute('aria-pressed', String(on))
    })
    bus.on('dial', (open: boolean) => {
      const b = this.root.querySelector('.burger')!
      b.classList.toggle('open', open)
      b.setAttribute('aria-expanded', String(open))
    })
    this.setChapter(1)
  }

  private setChapter(i: number): void {
    const c = CHAPTERS[i]
    this.chapterLabel.textContent = `${c.num} · ${c.name.toUpperCase()}`
    this.railBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.idx) === i))
    // the hint invites the first scroll; it retires once past the landing chapter
    this.root.classList.toggle('hide-hint', i > 1)
  }
}
