import './styles/tokens.css'
import './styles/overlay.css'

import { preloadFont } from 'troika-three-text'
import { bus, state } from './core/Bus'
import { detectQuality } from './core/Quality'
import { Engine } from './core/Engine'
import { ScrollDirector } from './core/ScrollDirector'
import { SceneManager } from './core/SceneManager'
import { MoodTrack } from './core/Track'
import { Intro } from './core/Intro'
import { Loader } from './ui/Loader'
import { Hud } from './ui/Hud'
import { Blocks } from './ui/Blocks'
import { Cursor } from './ui/Cursor'
import { CHAPTERS, CONTACT } from './data/content'
import { FONT_DISPLAY, FONT_MONO } from './materials/Palette'

import { PaperStation, addPaperBlocks } from './scenes/s01_paper'
import { SearchStation, addSearchBlocks } from './scenes/s02_search'
import { SelectionStation, addSelectionBlocks } from './scenes/s03_selection'
import { BridgeStation, addBridgeBlocks } from './scenes/s04_bridge'
import { KingStation, addKingBlocks } from './scenes/s05_king'
import { DepthStation, addDepthBlocks } from './scenes/s06_depth'
import { EngineStation, addEngineBlocks } from './scenes/s07_engine'
import { AscentStation, addAscentBlocks } from './scenes/s08_ascent'
import { SpectrumStation, addSpectrumBlocks } from './scenes/s09_spectrum'
import { CascadeStation, addCascadeBlocks } from './scenes/s10_cascade'
import { DoorStation, addDoorBlocks } from './scenes/s11_door'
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

const loader = new Loader(1200)
const engine = new Engine(canvas, q)
const scroll = new ScrollDirector()
const intro = new Intro()

// the load-in IS Chapter 01: lock the page while the vortex flourish plays.
document.documentElement.classList.add('intro-lock')
scroll.lenis?.stop()

// assets ready → the vortex gathers & settles; then reveal the hero + unlock.
bus.on('loaded', () => intro.begin())
intro.onDone = () => {
  document.documentElement.classList.remove('intro-lock')
  scroll.lenis?.start()
  scroll.setFloor(0.10) // Chapter 01 was the load-in; the scroll journey starts at Chapter 02
  scroll.release(state.t) // land where the intro left us (Chapter 02, the crowd)
  engine.snapCamera()
  document.body.classList.add('loaded')
}
const scenes = new SceneManager(engine)
const mood = new MoodTrack(engine)
const blocks = new Blocks(overlay)
const cursor = new Cursor(document.body)
const hud = new Hud(document.body, (t) => scroll.scrollToT(t))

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

// ——— build the world (the brief's exact sequence) ———
const r = (i: number) => CHAPTERS[i].range

scenes.add(new PaperStation(engine, 0, r(0)))      // one sheet → the vortex
scenes.add(new SearchStation(engine, 1, r(1)))     // the crowd + the search bar
scenes.add(new SelectionStation(engine, 2, r(2)))  // the claw
scenes.add(new BridgeStation(engine, 3, r(3)))     // the walk
scenes.add(new KingStation(engine, 4, r(4)))       // the transformation
scenes.add(new DepthStation(engine, 5, r(5)))      // about — below the surface
scenes.add(new EngineStation(engine, 6, r(6)))     // process — the talent engine
scenes.add(new AscentStation(engine, 7, r(7)))     // mission & vision
scenes.add(new SpectrumStation(engine, 8, r(8)))   // services & technology
scenes.add(new CascadeStation(engine, 9, r(9)))    // industries & client success
scenes.add(new DoorStation(engine, 10, r(10)))     // careers & contact
loader.set(0.75)

addPaperBlocks(blocks)
addSearchBlocks(blocks)
addSelectionBlocks(blocks)
addBridgeBlocks(blocks)
addKingBlocks(blocks)
addDepthBlocks(blocks)
addEngineBlocks(blocks)
addAscentBlocks(blocks)
addSpectrumBlocks(blocks)
addCascadeBlocks(blocks)
addDoorBlocks(blocks)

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
    <span>ONE OPPORTUNITY · THE RIGHT ONE</span>
  </div>`
document.body.appendChild(footer)
blocks.add({
  id: 'footer-anchor',
  range: [0.985, 1.01],
  style: { display: 'none' },
  html: '',
  onToggle: (on) => footer.classList.toggle('on', on),
})

// jump links inside blocks
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest('[data-jump]') as HTMLElement | null
  if (a) {
    e.preventDefault()
    scroll.scrollToT(parseFloat(a.dataset.jump!))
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

  if (state.intro) intro.update(dt)
  else scroll.update(now, dt)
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
    intro,
    /** skip the autoplay intro (visual tests need a deterministic, unlocked page) */
    endIntro() {
      if (!state.intro) return
      state.intro = false
      document.documentElement.classList.remove('intro-lock')
      scroll.lenis?.start()
      document.body.classList.add('loaded')
    },
    /** deterministic jump for visual tests */
    snapTo(t: number) {
      if (state.intro) this.endIntro()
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
