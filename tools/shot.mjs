/**
 * Visual smoke test — serves dist/, scrolls to given progress points, screenshots each.
 * Usage: node tools/shot.mjs [t1 t2 ...]   (defaults to 12 checkpoints)
 */
import puppeteer from 'puppeteer'
import { createServer } from 'http'
import { readFileSync, statSync, mkdirSync } from 'fs'
import { join, extname } from 'path'

const DIST = new URL('../dist', import.meta.url).pathname
const OUT = new URL('../shots', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' }
const server = createServer((req, res) => {
  // decode %20 etc — several model files have spaces in their names and the app
  // requests them via encodeURI(), so an undecoded path misses statSync, falls
  // through to index.html, and the STL parser chokes on HTML
  let p = decodeURIComponent(req.url.split('?')[0])
  if (p === '/') p = '/index.html'
  let file = join(DIST, p)
  try { statSync(file) } catch { file = join(DIST, 'index.html') }
  res.setHeader('Content-Type', MIME[extname(file)] ?? 'application/octet-stream')
  res.end(readFileSync(file))
})
await new Promise((r) => server.listen(4199, r))

const mobile = process.argv.includes('--mobile')
const points = process.argv.slice(2).filter((a) => a !== '--mobile').map(Number)
const T = points.length ? points : [0, 0.05, 0.13, 0.22, 0.3, 0.38, 0.46, 0.55, 0.62, 0.68, 0.77, 0.87, 0.95, 0.995]

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1440,810'],
})
const page = await browser.newPage()
if (mobile) {
  await page.setViewport({ width: 390, height: 780, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148')
} else {
  await page.setViewport({ width: 1440, height: 810, deviceScaleFactor: 1 })
}
page.on('console', (m) => { if (m.type() === 'error') console.log('PAGE ERROR:', m.text().slice(0, 300)) })
page.on('pageerror', (e) => console.log('PAGE EXCEPTION:', String(e).slice(0, 500)))

await page.goto('http://localhost:4199/?debug', { waitUntil: 'networkidle0', timeout: 60000 })
// wait for loader to finish
await page.waitForFunction(() => !document.getElementById('loader'), { timeout: 90000 }).catch(() => console.log('loader still present'))
await new Promise((r) => setTimeout(r, 800))

for (const t of T) {
  await page.evaluate((tt) => {
    // deterministic snap exposed by ?debug
    // @ts-ignore
    if (window.__app) window.__app.snapTo(tt)
    else window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * tt)
  }, t)
  // let a few frames render
  await new Promise((r) => setTimeout(r, 3200))
  const name = `${mobile ? 'm' : 't'}${String(Math.round(t * 1000)).padStart(4, '0')}.png`
  await page.screenshot({ path: join(OUT, name) })
  console.log('shot', name)
}
await browser.close()
server.close()
console.log('done →', OUT)
