// Draws chart cases with Lightweight Charts 5.1.0 in headless Chrome and saves the screenshots.
//   node oracle/oracle.mjs OUT_DIR CASE.json...
// Each case holds plain Lightweight Charts options; see cases/README.md for the few extra keys.
import {spawn} from 'node:child_process'
import {existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs'
import {homedir, tmpdir} from 'node:os'
import {basename, dirname, join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const lib = readFileSync(join(here, 'lightweight-charts.standalone.production.js'), 'utf8')
const chromePath = [process.env.CHROME, join(homedir(), '.agent-browser/browsers/chrome-159.0.8154.112/chrome'),
  '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p))
if (!chromePath) throw new Error('no Chrome found; set CHROME')

export const FLAGS = ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1']

/** Runs in the page: builds the chart, forces a synchronous paint and returns what it measured. */
async function draw(doc) {
  const L = LightweightCharts
  for (const f of doc.fonts) {
    const face = new FontFace('Chart', `url(data:font/ttf;base64,${f.data})`, {weight: f.weight})
    document.fonts.add(await face.load())
  }
  // The library has no boxes, so they are drawn by a plugin like the rectangle in its plugin examples.
  const times = [...new Set(doc.series.flatMap(s => s.data.map(d => d.time)))].sort((a, b) => a < b ? -1 : 1)
  const shade = (chart, series, b) => {
    const from = times.find(t => t >= b.from), to = times.findLast(t => t <= b.to)
    if (from === undefined || to === undefined || from > to) return
    const draw = target => target.useBitmapCoordinateSpace(({context, horizontalPixelRatio: h, verticalPixelRatio: v}) => {
      const x = [from, to].map(t => chart.timeScale().timeToCoordinate(t)), y = [b.low, b.high].map(p => series.priceToCoordinate(p))
      if ([...x, ...y].includes(null)) return
      const [x0, x1] = x.map(n => Math.round(n * h)), [y0, y1] = y.map(n => Math.round(n * v))
      context.fillStyle = b.color
      context.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) + 1, Math.abs(y1 - y0) + 1)
    })
    const views = [{zOrder: () => 'bottom', renderer: () => ({draw})}]
    series.attachPrimitive({paneViews: () => views})
  }
  const build = () => {
    const box = document.getElementById('c')
    box.replaceChildren()
    box.style.width = doc.width + 'px'; box.style.height = doc.height + 'px'
    const options = structuredClone(doc.options ?? {})
    options.layout = {attributionLogo: false, fontFamily: 'Chart', ...options.layout}
    const start = performance.now()
    const chart = L.createChart(box, {width: doc.width, height: doc.height, ...options})
    const types = {bar: L.BarSeries, candlestick: L.CandlestickSeries, line: L.LineSeries, area: L.AreaSeries,
      histogram: L.HistogramSeries, baseline: L.BaselineSeries}
    const made = doc.series.map(s => {
      const o = {...s.options}
      if (s.autoscale === false) o.autoscaleInfoProvider = () => null
      const series = chart.addSeries(types[s.type], o)
      series.setData(s.data)
      return series
    })
    // Markers come last: the library keeps the bar numbers it finds when they are added, and later series would shift them.
    doc.series.forEach((s, i) => {
      for (const l of s.priceLines ?? []) made[i].createPriceLine(l)
      for (const b of s.boxes ?? []) shade(chart, made[i], b)
      if (s.markers) L.createSeriesMarkers(made[i], s.markers, s.markersOptions ?? {})
    })
    if (doc.visible) chart.timeScale().setVisibleLogicalRange(doc.visible)
    if (doc.fit) chart.timeScale().fitContent()
    chart.takeScreenshot() // paints at once instead of on the next frame
    return {chart, made, ms: performance.now() - start}
  }
  let last = build()
  const took = [last.ms]
  for (let i = 1; i < (doc.repeat ?? 1); i++) { last.chart.remove(); last = build(); took.push(last.ms) }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
  const {chart, made} = last
  const t = chart.timeScale(), geometry = {timeWidth: t.width(), timeHeight: t.height(), barSpacing: t.options().barSpacing,
    range: t.getVisibleLogicalRange(), priceScaleWidth: chart.priceScale('right').width(),
    series: made.map((s, i) => doc.series[i].data.slice(0, 400).map(d => [t.timeToCoordinate(d.time), s.priceToCoordinate(d.close ?? d.value)]))}
  return {geometry, times: took}
}

// One Chrome at a time on this machine. The file names who has it, so a run that was killed outright can be cleaned up after.
const turn = join(tmpdir(), 'bloodcharts-chrome.json')
const alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }

async function takeTurn() {
  for (;;) {
    try { return writeFileSync(turn, JSON.stringify({owner: process.pid}), {flag: 'wx'}) } catch (e) { if (e.code !== 'EEXIST') throw e }
    let held = {}
    try { held = JSON.parse(readFileSync(turn, 'utf8')) } catch { /* being written, or just given back */ }
    if (held.owner && !alive(held.owner)) {
      const old = `${turn}.${process.pid}`
      try { renameSync(turn, old) } catch { continue }
      if (held.chrome && held.dir && existsSync(held.dir)) {
        try { process.kill(-held.chrome, 'SIGKILL') } catch { /* already gone */ }
        rmSync(held.dir, {recursive: true, force: true, maxRetries: 5})
      }
      rmSync(old, {force: true})
      continue
    }
    await new Promise(r => setTimeout(r, 500))
  }
}

export class Browser {
  static async open(flags = FLAGS) {
    await takeTurn()
    const b = new Browser()
    b.dir = mkdtempSync(join(tmpdir(), 'oracle-'))
    b.proc = spawn(chromePath, [...flags, '--remote-debugging-port=0', `--user-data-dir=${b.dir}`, 'about:blank'], {stdio: ['ignore', 'ignore', 'pipe'], detached: true})
    writeFileSync(turn, JSON.stringify({owner: process.pid, chrome: b.proc.pid, dir: b.dir}))
    // Whatever ends this run, a mistake or a signal, ends its Chrome too.
    process.on('exit', () => b.stop())
    for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) process.on(signal, () => process.exit(code))
    const url = await new Promise((ok, bad) => {
      let text = ''
      b.proc.stderr.on('data', d => { text += d; const m = /ws:\/\/\S+/.exec(text); if (m) ok(m[0]) })
      b.proc.on('exit', () => bad(new Error('Chrome exited: ' + text)))
    })
    b.ws = new WebSocket(url)
    b.waiting = new Map(); b.next = 1
    b.ws.onmessage = m => {
      const d = JSON.parse(m.data)
      if (!d.id) return
      const [ok, bad] = b.waiting.get(d.id); b.waiting.delete(d.id)
      d.error ? bad(new Error(JSON.stringify(d.error))) : ok(d.result)
    }
    await new Promise(r => { b.ws.onopen = r })
    return b
  }
  call(method, params = {}, sessionId = this.session) {
    const id = this.next++
    return new Promise((ok, bad) => { this.waiting.set(id, [ok, bad]); this.ws.send(JSON.stringify({id, method, params, sessionId})) })
  }
  async evaluate(expression) {
    const r = await this.call('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true})
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  async page(width, height) {
    this.session = undefined
    const {targetId} = await this.call('Target.createTarget', {url: 'about:blank'})
    this.session = (await this.call('Target.attachToTarget', {targetId, flatten: true})).sessionId
    this.target = targetId
    await this.call('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false})
    await this.evaluate(`document.documentElement.innerHTML = '<head><style>html,body{margin:0;background:#fff}#c{position:absolute;left:0;top:0;overflow:hidden}</style></head><body><div id="c"></div></body>'`)
    await this.evaluate(lib + ';0')
  }
  async closePage() { const t = this.target, s = this.session; this.session = undefined; await this.call('Target.closeTarget', {targetId: t}); void s }
  async shot() { return Buffer.from((await this.call('Page.captureScreenshot', {format: 'png'})).data, 'base64') }
  /** Kills Chrome with all its helpers and lets the next run have its turn. */
  stop() {
    if (this.stopped) return
    this.stopped = true
    try { process.kill(-this.proc.pid, 'SIGKILL') } catch { /* already gone */ }
    rmSync(this.dir, {recursive: true, force: true, maxRetries: 5, retryDelay: 100})
    rmSync(turn, {force: true})
  }
  close() { this.ws.close(); this.stop() }
}

/** Swaps marks for what Lightweight Charts has of its own, so that Chrome can judge them too. Refuses the rest. */
function native(doc) {
  const [first] = doc.series, at = t => first.data.findIndex(d => d.time === t)
  const price = s => s.price ?? first.data[at(s.time)][s.level]
  const lines = []
  for (const m of doc.marks) {
    const only = (...keys) => { for (const k in m) if (!['kind', 'id', ...keys].includes(k)) throw new Error(`Lightweight Charts has no ${m.kind} with ${k}`) }
    if (m.kind === 'box') {
      only('from', 'to', 'low', 'high', 'fill')
      ;(first.boxes ??= []).push({from: m.from, to: m.to, low: m.low, high: m.high, color: m.fill})
    } else if (m.kind === 'paint') {
      only('from', 'to', 'color')
      for (let i = at(m.from); i <= at(m.to); i++) first.data[i].color = m.color
    } else if (m.kind === 'line') {
      only('from', 'to', 'stroke')
      // There, another series measures from its own first price.
      if (doc.options?.rightPriceScale?.mode >= 2) throw new Error('Lightweight Charts has no line on the first series\' percentages')
      if (m.from.shift || m.to.shift) throw new Error('Lightweight Charts has no line that ends between bars')
      lines.push({type: 'line', autoscale: false, options: {color: m.stroke.color, lineWidth: m.stroke.width ?? 1, lineStyle: ['solid', 'dotted', 'dashed', 'largeDashed', 'sparseDotted'].indexOf(m.stroke.style ?? 'solid'),
        priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false}, data: [m.from, m.to].map(s => ({time: s.time, value: price(s)}))})
    } else if (m.kind === 'tag') {
      only('price', 'color', 'ink')
      ;(first.priceLines ??= []).push({price: m.price, color: m.color, lineVisible: false, axisLabelVisible: true, axisLabelTextColor: m.ink ?? ''})
    } else throw new Error(`Lightweight Charts has no ${m.kind}`)
  }
  doc.series.push(...lines)
}

export function load(path) {
  const doc = JSON.parse(readFileSync(path, 'utf8'))
  if (doc.marks) native(doc)
  const root = resolve(here, '..')
  const font = doc.font ?? {regular: 'fonts/Roboto-Regular.ttf', bold: 'fonts/Roboto-Bold.ttf'}
  doc.fonts = [['400', font.regular], ['700', font.bold]].map(([weight, p]) => ({weight, data: readFileSync(resolve(root, p)).toString('base64')}))
  return doc
}

export async function render(browser, doc) {
  await browser.page(doc.width, doc.height)
  const info = await browser.evaluate(`(${draw})(${JSON.stringify(doc)})`)
  const png = await browser.shot()
  await browser.closePage()
  return {png, info}
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [out, ...paths] = process.argv.slice(2)
  mkdirSync(out, {recursive: true})
  const browser = await Browser.open()
  for (const p of paths) {
    const id = basename(p, '.json')
    const {png, info} = await render(browser, load(p))
    writeFileSync(join(out, `${id}.png`), png)
    writeFileSync(join(out, `${id}.json`), JSON.stringify(info))
  }
  await browser.close()
}
