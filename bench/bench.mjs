// Times this library and Lightweight Charts 5.1.0 on the same charts, by turns, on the same machine.
//   node bench/bench.mjs BUILD ROUNDS CASE.json...
// Both sides start with the chart's options and data in memory and end with its pixels in memory. "fresh" makes a new chart
// each time, as this library does. "reused" gives one live chart its data again, the least work the original can do for a new
// picture. Reading the pixels back is part of the time, because Chrome puts off painting until somebody looks.
import {spawnSync} from 'node:child_process'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {basename, join} from 'node:path'
import {Browser, load} from '../oracle/oracle.mjs'

const [build, rounds, ...cases] = process.argv.slice(2)
const EACH = 40

async function run(doc, each) {
  const L = LightweightCharts, types = {bar: L.BarSeries, candlestick: L.CandlestickSeries, line: L.LineSeries, histogram: L.HistogramSeries}
  if (!window.fontsIn) {
    for (const f of doc.fonts) document.fonts.add(await new FontFace('Chart', `url(data:font/ttf;base64,${f.data})`, {weight: f.weight}).load())
    window.fontsIn = true
  }
  const box = document.getElementById('c')
  box.style.width = doc.width + 'px'; box.style.height = doc.height + 'px'
  const make = () => {
    const chart = L.createChart(box, {width: doc.width, height: doc.height, ...doc.options, layout: {attributionLogo: false, fontFamily: 'Chart', ...doc.options?.layout}})
    const made = doc.series.map(s => chart.addSeries(types[s.type], s.autoscale === false ? {...s.options, autoscaleInfoProvider: () => null} : {...s.options}))
    return {chart, made}
  }
  const read = []
  const fill = ({chart, made}, first) => {
    doc.series.forEach((s, i) => made[i].setData(s.data))
    if (first) doc.series.forEach((s, i) => {
      for (const l of s.priceLines ?? []) made[i].createPriceLine(l)
      if (s.markers) L.createSeriesMarkers(made[i], s.markers, s.markersOptions ?? {})
    })
    if (doc.visible) chart.timeScale().setVisibleLogicalRange(doc.visible)
    if (doc.fit) chart.timeScale().fitContent()
    const shot = chart.takeScreenshot()
    const t = performance.now(), px = shot.getContext('2d').getImageData(0, 0, shot.width, shot.height).data
    read.push(performance.now() - t)
    return px
  }
  const fresh = [], reused = []
  for (let i = 0; i < each; i++) {
    const t = performance.now(), c = make()
    fill(c, true)
    fresh.push(performance.now() - t)
    c.chart.remove()
  }
  const kept = make()
  fill(kept, true)
  for (let i = 0; i < each; i++) { const t = performance.now(); fill(kept, false); reused.push(performance.now() - t) }
  kept.chart.remove()
  // The library may still change the price scale's width in a chart's second frame, which isn't timed. Our picture is of that
  // frame, so that is the one to compare.
  const settled = make()
  fill(settled, true)
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
  const shot = settled.chart.takeScreenshot(), px = shot.getContext('2d').getImageData(0, 0, shot.width, shot.height).data
  settled.chart.remove()
  let sum = 0
  for (const v of px) sum = (Math.imul(sum, 31) + v) | 0
  return {fresh, reused, read: read.slice(-each), sum, bytes: px.length}
}

const mid = v => [...v].sort((a, b) => a - b)[v.length >> 1]
const span = v => `${Math.min(...v).toFixed(2)}-${Math.max(...v).toFixed(2)}`
const out = mkdtempSync(join(tmpdir(), 'bench-')), got = {}
const browser = await Browser.open()
try {
  for (let r = 0; r < Number(rounds); r++) for (const path of cases) {
    const name = basename(path, '.json'), g = got[name] ??= {ours: [], fresh: [], reused: [], read: []}, doc = load(path)
    const theirs = async () => {
      await browser.page(doc.width, doc.height)
      const t = await browser.evaluate(`(${run})(${JSON.stringify(doc)}, ${EACH})`)
      await browser.closePage()
      // The first ten warm the page up.
      g.fresh.push(mid(t.fresh.slice(10))); g.reused.push(mid(t.reused.slice(10))); g.read.push(mid(t.read.slice(10))); g.sum = t.sum
    }
    const ours = () => {
      const p = spawnSync(build, ['--repeat', '201', out, path], {encoding: 'utf8'})
      if (p.status !== 0) throw Error(p.stderr)
      g.ours.push(Number(/median (\S+) ms/.exec(p.stdout)[1]))
    }
    if (r % 2) { ours(); await theirs() } else { await theirs(); ours() }
  }
} finally { await browser.close() }
console.log('| chart | this library, ms | original, fresh, ms | original, reused, ms | of which painting and reading back | against fresh | against reused | pixel sum of the original |')
console.log('|---|---|---|---|---|---|---|---|')
for (const [name, g] of Object.entries(got)) {
  const a = mid(g.ours), b = mid(g.fresh), c = mid(g.reused)
  console.log(`| ${name} | ${a.toFixed(2)} (${span(g.ours)}) | ${b.toFixed(1)} (${span(g.fresh)}) | ${c.toFixed(1)} (${span(g.reused)}) | ${mid(g.read).toFixed(1)} | ${(b / a).toFixed(1)}x | ${(c / a).toFixed(1)}x | ${g.sum} |`)
}
rmSync(out, {recursive: true, force: true})
