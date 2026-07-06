/** Locate the geometry with NaN positions. */
import puppeteer from 'puppeteer'
import { createServer } from 'http'
import { readFileSync, statSync } from 'fs'
import { join, extname } from 'path'

const DIST = new URL('../dist', import.meta.url).pathname
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' }
const server = createServer((req, res) => {
  let p = req.url.split('?')[0]
  if (p === '/') p = '/index.html'
  let file = join(DIST, p)
  try { statSync(file) } catch { file = join(DIST, 'index.html') }
  res.setHeader('Content-Type', MIME[extname(file)] ?? 'application/octet-stream')
  res.end(readFileSync(file))
})
await new Promise((r) => server.listen(4295, r))

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage()
await page.goto('http://localhost:4295/?debug', { waitUntil: 'networkidle0', timeout: 60000 })
await page.waitForFunction(() => !document.getElementById('loader'), { timeout: 90000 }).catch(() => {})

const bad = await page.evaluate(() => {
  const out = []
  window.__app.engine.scene.traverse((o) => {
    const g = o.geometry
    if (!g || !g.attributes?.position) return
    const arr = g.attributes.position.array
    for (let i = 0; i < arr.length; i++) {
      if (Number.isNaN(arr[i])) {
        const chain = []
        let p = o
        while (p) { chain.push(`${p.type}${p.name ? ':' + p.name : ''}@x${Math.round(p.position?.x ?? 0)}`); p = p.parent }
        out.push({ obj: o.type, geo: g.type, chain: chain.join(' < ').slice(0, 200) })
        break
      }
    }
  })
  return out
})
console.log(JSON.stringify(bad, null, 1))
await browser.close()
server.close()
