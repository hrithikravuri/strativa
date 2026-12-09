/** Interaction smoke test: chapter dial, careers panel, apply flow, contact submit. */
import puppeteer from 'puppeteer'
import { createServer } from 'http'
import { readFileSync, statSync, mkdirSync } from 'fs'
import { join, extname } from 'path'

const DIST = new URL('../dist', import.meta.url).pathname
const OUT = new URL('../shots', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' }
const server = createServer((req, res) => {
  // decode %20 etc — see the same note in shot.mjs
  let p = decodeURIComponent(req.url.split('?')[0])
  if (p === '/') p = '/index.html'
  let file = join(DIST, p)
  try { statSync(file) } catch { file = join(DIST, 'index.html') }
  res.setHeader('Content-Type', MIME[extname(file)] ?? 'application/octet-stream')
  res.end(readFileSync(file))
})
await new Promise((r) => server.listen(4198, r))

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1440,810'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 810 })
page.on('pageerror', (e) => console.log('PAGE EXCEPTION:', String(e).slice(0, 300)))
await page.goto('http://localhost:4198/?debug', { waitUntil: 'networkidle0', timeout: 60000 })
await page.waitForFunction(() => !document.getElementById('loader'), { timeout: 90000 }).catch(() => {})
await new Promise((r) => setTimeout(r, 500))

// 1 — chapter dial
await page.click('.hud-btn.burger')
await new Promise((r) => setTimeout(r, 900))
await page.screenshot({ path: join(OUT, 'ui_dial.png') })
console.log('dial open ✓')
await page.keyboard.press('Escape')
await new Promise((r) => setTimeout(r, 400))

// 2 — door careers panel
await page.evaluate(() => window.__app.snapTo(0.945))
await new Promise((r) => setTimeout(r, 1600))
await page.click('[data-panel="careers"]')
await new Promise((r) => setTimeout(r, 2200))
await page.screenshot({ path: join(OUT, 'ui_careers.png') })
console.log('careers panel ✓')

// 3 — apply flow
await page.click('.role-item')
await new Promise((r) => setTimeout(r, 500))
await page.type('#ap-name', 'Test Candidate')
await page.type('#ap-email', 'test@example.com')
await page.click('#ap-next')
await new Promise((r) => setTimeout(r, 400))
await page.click('#ap-next')
await new Promise((r) => setTimeout(r, 400))
await page.screenshot({ path: join(OUT, 'ui_apply.png') })
await page.click('#ap-next')
await new Promise((r) => setTimeout(r, 500))
const success = await page.$('.form-ok')
console.log(success ? 'apply flow ✓' : 'apply flow ✗ FAILED')
await page.keyboard.press('Escape')

// 4 — contact submit
await page.evaluate(() => window.__app.snapTo(0.98))
await page.waitForFunction(() => document.getElementById('blk-contact')?.classList.contains('on'), { timeout: 30000 })
await new Promise((r) => setTimeout(r, 1200))
// slow-renderer-proof typing: verify the value stuck, retry if events dropped
async function typeSure(sel, text) {
  for (let i = 0; i < 4; i++) {
    await page.click(sel).catch(() => {})
    await page.type(sel, text, { delay: 20 })
    const v = await page.$eval(sel, (el) => el.value)
    if (v === text) return
    await page.$eval(sel, (el) => { el.value = '' })
    await new Promise((r) => setTimeout(r, 800))
  }
  console.log('typeSure gave up on', sel)
}
await typeSure('#cf-name', 'Jane Client')
await typeSure('#cf-email', 'jane@corp.com')
await page.click('#contact-form button[type="submit"]')
await new Promise((r) => setTimeout(r, 2200))
const dbg = await page.evaluate(() => ({
  name: document.getElementById('cf-name')?.value,
  email: document.getElementById('cf-email')?.value,
  wired: !!document.getElementById('contact-form')?._wired,
  formHidden: document.getElementById('contact-form')?.hidden,
  okHidden: document.getElementById('contact-ok')?.hidden,
  active: document.activeElement?.id,
}))
console.log('DBG', JSON.stringify(dbg))
const ok = await page.$eval('#contact-ok', (el) => !el.hidden).catch(() => false)
await page.screenshot({ path: join(OUT, 'ui_contact.png') })
console.log(ok ? 'contact submit ✓' : 'contact submit ✗ FAILED')

await browser.close()
server.close()
console.log('interaction test done')
