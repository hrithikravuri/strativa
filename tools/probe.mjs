/** Probe DOM block visibility at checkpoints. */
import puppeteer from 'puppeteer'
import { createServer } from 'http'
import { readFileSync, statSync } from 'fs'
import { join, extname } from 'path'

const DIST = '/root/strativa/dist'
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' }
const server = createServer((req, res) => {
  let p = req.url.split('?')[0]
  if (p === '/') p = '/index.html'
  let file = join(DIST, p)
  try { statSync(file) } catch { file = join(DIST, 'index.html') }
  res.setHeader('Content-Type', MIME[extname(file)] ?? 'application/octet-stream')
  res.end(readFileSync(file))
})
await new Promise((r) => server.listen(4197, r))

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1440,810'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 810 })
page.on('pageerror', (e) => console.log('PAGE EXCEPTION:', String(e).slice(0, 300)))
await page.goto('http://localhost:4197/?debug', { waitUntil: 'networkidle0', timeout: 60000 })
await page.waitForFunction(() => !document.getElementById('loader'), { timeout: 90000 }).catch(() => {})

for (const t of [0.87, 0.93, 0.97, 0.995]) {
  await page.evaluate((tt) => window.__app.snapTo(tt), t)
  await new Promise((r) => setTimeout(r, 1200))
  const info = await page.evaluate(() => {
    const out = { t: window.__app.state.t, blocks: [], footer: null }
    document.querySelectorAll('.block').forEach((el) => {
      const cs = getComputedStyle(el)
      const r = el.getBoundingClientRect()
      if (el.classList.contains('on') || cs.opacity !== '0')
        out.blocks.push({ id: el.id, on: el.classList.contains('on'), opacity: cs.opacity, vis: cs.visibility, rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } })
    })
    const f = document.querySelector('.footer')
    if (f) out.footer = { on: f.classList.contains('on'), opacity: getComputedStyle(f).opacity }
    return out
  })
  console.log(JSON.stringify(info))
}
await browser.close()
server.close()
