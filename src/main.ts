import './styles/tokens.css'
import './styles/overlay.css'

import { preloadFont } from 'troika-three-text'
import { bus, state } from './core/Bus'
import { detectQuality } from './core/Quality'
import { Engine } from './core/Engine'
import { ScrollDirector } from './core/ScrollDirector'
import { SceneManager } from './core/SceneManager'
import { MoodTrack } from './core/Track'
import { Loader } from './ui/Loader'
import { Hud } from './ui/Hud'
import { Blocks } from './ui/Blocks'
import { Cursor } from './ui/Cursor'
import { CONTACT } from './data/content'
import { FONT_DISPLAY, FONT_MONO } from './materials/Palette'

import { DiscoveryStation, addDiscoveryBlocks } from './scenes/ch1_discovery'
import { ClarityStation, addClarityBlocks } from './scenes/ch2_clarity'
import { AlignmentStation, addAlignmentBlocks } from './scenes/ch34_alignment'
import { CompletionStation, addCompletionBlocks } from './scenes/ch567_completion'
import { SpectrumStation, addSpectrumBlocks } from './scenes/ch8910_spectrum'
import { Dial } from './ui/Dial'
import { Panels } from './ui/Panels'
import { AudioEngine } from './ui/Audio'
import { renderSeo } from './ui/Seo'

// surface any boot failure on the loader instead of freezing silently
window.addEventListener('error', (e) => {
  const tag = document.querySelector('.loader-tag')
  if (tag && !state.loaded) tag.textContent = `BOOT ERROR — ${String(e.message).slice(0, 80)}`
})

state.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

const q = detectQuality()
const canvas = document.getElementById('gl') as HTMLCanvasElement
const overlay = document.getElementById('overlay')!

const loader = new Loader(1600)
const engine = new Engine(canvas, q)
const scroll = new ScrollDirector()
const scenes = new SceneManager(engine)
const mood = new MoodTrack(engine)
const blocks = new Blocks(overlay)
const cursor = new Cursor(document.body)
const hud = new Hud(document.body, (t) => scroll.scrollToT(t))
void hud

// ——— font preload gates ———
let fontsReady = 0
preloadFont({ font: FONT_DISPLAY, characters: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,'’·—+%&✓→" }, () => {
  fontsReady += 0.5
  loader.set(0.2 + fontsReady * 0.3)
})
preloadFont({ font: FONT_MONO, characters: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,·—+% " }, () => {
  fontsReady += 0.5
  loader.set(0.2 + fontsReady * 0.3)
})

// ——— build the world — one story, five stations, ten chapters ———
// telescope → magnifier → compass→key→door → puzzle→blocks→cube → prism→domino→logo
scenes.add(new DiscoveryStation(engine, 0, [0.0, 0.115]))
scenes.add(new ClarityStation(engine, 1, [0.115, 0.20]))
scenes.add(new AlignmentStation(engine, 2, [0.20, 0.40]))
scenes.add(new CompletionStation(engine, 3, [0.40, 0.70]))
scenes.add(new SpectrumStation(engine, 4, [0.70, 1.0]))
loader.set(0.75)

addDiscoveryBlocks(blocks)
addClarityBlocks(blocks)
addAlignmentBlocks(blocks)
addCompletionBlocks(blocks)
addSpectrumBlocks(blocks)

// ——— global UI ———
new Dial(document.body, engine, (t) => scroll.scrollToT(t))
new Panels(document.body)
new AudioEngine()
renderSeo(document.getElementById('seo-root')!)

// footer (end of story)
const footer = document.createElement('footer')
footer.className = 'footer'
footer.innerHTML = `
  <div class="f-col">
    <span>© ${new Date().getFullYear()} STRATIVA TECH SOLUTIONS PVT LTD</span>
    <span>${CONTACT.address}</span>
  </div>
  <div class="f-col" style="text-align:right">
    <a href="mailto:${CONTACT.email}">${CONTACT.email}</a>
    <span>${CONTACT.phone}</span>
    <span>FROM UNCERTAINTY · TO CERTAINTY</span>
  </div>`
document.body.appendChild(footer)
blocks.add({
  id: 'footer-anchor',
  range: [0.985, 1.01],
  style: { display: 'none' },
  html: '',
  onToggle: (on) => footer.classList.toggle('on', on),
})

// jump links + panel triggers inside blocks
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest('[data-jump]') as HTMLElement | null
  if (a) {
    e.preventDefault()
    scroll.scrollToT(parseFloat(a.dataset.jump!))
    return
  }
  const p = (e.target as HTMLElement).closest('[data-panel]') as HTMLElement | null
  if (p) {
    e.preventDefault()
    bus.emit('panel', p.dataset.panel)
  }
})

// ——— main loop ———
let last = performance.now()
let firstFrame = true

function frame(now: number): void {
  const dtMs = Math.min(50, now - last)
  const dt = dtMs / 1000
  last = now
  const time = now / 1000

  scroll.update(now, dt)
  mood.update()
  scenes.update(dt, time)
  engine.updateCamera(dt)
  blocks.update()
  cursor.update(dt)
  loader.update(dt)
  engine.render(dtMs)

  if (firstFrame) {
    firstFrame = false
    engine.snapCamera()
    loader.set(1)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

// debug HUD
if (location.search.includes('debug')) {
  ;(window as any).__app = {
    state,
    engine,
    scroll,
    /** deterministic jump for visual tests */
    snapTo(t: number) {
      const limit = document.documentElement.scrollHeight - innerHeight
      scroll.lenis?.scrollTo(t * limit, { immediate: true })
      window.scrollTo(0, t * limit)
      state.tRaw = t
      state.t = t
      engine.snapCamera()
    },
  }
  const d = document.createElement('div')
  d.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:99;font:11px monospace;color:#4f46e5;background:rgba(255,255,255,.8);padding:6px 10px;border-radius:8px'
  document.body.appendChild(d)
  setInterval(() => {
    d.textContent = `t=${state.t.toFixed(3)} ch=${state.chapterIndex + 1} q=T${state.quality} calls=${engine.renderer.info.render.calls} tris=${(engine.renderer.info.render.triangles / 1000).toFixed(0)}k`
  }, 250)
}
