// Times a whole job on both sides, by turns: COUNT copies of a chart as JSON in, COUNT PNG files on disk out.
//   node bench/batch.mjs BUILD COUNT ROUNDS CASE.json...
// The original gets one warm page with its fonts loaded, and Chrome's start is left out. Ours is a new process each time, start
// included, once on every processor and once held to a single one.
// The original may still widen its price scale in a chart's second frame. Waiting for that isn't timed, in the original's favour.
// Every file of ours is compared with the settled picture, and the last column says how many timed files of the original were it.
import {spawnSync} from 'node:child_process'
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {basename, join} from 'node:path'
import {Browser, load} from '../oracle/oracle.mjs'

const [build, count, rounds, ...cases] = process.argv.slice(2)

async function fonts(list) {
  for (const f of list) document.fonts.add(await new FontFace('Chart', `url(data:font/ttf;base64,${f.data})`, {weight: f.weight}).load())
}

/** Runs in the page: one chart per line, one PNG in base64 back for each. `settle` waits for the second frame first. */
async function batch(lines, settle) {
  const L = LightweightCharts, types = {bar: L.BarSeries, candlestick: L.CandlestickSeries, line: L.LineSeries, histogram: L.HistogramSeries}
  const box = document.getElementById('c')
  const out = []
  for (const text of lines.split('\n')) {
    const doc = JSON.parse(text)
    box.style.width = doc.width + 'px'; box.style.height = doc.height + 'px'
    const chart = L.createChart(box, {width: doc.width, height: doc.height, ...doc.options, layout: {attributionLogo: false, fontFamily: 'Chart', ...doc.options?.layout}})
    const made = doc.series.map(s => {
      const series = chart.addSeries(types[s.type], s.autoscale === false ? {...s.options, autoscaleInfoProvider: () => null} : {...s.options})
      series.setData(s.data)
      return series
    })
    doc.series.forEach((s, i) => {
      for (const l of s.priceLines ?? []) made[i].createPriceLine(l)
      if (s.markers) L.createSeriesMarkers(made[i], s.markers, s.markersOptions ?? {})
    })
    if (doc.visible) chart.timeScale().setVisibleLogicalRange(doc.visible)
    if (doc.fit) chart.timeScale().fitContent()
    if (settle) {
      chart.takeScreenshot()
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    }
    out.push(chart.takeScreenshot().toDataURL('image/png').slice(22))
    chart.remove()
  }
  return out
}

const mid = v => [...v].sort((a, b) => a - b)[v.length >> 1]
const show = v => `${mid(v).toFixed(0)} (${Math.min(...v).toFixed(0)}-${Math.max(...v).toFixed(0)})`
const root = mkdtempSync(join(tmpdir(), 'batch-')), theirs = join(root, 'theirs'), ours = join(root, 'ours')
const browser = await Browser.open()
console.log('| chart | this library, all processors, charts/s | this library, one processor, charts/s | original, charts/s | all against original | our files that differ | original files already settled |')
console.log('|---|---|---|---|---|---|---|')
try {
  for (const path of cases) {
    const doc = load(path), text = JSON.parse(readFileSync(path, 'utf8'))
    const lines = Array.from({length: Number(count)}, (_, i) => JSON.stringify({...text, name: `c${i}`})).join('\n')
    const got = {all: [], one: [], original: []}
    mkdirSync(theirs, {recursive: true})
    await browser.page(doc.width, doc.height)
    await browser.evaluate(`(${fonts})(${JSON.stringify(doc.fonts)})`)
    await browser.evaluate(`(${batch})(${JSON.stringify(lines.split('\n').slice(0, 20).join('\n'))}).then(l => l.length)`)
    const rate = (t, side) => got[side].push(Number(count) / ((performance.now() - t) / 1000))
    const chrome = async () => {
      const t = performance.now()
      const list = await browser.evaluate(`(${batch})(${JSON.stringify(lines)})`)
      list.forEach((png, i) => writeFileSync(join(theirs, `c${i}.png`), Buffer.from(png, 'base64')))
      rate(t, 'original')
    }
    const own = side => {
      const args = [build, ours, '-'], t = performance.now()
      const p = side === 'one' ? spawnSync('taskset', ['-c', '0', ...args], {input: lines}) : spawnSync(args[0], args.slice(1), {input: lines})
      if (p.status !== 0) throw Error(p.stderr)
      rate(t, side)
    }
    for (let r = 0; r < Number(rounds); r++) {
      if (r % 2) { own('all'); own('one'); await chrome() } else { await chrome(); own('one'); own('all') }
    }
    const [settled] = await browser.evaluate(`(${batch})(${JSON.stringify(lines.split('\n')[0])}, true)`)
    await browser.closePage()
    const right = Buffer.from(settled, 'base64')
    let already = 0
    for (let i = 0; i < Number(count); i++) {
      if (readFileSync(join(theirs, `c${i}.png`)).equals(right)) already++
      writeFileSync(join(theirs, `c${i}.png`), right)
    }
    const check = spawnSync(build, [ours, '-', '--against', theirs], {input: lines, encoding: 'utf8'})
    const same = check.stdout.split('\n').filter(l => l.includes(': 0 of')).length
    console.log(`| ${basename(path, '.json')} | ${show(got.all)} | ${show(got.one)} | ${show(got.original)} | ${(mid(got.all) / mid(got.original)).toFixed(0)}x | ${Number(count) - same} of ${count} | ${already} of ${count} |`)
    rmSync(root, {recursive: true, force: true})
  }
} finally { await browser.close(); rmSync(root, {recursive: true, force: true}) }
