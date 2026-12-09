/** Hide-and-shoot bisection for the two mystery objects. */
import puppeteer from 'puppeteer'
import { createServer } from 'http'
import { readFileSync, statSync, mkdirSync } from 'fs'
import { join, extname } from 'path'

const DIST = new URL('../dist', import.meta.url).pathname
const OUT = new URL('../shots/bisect', import.meta.url).pathname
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
await new Promise((r) => server.listen(4276, r))

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1440,810'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 810 })
page.on('pageerror', (e) => console.log('PAGE EXC:', String(e).slice(0, 200)))
await page.goto('http://localhost:4276/?debug', { waitUntil: 'networkidle0', timeout: 60000 })
await page.waitForFunction(() => !document.getElementById('loader'), { timeout: 90000 }).catch(() => {})
await new Promise((r) => setTimeout(r, 600))

async function snapAndShoot(t, name, hideFn) {
  await page.evaluate((tt, fnSrc) => {
    // @ts-ignore
    const app = window.__app
    app.snapTo(tt)
    if (fnSrc) new Function('app', fnSrc)(app)
  }, t, hideFn || '')
  await new Promise((r) => setTimeout(r, 1100))
  await page.screenshot({ path: join(OUT, name) })
  console.log('shot', name)
}

// t=0.66 bisect
await snapAndShoot(0.66, 'b0-base.png')
await snapAndShoot(0.66, 'b1-no-glasscells.png', `
  app.engine.scene.traverse(o => {
    if (o.isMesh && o.material?.transparent && o.material.type === 'MeshPhysicalMaterial') o.visible = false
  })`)
await snapAndShoot(0.66, 'b2-no-texts.png', `
  app.engine.scene.traverse(o => {
    if (o.isMesh && o.geometry?.type === 'InstancedBufferGeometry') o.visible = false
  })`)
await snapAndShoot(0.66, 'b3-no-cube.png', `
  app.engine.scene.traverse(o => {
    if (o.isMesh && o.geometry?.type === 'BoxGeometry') o.visible = false
  })`)

await browser.close()
server.close()
