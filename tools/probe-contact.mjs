/** Debug the contact submit flow. */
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
await new Promise((r) => server.listen(4294, r))

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1440,810'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 810 })
page.on('pageerror', (e) => console.log('PAGE EXCEPTION:', String(e).slice(0, 300)))
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text().slice(0, 200)) })
await page.goto('http://localhost:4294/?debug', { waitUntil: 'networkidle0', timeout: 60000 })
await page.waitForFunction(() => !document.getElementById('loader'), { timeout: 90000 }).catch(() => {})

await page.evaluate(() => window.__app.snapTo(0.98))
await new Promise((r) => setTimeout(r, 2600))

const pre = await page.evaluate(() => {
  const blk = document.getElementById('blk-contact')
  const form = document.getElementById('contact-form')
  const btn = document.querySelector('#contact-form button[type="submit"]')
  const r = btn?.getBoundingClientRect()
  const el = r ? document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) : null
  return {
    blockOn: blk?.classList.contains('on'),
    wired: form && form._wired === true,
    formHidden: form?.hidden,
    btnRect: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null,
    elementAtBtn: el ? `${el.tagName}.${el.className}`.slice(0, 60) : null,
  }
})
console.log('PRE:', JSON.stringify(pre))

await page.type('#cf-name', 'Jane Client')
await page.type('#cf-email', 'jane@corp.com')
await page.click('#contact-form button[type="submit"]')
await new Promise((r) => setTimeout(r, 1200))

const post = await page.evaluate(() => ({
  formHidden: document.getElementById('contact-form')?.hidden,
  okHidden: document.getElementById('contact-ok')?.hidden,
  nameVal: document.getElementById('cf-name')?.value,
  active: document.activeElement?.id,
}))
console.log('POST:', JSON.stringify(post))

await browser.close()
server.close()
