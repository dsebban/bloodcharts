// Writes the test charts. Every bar comes from the random numbers below; none is a real price.
//     node cases/make.mjs                  the named cases, next to this file
//     node cases/make.mjs DIR COUNT SEED [marks]   COUNT random charts for a wider search, or ones with marks
import {mkdirSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'

function dice(seed) {
  let s = seed >>> 0
  const next = () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  next.int = (a, b) => a + Math.floor(next() * (b - a + 1))
  next.pick = list => list[Math.floor(next() * list.length)]
  next.chance = p => next() < p
  return next
}

const DAY = 86400
const day = t => new Date(t * 1000).toISOString().slice(0, 10)

/** Times `step` seconds apart. Daily ones are dates and skip weekends. */
function times(n, step = DAY, start = Date.UTC(2023, 2, 1) / 1000) {
  const out = []
  for (let t = start; out.length < n; t += step) {
    if (step === DAY && [0, 6].includes(new Date(t * 1000).getUTCDay())) continue
    out.push(step === DAY ? day(t) : t)
  }
  return out
}

function bars(rnd, at, {start = 100, swing = 0.015, digits = 2} = {}) {
  const r = v => Number(v.toFixed(digits))
  let close = start
  return at.map(time => {
    const open = r(close * (1 + (rnd() - 0.5) * swing * 0.4))
    close = r(open * (1 + (rnd() - 0.5) * swing * 2))
    const high = r(Math.max(open, close) * (1 + rnd() * swing)), low = r(Math.min(open, close) * (1 - rnd() * swing))
    return {time, open, high: Math.max(high, open, close), low: Math.min(low, open, close), close}
  })
}

const values = list => list.map(b => ({time: b.time, value: b.close}))
const quiet = {priceLineVisible: false, lastValueVisible: false}
const line = (data, options) => ({type: 'line', options: {...quiet, crosshairMarkerVisible: false, ...options}, data})
const level = (at, from, to, value, color, lineWidth) => ({...line([{time: at[from], value}, {time: at[to], value}], {color, lineWidth}), autoscale: false})

const paper = {
  layout: {background: {type: 'solid', color: '#ffffff'}, textColor: '#111', fontSize: 15},
  grid: {vertLines: {color: '#eeeeee'}, horzLines: {color: '#eeeeee'}},
  rightPriceScale: {borderColor: '#111', scaleMargins: {top: 0.08, bottom: 0.08}, entireTextOnly: true},
  timeScale: {borderColor: '#111'}, crosshair: {mode: 0},
}
const BLUE = '#0057d9'
const black = {upColor: '#000', downColor: '#000', thinBars: true, openVisible: true}

/** Black bars, two levels, a shorter thin one and arrows: the style this library was first made for. */
function house(seed, n, extra = {}) {
  const rnd = dice(seed), at = times(n, extra.step), data = bars(rnd, at, extra)
  const a = Math.floor(n * 0.1), b = Math.floor(n * 0.7)
  const part = data.slice(a, b + 1), top = Math.max(...part.map(d => d.high)), bottom = Math.min(...part.map(d => d.low))
  const words = ['Low', 'High', 'Test', 'Turn', 'Break 10.5'], places = [0.1, 0.18, 0.33, 0.55, 0.7]
  const markers = words.map((text, i) => ({time: at[Math.floor(n * places[i])], position: i % 2 ? 'aboveBar' : 'belowBar',
    shape: i % 2 ? 'arrowDown' : 'arrowUp', color: BLUE, text, size: 1}))
  return {width: extra.width ?? 1600, height: extra.height ?? 900, options: structuredClone(paper), series: [
    {type: 'bar', options: {...quiet, ...black, ...extra.options}, data, markers, markersOptions: {autoScale: false}},
    level(at, a, b, bottom, BLUE, 2), level(at, a, b, top, BLUE, 2),
    level(at, Math.floor(n * 0.4), Math.floor(n * 0.6), (top + bottom) / 2, BLUE, 1),
  ], visible: {from: -3, to: n + 2}}
}

function plain(seed, n, type, options, extra = {}) {
  const rnd = dice(seed), at = times(n, extra.step), data = bars(rnd, at, extra)
  return {width: 900, height: 500, options: extra.chart ?? {}, series: [{type, options: {...quiet, ...options},
    data: type === 'bar' || type === 'candlestick' ? data : values(data)}], ...(extra.view ?? {fit: true})}
}

const all = {
  house: () => house(1, 220),
  'house-short': () => house(2, 24),
  'house-long': () => house(3, 1400),
  'house-small': () => house(4, 90, {width: 640, height: 360}),
  'house-minutes': () => { const c = house(5, 200, {step: 300, swing: 0.002}); c.options.timeScale.timeVisible = true; c.options.timeScale.secondsVisible = false; return c },
  'house-cents': () => house(6, 150, {start: 0.0314, digits: 4, swing: 0.04, options: {priceFormat: {type: 'price', precision: 4, minMove: 0.0001}}}),
  'house-thousands': () => house(7, 180, {start: 64000}),
  // Marks on a chart: lines between two dates, words at a bar and a price, and a box. Its top and right side are a step line,
  // its bottom a line, and its left side one thin bar.
  marks: () => {
    const c = house(34, 160), d = c.series[0].data, at = d.map(b => b.time)
    const slope = (a, b, width) => ({...line([{time: at[a], value: d[a].low}, {time: at[b], value: d[b].low}], {color: BLUE, lineWidth: width}), autoscale: false})
    const part = d.slice(100, 141), top = Math.max(...part.map(b => b.high)), bottom = Math.min(...part.map(b => b.low))
    const color = '#d32f2f'
    c.series = [c.series[0], slope(12, 70, 1), slope(20, 95, 2),
      {...line([{time: at[100], value: top}, {time: at[140], value: bottom}], {color, lineWidth: 1, lineType: 1}), autoscale: false},
      level(at, 100, 140, bottom, color, 1),
      {type: 'bar', options: {...quiet, upColor: color, downColor: color, thinBars: true, openVisible: false},
        data: [{time: at[100], open: bottom, high: top, low: bottom, close: bottom}], autoscale: false}]
    c.series[0].markers = [[30, 'atPriceTop', 'Top'], [60, 'atPriceBottom', 'Last'], [120, 'atPriceMiddle', 'Middle']]
      .map(([i, position, text]) => ({time: at[i], position, shape: 'circle', color: BLUE, text, size: 0, price: i === 60 ? d[i].low : d[i].high}))
    return c
  },
  // Ranges shaded behind the bars. The second overlaps the first and is see-through; the third starts and ends on days without a
  // bar; the fourth leaves the pane on three sides; the last is a single bar wide and has no height.
  boxes: () => {
    const c = house(35, 160), d = c.series[0].data
    const box = (a, b, color) => { const part = d.slice(a, b + 1); return {from: d[a].time, to: d[b].time, low: Math.min(...part.map(x => x.low)), high: Math.max(...part.map(x => x.high)), color} }
    const next = (t, days) => day(Date.parse(t) / 1000 + days * DAY), friday = d.findIndex((x, i) => i > 74 && new Date(x.time).getUTCDay() === 5)
    c.series[0].boxes = [box(16, 60, '#dce8fb'), box(45, 72, 'rgba(211, 47, 47, 0.2)'),
      {...box(friday + 1, friday + 20, '#e3f4e1'), from: next(d[friday].time, 1), to: next(d[friday + 20].time, 1)},
      {...box(130, 159, 'rgba(255, 193, 7, 0.35)'), to: '2030-01-01', low: -1000, high: 100000}, {...box(120, 120, '#7b1fa2'), low: d[120].close, high: d[120].close}]
    return c
  },
  // The marks of chart.mark that Lightweight Charts has a counterpart for, so that Chrome can check them.
  overlay: () => {
    const c = house(36, 160), d = c.series[0].data, t = i => d[i].time
    c.series = [c.series[0]]
    c.marks = [{kind: 'box', from: t(20), to: t(66), low: d[40].low, high: d[30].high, fill: '#dce8fb'},
      {kind: 'line', from: {time: t(70), level: 'low'}, to: {time: t(110), level: 'high'}, stroke: {color: BLUE, width: 2}},
      {kind: 'line', from: {time: t(90), price: d[90].close}, to: {time: t(150), price: d[90].close}, stroke: {color: '#d32f2f', width: 1, style: 'dashed'}},
      {kind: 'paint', from: t(40), to: t(55), color: '#ff9800'}, {kind: 'paint', from: t(50), to: t(60), color: '#7b1fa2'},
      {kind: 'tag', price: d[159].close, color: '#ffeb3b'}, {kind: 'tag', price: d[159].close * 1.001, color: '#d32f2f'}]
    return c
  },
  bars: () => plain(10, 120, 'bar', {}),
  'bars-thick': () => plain(11, 60, 'bar', {thinBars: false, openVisible: false}),
  candles: () => plain(12, 100, 'candlestick', {}),
  'candles-wide': () => plain(13, 18, 'candlestick', {borderUpColor: '#004d40', borderDownColor: '#4a0000', wickUpColor: '#555555', wickDownColor: '#555555'}),
  'candles-tight': () => plain(14, 380, 'candlestick', {}),
  'candles-bare': () => plain(15, 90, 'candlestick', {borderVisible: false}),
  histogram: () => plain(16, 110, 'histogram', {base: 100}),
  'histogram-tight': () => plain(17, 400, 'histogram', {base: 95, color: 'rgba(38, 166, 154, 0.5)'}),
  'line-1': () => plain(18, 150, 'line', {lineWidth: 1}),
  'line-2': () => plain(18, 150, 'line', {lineWidth: 2}),
  'line-3': () => plain(18, 150, 'line', {}),
  'line-4': () => plain(18, 60, 'line', {lineWidth: 4, color: 'rgba(200, 30, 90, 0.6)'}),
  'line-tight': () => plain(19, 2500, 'line', {lineWidth: 2}),
  // A flat line's outline is a rectangle with extra points, small enough here to be drawn as one; the grid keeps one dashed line.
  flat: () => {
    const c = plain(31, 3, 'line', {lineWidth: 4}, {view: {}, chart: {grid: {horzLines: {style: 3, color: '#4f7fd9'}}}})
    c.height = 150
    for (const d of c.series[0].data) d.value = 100
    return c
  },
  // What the library shows when nothing is switched off: the last price as a dashed line and a label.
  usual: () => { const c = plain(32, 80, 'candlestick', {}); c.series[0].options = {}; return c },
  // The last price's label gets longer once the view is set, because percentages count from the first bar in view.
  'percent-label': () => {
    const c = plain(37, 400, 'line', {lastValueVisible: true}, {chart: {rightPriceScale: {mode: 2}}})
    c.series[0].data.forEach((d, i) => { d.value = Number((0.5 + i * 0.03).toFixed(2)) })
    return c
  },
  // Labels that would cover each other, near the ends of the scale as well.
  labels: () => {
    const c = plain(33, 60, 'bar', {priceLineVisible: true, lastValueVisible: true}, {chart: {rightPriceScale: {ticksVisible: true, scaleMargins: {top: 0, bottom: 0}}}})
    const p = c.series[0].data.map(d => d.close), lo = Math.min(...p), hi = Math.max(...p), at = [0, 0.01, 0.03, 0.45, 0.47, 0.5, 0.52, 0.98, 1]
    c.series[0].priceLines = at.map((k, i) => ({price: lo + (hi - lo) * k, color: ['#d32f2f', '#ffeb3b', '#1976d2'][i % 3], lineWidth: 1, lineStyle: i % 5}))
    return c
  },
  steps: () => plain(20, 70, 'line', {lineType: 1, lineWidth: 2}),
  'steps-1': () => plain(20, 70, 'line', {lineType: 1, lineWidth: 1}),
  dashes: () => {
    const c = plain(21, 80, 'bar', {}, {chart: {grid: {vertLines: {style: 2, color: '#c0c0c0'}, horzLines: {style: 1, color: '#c0c0c0'}}}})
    const p = c.series[0].data.map(d => d.close), lo = Math.min(...p), hi = Math.max(...p)
    c.series[0].priceLines = [0, 1, 2, 3, 4].map(i => ({price: lo + (hi - lo) * (i + 0.5) / 5, color: ['#d32f2f', '#7b1fa2', '#1976d2', '#388e3c', '#f57c00'][i],
      lineWidth: 1 + i % 4, lineStyle: i, axisLabelVisible: false}))
    return c
  },
  markers: () => {
    const c = plain(22, 48, 'candlestick', {}, {chart: {layout: {fontSize: 13}}}), d = c.series[0].data
    const spots = ['aboveBar', 'belowBar', 'inBar', 'atPriceTop', 'atPriceBottom', 'atPriceMiddle'], shapes = ['circle', 'square', 'arrowUp', 'arrowDown']
    c.series[0].markers = []
    for (let i = 0; i < 24; i++) {
      const position = spots[i % 6], m = {time: d[1 + i * 2 - (i % 5 === 4 ? 2 : 0)].time, position, shape: shapes[(i >> 1) % 4], color: ['#e91e63', '#2196f3', '#000'][i % 3], size: [1, 2, 0.5][i % 3]}
      if (i % 2) m.text = ['A', 'jump', '50%', 'Wavy Tj'][(i >> 1) % 4]
      if (position.startsWith('atPrice')) m.price = d[1 + i * 2 - (i % 5 === 4 ? 2 : 0)].high * 1.002
      c.series[0].markers.push(m)
    }
    return c
  },
  log: () => plain(23, 160, 'bar', {}, {swing: 0.12, chart: {rightPriceScale: {mode: 1}}}),
  percent: () => plain(24, 90, 'line', {lineWidth: 2}, {chart: {rightPriceScale: {mode: 2}}}),
  indexed: () => plain(25, 90, 'candlestick', {}, {chart: {rightPriceScale: {mode: 3}}}),
  upsidedown: () => plain(26, 90, 'bar', {}, {chart: {rightPriceScale: {invertScale: true}}}),
  latest: () => plain(27, 300, 'candlestick', {}, {view: {}, chart: {timeScale: {rightOffset: 6, barSpacing: 9}}}),
  ticks: () => plain(28, 100, 'bar', {}, {chart: {layout: {fontSize: 11}, rightPriceScale: {ticksVisible: true}, timeScale: {ticksVisible: true, allowBoldLabels: false}}}),
  bare: () => plain(29, 70, 'line', {lineWidth: 2}, {chart: {rightPriceScale: {visible: false}, timeScale: {visible: false}, grid: {vertLines: {visible: false}, horzLines: {visible: false}}}}),
  dark: () => plain(30, 120, 'candlestick', {}, {chart: {layout: {background: {type: 'solid', color: '#131722'}, textColor: '#d1d4dc', fontSize: 12},
    grid: {vertLines: {color: '#2a2e39'}, horzLines: {color: 'rgba(120, 130, 150, 0.35)'}}, rightPriceScale: {borderColor: '#485c7b'}, timeScale: {borderColor: '#485c7b'}}}),
}

/** Any chart the library claims to draw, chosen by dice. */
function random(rnd) {
  const n = rnd.pick([1, 2, 3, rnd.int(4, 40), rnd.int(40, 300), rnd.int(300, 1500)])
  const step = rnd.pick([DAY, DAY, 60, 300, 3600, 14400]), at = times(n, step, Date.UTC(rnd.int(1995, 2030), rnd.int(0, 11), rnd.int(1, 28)) / 1000)
  const digits = rnd.pick([2, 2, 2, 0, 3, 4]), scale = {start: rnd.pick([0.5, 3, 47, 100, 900, 25000]), swing: rnd.pick([0.001, 0.01, 0.03, 0.1]), digits}
  if (digits === 0 || scale.start < 1) { scale.start = digits === 0 ? 3000 : 0.5; if (digits === 0 || digits < 3) scale.digits = digits === 0 ? 0 : 3 }
  const color = () => rnd.chance(0.25) ? `rgba(${rnd.int(0, 255)}, ${rnd.int(0, 255)}, ${rnd.int(0, 255)}, ${rnd.pick([0.2, 0.5, 0.75])})`
    : rnd.pick(['#000000', '#' + rnd.int(0, 0xffffff).toString(16).padStart(6, '0'), '#' + rnd.int(0, 0xffffff).toString(16).padStart(6, '0')])
  const dark = rnd.chance(0.3), style = () => rnd.pick([0, 0, 0, 1, 2, 3, 4]), grid = () => ({color: color(), style: style(), visible: rnd.chance(0.85)})
  const priceFormat = {type: 'price', precision: scale.digits, minMove: Number((10 ** -scale.digits).toFixed(scale.digits))}
  const options = {
    layout: {background: {type: 'solid', color: dark ? '#131722' : '#ffffff'}, textColor: rnd.pick(dark ? ['#fff', '#d1d4dc'] : ['#111', '#191919', '#777', BLUE]), fontSize: rnd.int(8, 24)},
    grid: {vertLines: grid(), horzLines: grid()},
    rightPriceScale: {mode: rnd.pick([0, 0, 0, 1, 2, 3]), invertScale: rnd.chance(0.15), borderVisible: rnd.chance(0.85), borderColor: color(), entireTextOnly: rnd.chance(0.5),
      ticksVisible: rnd.chance(0.3), scaleMargins: {top: rnd.pick([0, 0.08, 0.2]), bottom: rnd.pick([0, 0.08, 0.1])}, visible: rnd.chance(0.92), alignLabels: rnd.chance(0.85)},
    timeScale: {borderVisible: rnd.chance(0.85), borderColor: color(), timeVisible: step !== DAY && rnd.chance(0.8), secondsVisible: rnd.chance(0.5), ticksVisible: rnd.chance(0.3),
      allowBoldLabels: rnd.chance(0.8), rightOffset: rnd.pick([0, 0, 4, 2.5]), barSpacing: rnd.pick([6, 3, 11.5]), visible: rnd.chance(0.92)},
    crosshair: {mode: rnd.pick([0, 1, 2])},
  }
  const series = []
  for (let k = rnd.pick([1, 1, 2, 3]); k > 0; k--) {
    const type = rnd.pick(['bar', 'candlestick', 'line', 'histogram']), data = bars(rnd, rnd.chance(0.7) ? at : at.filter(() => rnd.chance(0.6)), scale)
    if (!data.length) continue
    const o = {priceFormat, priceLineVisible: rnd.chance(0.5), lastValueVisible: rnd.chance(0.5), priceLineWidth: rnd.int(1, 4), priceLineStyle: style(),
      priceLineSource: rnd.int(0, 1), priceLineColor: rnd.chance(0.3) ? color() : ''}
    if (type === 'bar') Object.assign(o, {upColor: color(), downColor: color(), thinBars: rnd.chance(0.6), openVisible: rnd.chance(0.7)})
    if (type === 'candlestick') Object.assign(o, {upColor: color(), downColor: color(), borderVisible: rnd.chance(0.7), wickVisible: rnd.chance(0.9), borderUpColor: color(), borderDownColor: color(), wickUpColor: color(), wickDownColor: color()})
    if (type === 'line') Object.assign(o, {color: color(), lineWidth: rnd.int(1, 4), lineType: rnd.pick([0, 0, 1]), lineStyle: rnd.chance(0.25) ? style() : 0})
    if (type === 'histogram') Object.assign(o, {color: color(), base: rnd.pick([0, data[0].close])})
    const s = {type, options: o, data: type === 'bar' || type === 'candlestick' ? data : values(data)}
    if (rnd.chance(0.3)) s.priceLines = Array.from({length: rnd.int(1, 3)}, () => ({price: rnd.pick(data).close, color: color(), lineWidth: rnd.int(1, 4), lineStyle: style(), axisLabelVisible: rnd.chance(0.6),
      axisLabelColor: rnd.chance(0.2) ? color() : '', axisLabelTextColor: rnd.chance(0.2) ? color() : ''}))
    if (rnd.chance(0.5)) {
      s.markers = Array.from({length: rnd.int(1, 8)}, () => rnd.int(0, data.length - 1)).sort((a, b) => a - b).map(i => ({time: data[i].time,
        position: rnd.pick(['aboveBar', 'belowBar', 'inBar']), shape: rnd.pick(['circle', 'square', 'arrowUp', 'arrowDown']), color: color(), size: rnd.pick([1, 1, 0.5, 2, 0]),
        ...(rnd.chance(0.7) ? {text: rnd.pick(['A', 'Turn', 'AV 31%', 'office', 'Very long words here', 'Tj.', '−2,5'])} : {})}))
      s.markersOptions = {autoScale: rnd.chance(0.5)}
    }
    if (rnd.chance(0.4)) s.boxes = Array.from({length: rnd.int(1, 3)}, () => {
      const [from, to] = [rnd.pick(data), rnd.pick(data)].map(d => d.time).sort((a, b) => a < b ? -1 : 1)
      return {from, to, low: rnd.pick(data).close * rnd.pick([1, 0.99, 0.2]), high: rnd.pick(data).close * rnd.pick([1, 1.01, 5]), color: color()}
    })
    if (rnd.chance(0.15) && series.length) s.autoscale = false
    series.push(s)
  }
  const view = rnd.pick([{fit: true}, {}, {visible: {from: -3, to: n + 2}}, {visible: {from: n * rnd() * 0.5, to: n * (0.5 + rnd() * 0.7) + 1}}])
  return {width: rnd.int(200, 1700), height: rnd.int(120, 950), options, series, ...view}
}

/** Any chart of one series, with marks on it that Lightweight Charts has a counterpart for. */
function marked(rnd) {
  let c
  do c = random(rnd); while (!c.series.length)
  const s = c.series[0], d = s.data
  c.series = [s]
  delete s.boxes
  delete s.priceLines
  const color = () => '#' + rnd.int(0, 0xffffff).toString(16).padStart(6, '0'), value = b => b.close ?? b.value
  const span = () => [rnd.int(0, d.length - 1), rnd.int(0, d.length - 1)].sort((a, b) => a - b).map(i => d[i])
  c.marks = Array.from({length: rnd.int(1, 5)}, () => {
    const kind = rnd.pick(['box', 'line', 'paint', 'tag']), [a, b] = span()
    if (kind === 'box') return {kind, from: a.time, to: b.time, low: value(rnd.pick(d)), high: value(rnd.pick(d)), fill: rnd.chance(0.5) ? color() : 'rgba(30, 90, 200, 0.3)'}
    if (kind === 'paint') return {kind, from: a.time, to: b.time, color: color()}
    if (kind === 'line' && a !== b && c.options.rightPriceScale.mode < 2) return {kind, from: {time: a.time, price: value(a)}, to: {time: b.time, price: value(rnd.pick(d))},
      stroke: {color: color(), width: rnd.int(1, 4), style: rnd.pick(['solid', 'solid', 'solid', 'dotted', 'dashed', 'largeDashed', 'sparseDotted'])}}
    return {kind: 'tag', price: value(a), color: color()}
  })
  return c
}

const [dir, count, seed, kind] = process.argv.slice(2)
if (dir) {
  mkdirSync(dir, {recursive: true})
  for (let i = 0; i < Number(count); i++) writeFileSync(join(dir, `r${Number(seed ?? 1)}-${i}.json`), JSON.stringify((kind === 'marks' ? marked : random)(dice(Number(seed ?? 1) * 100003 + i))))
} else {
  for (const [name, make] of Object.entries(all)) writeFileSync(join(dirname(fileURLToPath(import.meta.url)), name + '.json'), JSON.stringify(make()))
}
