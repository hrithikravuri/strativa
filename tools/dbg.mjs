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
page.on('pageerror', (e) => console.log('EXC:', String(e).slice(0, 300)))
await page.goto('http://localhost:4198/?debug', { waitUntil: 'networkidle0', timeout: 60000 })
await new Promise((r) => setTimeout(r, 2500))
await page.evaluate(() => window.__app.snapTo(0.99))
await new Promise((r) => setTimeout(r, 1500))
const info = await page.evaluate(() => {
  const el = document.getElementById('blk-contact')
  const f = document.querySelector('.footer')
  const r = el?.getBoundingClientRect()
  return {
    exists: !!el, cls: el?.className, rect: r ? [r.x, r.y, r.width, r.height] : null,
    opacity: el ? getComputedStyle(el).opacity : null, vis: el ? getComputedStyle(el).visibility : null,
    t: window.__app.state.t, footerCls: f?.className,
    blocks: [...document.querySelectorAll('.block')].length,
  }
})
console.log(JSON.stringify(info, null, 1))
await browser.close(); server.close()
