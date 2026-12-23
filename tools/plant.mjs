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
  ['canvas.blood', 'let last = right - 1 >> shift', 'let last = right >> shift', 'a stretch of pixels notes'],
  ['canvas.blood', '    c.changes[y + rows] |= b\n', '', 'noted as drawn is ground'],
  ['canvas.blood', '    c.changes[row + 1] |= b\n', '', 'noted as drawn is ground'],
  ['canvas.blood', 'let to = std.num.min(first + many << c.shift, w)', 'let to = std.num.min(first + many - 1 << c.shift, w)', 'noted as drawn is ground'],
  ['png.blood', 'changed >> block << block', 'changed >> block + 1 << block + 1', 'scribbled pictures'],
  ['png.blood', 'if same != 0xffff_ffff { return (i - at + (~same)', 'if false { return (i - at + (~same)', 'scribbled pictures'],
  ['png.blood', 'k - 2, v & (1 << k - 2) - 1)', 'k - 2, v & (1 << k - 3) - 1)', 'every length and distance'],
  ['png.blood', '(2 * k + (v >> k - 1 & 1)', '(2 * k', 'every length and distance'],
  // This one was real: with all the leaves used up it joined one node twice.
  ['png.blood', 'if fresh { leaf += 1 } else { node += 1 }', 'if pick == leaf { leaf += 1 } else { node += 1 }', 'every set of six counts'],
  ['png.blood', 'if deepest <= most {', 'if deepest <= most + 1 {', 'every set of six counts'],
  ['png.blood', 'now & 0x0000_ff00 | 0x0001_0000).wrapping_sub(above & 0x0000_ff00)', 'now & 0x0000_ff00 | 0x0001_0000).wrapping_sub(above & 0x0000_fe00)', 'every small picture'],
  ['cli/main.blood', '} catch { _ => 0o600 }', '} catch { _ => 0o644 }', 'only its owner may read'],
  ['overlay.blood', 'if o.text == w.text && o.side', 'if o.side', 'the same word at the same spot'],
  ['overlay.blood', 'near.left.floor() - near.left, near.top.floor() - near.top', '0.0, 0.0', 'no two words overlap'],
  ['overlay.blood', 'for t in taken { if at.meets(t)', 'for t in taken { if false && at.meets(t)', 'no two words overlap'],
  ['overlay.blood', 'if at.meets(r) { step', 'if false && at.meets(r) { step', 'no two words overlap'],
  ['overlay.blood', '.Left => [(first, -1.0, 0.0), (first, 1.0, 0.0)', '.Left => [(first.moved(-90.0, 0.0), -1.0, 0.0), (first.moved(-90.0, 0.0), 1.0, 0.0)', 'a word beside its bar'],
  ['overlay.blood', 'if i < bars.len() && bars[i].time == time { .Some(i) } else { .None }', 'if i < bars.len() { .Some(i) } else { .Some(0) }', 'a time without a bar'],
  ['overlay.blood', '.color = .Some(p.color)', '.color = .Some(out.series[0].bars[i].color ?? p.color)', 'painted bars look like'],
  ['draw.blood', 'p.draw_marks(mut out, l, c, .Over)\n    p.draw_marks(mut out, l, c, .Top)', 'p.draw_marks(mut out, l, c, .Top)\n    p.draw_marks(mut out, l, c, .Over)', 'layers and the order'],
  ['overlay.blood', '.Tag(t) => if t.fit { prices.push', '.Tag(t) => if true { prices.push', 'marks move the price scale'],
  ['overlay.blood', '    p.recent = kept\n', '', 'a mark changes nothing it does not cover'],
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
