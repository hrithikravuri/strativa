import puppeteer from 'puppeteer'
import { createServer } from 'http'
import { readFileSync, statSync } from 'fs'
import { join, extname } from 'path'
const DIST = '/root/v4/dist'
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' }
const server = createServer((req, res) => {
  let p = req.url.split('?')[0]
  if (p === '/') p = '/index.html'
  let file = join(DIST, p)
  try { statSync(file) } catch { file = join(DIST, 'index.html') }
  res.setHeader('Content-Type', MIME[extname(file)] ?? 'application/octet-stream')
  res.end(readFileSync(file))
})
await new Promise((r) => server.listen(4198, r))
const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 810 })
await page.goto('http://localhost:4198/?debug', { waitUntil: 'networkidle0', timeout: 60000 })
await new Promise((r) => setTimeout(r, 2500))
await page.evaluate(() => window.__app.snapTo(0.99))
// sample class over 10 frames
const samples = await page.evaluate(() => new Promise((res) => {
  const el = document.getElementById('blk-contact')
  const out = []
  let n = 0
  const tick = () => {
    out.push([document.timeline.currentTime | 0, el.classList.contains('on') ? 1 : 0, getComputedStyle(el).opacity, el.getAttribute('style')?.slice(0, 80)])
    if (++n < 12) requestAnimationFrame(tick)
    else res(out)
  }
  requestAnimationFrame(tick)
}))
console.log(samples.map((s) => s.join(' | ')).join('\n'))
await browser.close(); server.close()
