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
  let p = req.url.split('?')[0]
  if (p === '/') p = '/index.html'
  let file = join(DIST, p)
  try { statSync(file) } catch { file = join(DIST, 'index.html') }
  res.setHeader('Content-Type', MIME[extname(file)] ?? 'application/octet-stream')
  res.end(readFileSync(file))
})
await new Promise((r) => server.listen(4292, r))

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1440,810'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 810 })
page.on('pageerror', (e) => console.log('PAGE EXCEPTION:', String(e).slice(0, 300)))
await page.goto('http://localhost:4292/?debug', { waitUntil: 'networkidle0', timeout: 60000 })
await page.waitForFunction(() => !document.getElementById('loader'), { timeout: 90000 }).catch(() => {})
await new Promise((r) => setTimeout(r, 500))

// 1 — chapter dial
await page.click('.hud-btn.burger')
await new Promise((r) => setTimeout(r, 900))
await page.screenshot({ path: join(OUT, 'ui_dial.png') })
console.log('dial open ✓')
await page.keyboard.press('Escape')
await new Promise((r) => setTimeout(r, 400))

// robust click: wait until the element is visible & hit-testable (SwiftShader is slow)
const rclick = async (sel) => {
  await page.waitForSelector(sel, { visible: true, timeout: 20000 })
  await page.waitForFunction((s) => {
    const el = document.querySelector(s)
    if (!el) return false
    const r = el.getBoundingClientRect()
    return r.width > 2 && r.x >= 0 && r.x + r.width <= innerWidth
  }, { timeout: 20000 }, sel)
  await new Promise((r) => setTimeout(r, 250))
  await page.click(sel)
}

// 2 — careers panel (opened from the chapter-10 contact block)
await page.evaluate(() => window.__app.snapTo(0.97))
await new Promise((r) => setTimeout(r, 1400))
await page.evaluate(() => window.__app.snapTo(0.97))
await rclick('#open-careers')
await page.waitForSelector('.panel.on .role-item', { visible: true, timeout: 20000 })
await page.screenshot({ path: join(OUT, 'ui_careers.png') })
console.log('careers panel ✓')

// 3 — apply flow
await rclick('.role-item')
await page.waitForSelector('#ap-name', { visible: true, timeout: 20000 })
await page.type('#ap-name', 'Test Candidate')
await page.type('#ap-email', 'test@example.com')
await rclick('#ap-next')
await rclick('#ap-next')
await page.screenshot({ path: join(OUT, 'ui_apply.png') })
await rclick('#ap-next')
await page.waitForSelector('.form-ok', { visible: true, timeout: 20000 }).catch(() => {})
const success = await page.$('.form-ok')
console.log(success ? 'apply flow ✓' : 'apply flow ✗ FAILED')
await page.keyboard.press('Escape')
await new Promise((r) => setTimeout(r, 900))

// 4 — contact submit
await page.evaluate(() => window.__app.snapTo(0.98))
await new Promise((r) => setTimeout(r, 2400))
await page.type('#cf-name', 'Jane Client')
await page.type('#cf-email', 'jane@corp.com')
await rclick('#contact-form button[type="submit"]')
await page.waitForFunction(() => !document.getElementById('contact-ok')?.hidden, { timeout: 20000 }).catch(() => {})
const ok = await page.$eval('#contact-ok', (el) => !el.hidden).catch(() => false)
await page.screenshot({ path: join(OUT, 'ui_contact.png') })
console.log(ok ? 'contact submit ✓' : 'contact submit ✗ FAILED')

await browser.close()
server.close()
console.log('interaction test done')
