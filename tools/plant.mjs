// Plants one mistake at a time in the library's own code and checks that the test meant for it fails.
// Works on a copy; run it from the repository: node tools/plant.mjs
import {cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

// [file, right, wrong, the test that must fail]
const mistakes = [
  ['scale.blood', 'yoe / 4 - yoe / 100 + doy', 'yoe / 4 + doy', 'every day of 400 years'],
  ['scale.blood', 'if a >= 0 { a / b } else { 0 - (0 - a + b - 1) / b }', 'a / b', 'every day of 400 years'],
  ['scale.blood', 'right - index >= apart && index - left >= apart', 'right - index >= apart && index - left >= apart - 1', 'labels keep their distance, and only'],
  ['scale.blood', 'let w = kinds[kinds.len() - 1 - k]', 'let w = kinds[k]', 'labels keep their distance, and only'],
  ['scale.blood', '- index.to_f64() + 0.5) * t.spacing', '- index.to_f64() + 0.5) * t.spacing.floor()', 'bars stand one spacing apart'],
  ['scale.blood', '(left.floor().to_i64(), right.ceil().to_i64())', '(left.ceil().to_i64() + 1, right.ceil().to_i64())', 'bars stand one spacing apart'],
  ['scale.blood', 'let up = if p.inverted { y } else { p.height - 1.0 - y }', 'let up = p.height - 1.0 - y', 'a height gives the price'],
  ['scale.blood', '(y - was).abs() >= apart', '(y - was).abs() >= 0.0', 'price labels keep their distance'],
  ['scale.blood', 'y >= margin && y <=', 'y <=', 'price labels keep their distance'],
  ['canvas.blood', 'over.wrapping_add(scaled(px, 256 - (over >> 24)))', 'over.wrapping_add(scaled(px, 255 - (over >> 24)))', 'drawing on an opaque pixel'],
  ['png.blood', 'k - 2, v & (1 << k - 2) - 1)', 'k - 2, v & (1 << k - 3) - 1)', 'every length and distance'],
  ['png.blood', '(2 * k + (v >> k - 1 & 1)', '(2 * k', 'every length and distance'],
  // This one was real: with all the leaves used up it joined one node twice.
  ['png.blood', 'if fresh { leaf += 1 } else { node += 1 }', 'if pick == leaf { leaf += 1 } else { node += 1 }', 'every set of six counts'],
  ['png.blood', 'if deepest <= most {', 'if deepest <= most + 1 {', 'every set of six counts'],
  ['png.blood', 'now & 0x0000_ff00 | 0x0001_0000).wrapping_sub(above & 0x0000_ff00)', 'now & 0x0000_ff00 | 0x0001_0000).wrapping_sub(above & 0x0000_fe00)', 'every small picture'],
]

const copy = mkdtempSync(join(tmpdir(), 'plant-'))
let missed = 0
try {
  cpSync('.', copy, {recursive: true, filter: f => !/^(\.git|out|tools\/hint)(\/|$)/.test(f)})
  const run = name => {
    const p = spawnSync('blood', ['test', '-k', name], {cwd: copy, encoding: 'utf8'})
    return p.stdout + p.stderr
  }
  for (const name of new Set(mistakes.map(m => m[3]))) {
    if (!/passed=1 failed=0 skipped=0 refused=0/.test(run(name))) throw Error(`"${name}" must pass before anything is planted:\n${run(name)}`)
  }
  for (const [file, right, wrong, name] of mistakes) {
    const path = join(copy, file), text = readFileSync(path, 'utf8')
    if (text.split(right).length !== 2) throw Error(`${file} must hold this once: ${right}`)
    writeFileSync(path, text.replace(right, () => wrong))
    const caught = /failed=1 skipped=0 refused=0/.test(run(name))
    writeFileSync(path, text)
    if (!caught) missed++
    console.log(caught ? 'caught' : 'MISSED', `${file}: ${wrong}  <- "${name}"`)
  }
} finally { rmSync(copy, {recursive: true, force: true}) }
console.log(`${mistakes.length - missed} of ${mistakes.length} mistakes caught`)
process.exit(missed ? 1 : 0)
