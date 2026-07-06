/** Why is 3D ink type grey? Toggle post passes + inspect troika material at runtime. */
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
await new Promise((r) => server.listen(4293, r))

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1440,810'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 810 })
page.on('pageerror', (e) => console.log('PAGE EXCEPTION:', String(e).slice(0, 300)))
await page.goto('http://localhost:4293/?debug', { waitUntil: 'networkidle0', timeout: 60000 })
await page.waitForFunction(() => !document.getElementById('loader'), { timeout: 90000 }).catch(() => {})

// chapter 3 at the moment the racing camera faces the big ink type
await page.evaluate(() => window.__app.snapTo(0.3))
await new Promise((r) => setTimeout(r, 900))
await page.evaluate(() => window.__app.snapTo(0.3))
await new Promise((r) => setTimeout(r, 1600))

const info = await page.evaluate(() => {
  const app = window.__app
  const eng = app.engine
  // find a troika Text with ink color in the active station
  let mat = null
  const texts = []
  eng.scene.traverse((o) => { if (o.sync && o.font !== undefined) texts.push(o) })
  const t = texts.find((x) => x.visible && x.parent?.visible)
  if (t) {
    mat = t.material
  }
  return {
    textCount: texts.length,
    matProps: mat ? {
      type: mat.type,
      fog: mat.fog,
      toneMapped: mat.toneMapped,
      transparent: mat.transparent,
      opacity: mat.opacity,
      color: mat.color?.getHexString?.(),
      defines: Object.keys(mat.defines ?? {}),
    } : null,
    passes: eng.composer.passes.map((p) => p.constructor.name),
  }
})
console.log(JSON.stringify(info, null, 1))

// pixel test: center-left area where the ink type sits — with and without post
const px = async () => {
  const shot = await page.screenshot({ clip: { x: 300, y: 200, width: 8, height: 8 } })
  return shot.slice(0, 60).toString('hex').slice(0, 40)
}
const withPost = await page.screenshot()
await page.evaluate(() => {
  const eng = window.__app.engine
  // bypass everything except the render pass
  eng.composer.passes.forEach((p, i) => { if (i > 0) p.enabled = false })
})
await new Promise((r) => setTimeout(r, 900))
const noPost = await page.screenshot()
const { writeFileSync } = await import('fs')
writeFileSync('/root/v3/shots/probe_withpost.png', withPost)
writeFileSync('/root/v3/shots/probe_nopost.png', noPost)
console.log('wrote probe_withpost.png / probe_nopost.png')

await browser.close()
server.close()
