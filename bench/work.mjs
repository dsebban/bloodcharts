// Times whole jobs of marked-up charts, made-up prices, JSON in and PNG files out, start-up and file writing included.
//   node bench/work.mjs ROUNDS BUILD [BUILD...]        builds take turns; the first is the one the others must equal
//   node bench/work.mjs --write FOLDER                 only writes the jobs, one .jsonl file each
// Every chart is 1600x900 with 100 to 500 bars, 2 to 10 overlapping boxes, solid and dashed lines, words and symbols.
//   one       a single chart: a cold start of the command
//   batch100, batch1000   charts that share nothing
//   variants  10 charts, each with 50 different sets of marks
//   replay    one chart growing bar by bar from 100 to 500 bars, its marks growing with it
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

function dice(seed) {
  let s = seed >>> 0
  return () => { s = s + 0x6d2b79f5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
}
const cents = v => Math.round(v * 100) / 100

function bars(roll, n) {
  const out = []
  let close = 40 + 100 * roll(), day = Date.UTC(2015, 0, 1) + Math.floor(roll() * 2000) * 864e5
  while (out.length < n) {
    day += 864e5
    if ([0, 6].includes(new Date(day).getUTCDay())) continue
    const open = close * (1 + (roll() - 0.5) * 0.01)
    close = open * (1 + (roll() - 0.495) * 0.04)
    out.push({time: new Date(day).toISOString().slice(0, 10), open: cents(open), high: cents(Math.max(open, close) * (1 + roll() * 0.012)),
      low: cents(Math.min(open, close) * (1 - roll() * 0.012)), close: cents(close)})
  }
  return out
}

function marks(roll, data) {
  const out = [], n = data.length, pick = (a, b) => a + Math.floor(roll() * (b - a))
  const boxes = 2 + pick(0, 9)
  for (let i = 0; i < boxes; i++) {
    const from = pick(0, n - 10), to = Math.min(n - 1, from + pick(8, 60)), part = data.slice(from, to + 1)
    const high = Math.max(...part.map(b => b.high)), low = Math.min(...part.map(b => b.low))
    out.push({kind: 'box', id: `b${i}`, from: data[from].time, to: data[to].time, low, high, border: {color: '#0057d9', width: 1 + i % 2, style: i % 3 ? 'solid' : 'dashed'}})
    out.push({kind: 'line', id: `m${i}`, from: {time: data[from].time, price: cents((low + high) / 2)}, to: {time: data[to].time, price: cents((low + high) / 2)},
      stroke: {color: '#888888', style: i % 2 ? 'dashed' : 'solid'}})
    out.push({kind: 'label', id: `t${i}`, at: {time: data[from].time, price: high}, text: `Box ${i + 1}`, color: '#0057d9', size: 13})
  }
  for (let i = 0; i < 6; i++) {
    const up = i % 2 === 0, at = data[pick(0, n)].time
    out.push({kind: 'symbol', id: `s${i}`, at: {time: at, level: up ? 'low' : 'high'}, shape: up ? 'arrowUp' : 'arrowDown', color: up ? '#1a7f37' : '#c62828', side: up ? 'below' : 'above'})
    out.push({kind: 'label', id: `w${i}`, at: {time: at, level: up ? 'low' : 'high'}, text: up ? 'Turn up' : 'Turn down', color: '#111111', side: up ? 'below' : 'above', size: 13})
  }
  return out
}

const line = {color: '#eeeeee'}
const pane = (name, data, marks) => JSON.stringify({
  name, width: 1600, height: 900,
  options: {layout: {background: {type: 'solid', color: '#ffffff'}, textColor: '#111', fontSize: 15}, grid: {vertLines: line, horzLines: line},
    rightPriceScale: {borderColor: '#111', scaleMargins: {top: 0.08, bottom: 0.08}, entireTextOnly: true}, timeScale: {borderColor: '#111'}, crosshair: {mode: 0}},
  series: [{type: 'bar', options: {upColor: '#000', downColor: '#000', thinBars: true, openVisible: true, lastValueVisible: false, priceLineVisible: false}, data}],
  marks, visible: {from: -3, to: data.length + 2},
})

function batch(seed, count) {
  const roll = dice(seed)
  return Array.from({length: count}, (_, i) => { const data = bars(roll, 100 + Math.floor(roll() * 401)); return pane(`p${i}`, data, marks(roll, data)) })
}
function variants() {
  const roll = dice(3)
  return Array.from({length: 10}, (_, i) => { const data = bars(roll, 100 + Math.floor(roll() * 401)); return Array.from({length: 50}, (_, k) => pane(`v${i}-${k}`, data, marks(roll, data))) }).flat()
}
function replay() {
  const roll = dice(4), all = bars(roll, 500), whole = marks(roll, all)
  const last = m => m.to?.time ?? m.to ?? m.at.time
  return Array.from({length: 401}, (_, i) => { const data = all.slice(0, 100 + i), end = data.at(-1).time; return pane(`r${i}`, data, whole.filter(m => last(m) <= end)) })
}
const jobs = {one: () => batch(1, 1), batch100: () => batch(1, 100), batch1000: () => batch(2, 1000), variants, replay}

const args = process.argv.slice(2)
if (args[0] === '--write') {
  mkdirSync(args[1], {recursive: true})
  for (const [name, make] of Object.entries(jobs)) writeFileSync(join(args[1], `${name}.jsonl`), make().join('\n'))
  process.exit()
}
const [rounds, ...builds] = args
const root = mkdtempSync(join(tmpdir(), 'work-')), out = join(root, 'out'), report = join(root, 'time')
const mid = v => [...v].sort((a, b) => a - b)[v.length >> 1]
const show = (v, d) => `${mid(v).toFixed(d)} (${Math.min(...v).toFixed(d)} to ${Math.max(...v).toFixed(d)})`
console.log('| job | build | charts | ms, all processors | ms, one processor | charts/s, all | peak MB, all | peak MB, one | same files and report |')
console.log('|---|---|---|---|---|---|---|---|---|')
try {
  for (const [name, make] of Object.entries(jobs)) {
    const lines = make(), input = lines.join('\n')
    const got = builds.map(() => ({all: [], one: [], allMb: [], oneMb: [], sum: ''}))
    const run = (k, side) => {
      rmSync(out, {recursive: true, force: true})
      const own = [builds[k], out, '-', '--json'], cmd = ['-f', '%M', '-o', report, ...(side === 'one' ? ['taskset', '-c', '0'] : []), ...own]
      const t = performance.now(), p = spawnSync('/usr/bin/time', cmd, {input, maxBuffer: 1 << 30})
      got[k][side].push(performance.now() - t)
      if (p.status !== 0) throw Error(`${builds[k]}: ${p.stderr}${p.stdout.subarray(0, 400)}`)
      got[k][side + 'Mb'].push(Number(readFileSync(report, 'utf8')) / 1024)
      const files = readdirSync(out).sort()
      if (files.length !== lines.length) throw Error(`${files.length} files of ${lines.length}`)
      const h = createHash('sha256').update(p.stdout)
      for (const f of files) h.update(f).update(readFileSync(join(out, f)))
      const sum = h.digest('hex')
      if (got[k].sum && got[k].sum !== sum) throw Error('two runs of one build differ')
      got[k].sum = sum
    }
    const turns = name === 'one' ? rounds * 5 : Number(rounds)
    for (let r = 0; r < turns; r++) for (const side of ['all', 'one']) for (let i = 0; i < builds.length; i++) run(r % 2 ? builds.length - 1 - i : i, side)
    got.forEach((g, k) => console.log(`| ${name} | ${builds[k].split('/').at(-1)} | ${lines.length} | ${show(g.all, 1)} | ${show(g.one, 1)} | ${(lines.length / mid(g.all) * 1000).toFixed(0)} | ${mid(g.allMb).toFixed(0)} | ${mid(g.oneMb).toFixed(0)} | ${g.sum === got[0].sum ? 'yes' : 'NO'} |`))
  }
} finally { rmSync(root, {recursive: true, force: true}) }
