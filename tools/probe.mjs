/** Scene-graph probe — identifies mystery objects at given scroll positions. */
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
await new Promise((r) => server.listen(4276, r))

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1440,810'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 810 })
await page.goto('http://localhost:4276/?debug', { waitUntil: 'networkidle0', timeout: 60000 })
await page.waitForFunction(() => !document.getElementById('loader'), { timeout: 90000 }).catch(() => {})
await new Promise((r) => setTimeout(r, 600))

// —— probe 1: at t=0.04, find every torus mesh and its screen footprint ——
const tori = await page.evaluate(() => {
  // @ts-ignore
  const app = window.__app
  app.snapTo(0.04)
  return new Promise((res) => setTimeout(() => {
    const cam = app.engine.camera
    const out = []
    app.engine.scene.traverse((o) => {
      if (!o.visible || !o.parent?.visible) return
      if (o.isMesh && o.geometry && /Torus/.test(o.geometry.type)) {
        const p = o.getWorldPosition(o.position.clone())
        const d = p.distanceTo(cam.position)
        const r = (o.geometry.parameters.radius || 0) * o.getWorldScale(o.position.clone()).x
        out.push({
          radius: +o.geometry.parameters.radius.toFixed(2),
          tube: +o.geometry.parameters.tube.toFixed(3),
          worldR: +r.toFixed(2),
          pos: p.toArray().map((v) => +v.toFixed(1)),
          dist: +d.toFixed(1),
          angularR: +((r / d) * 57.3).toFixed(1),
          color: o.material.color ? '#' + o.material.color.getHexString() : '?',
          opacity: o.material.opacity,
        })
      }
    })
    res(out.sort((a, b) => b.angularR - a.angularR).slice(0, 8))
  }, 900))
})
console.log('=== TORI at t=0.04 (sorted by screen size) ===')
console.log(JSON.stringify(tori))

// —— probe 2: at t=0.66, dump the biggest screen-space meshes near the camera ——
const big = await page.evaluate(() => {
  // @ts-ignore
  const app = window.__app
  app.snapTo(0.66)
  return new Promise((res) => setTimeout(() => {
    const cam = app.engine.camera
    const out = []
    app.engine.scene.traverse((o) => {
      if (!o.visible || !o.isMesh || !o.geometry) return
      const p = o.getWorldPosition(o.position.clone())
      const d = p.distanceTo(cam.position)
      if (d > 40) return
      const s = o.getWorldScale(o.position.clone()).x
      const size = (o.geometry.boundingSphere ? o.geometry.boundingSphere.radius : 1) * s
      out.push({
        geo: o.geometry.type,
        mat: o.material.type,
        color: o.material.color ? '#' + o.material.color.getHexString() : '?',
        pos: p.toArray().map((v) => +v.toFixed(1)),
        dist: +d.toFixed(1),
        scale: +s.toFixed(2),
        angular: +((size / d) * 57.3).toFixed(1),
        op: o.material.opacity,
      })
    })
    res(out.sort((a, b) => b.angular - a.angular).slice(0, 14))
  }, 900))
})
console.log('=== BIGGEST meshes at t=0.66 ===')
console.log(JSON.stringify(big))

await browser.close()
server.close()
