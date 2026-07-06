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
await page.waitForFunction(() => !document.getElementById("loader"), { timeout: 90000 }).catch(() => console.log("loader stuck"))
await page.evaluate(() => window.__app.snapTo(0.98))
await new Promise((r) => setTimeout(r, 5000))
await page.click('#cf-name')
await page.keyboard.type('Jane Client', { delay: 30 })
const info = await page.evaluate(() => {
  const inp = document.getElementById('cf-name')
  const r = inp.getBoundingClientRect()
  const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
  inp.focus()
  return {
    rect: [r.x | 0, r.y | 0, r.width | 0, r.height | 0],
    hit: hit ? hit.tagName + '#' + hit.id + '.' + hit.className : null,
    pe: getComputedStyle(inp).pointerEvents,
    focused: document.activeElement === inp,
    value: inp.value,
  }
})
console.log(JSON.stringify(info))
await browser.close(); server.close()
