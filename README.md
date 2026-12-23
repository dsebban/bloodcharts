# bloodcharts

Draws the picture TradingView's Lightweight Charts™ 5.1.0 draws in Chrome, without a browser, in Blood.

## Speed

**Drawing one chart is 5 to 77 times faster than making it with Lightweight Charts 5.1.0 in Chrome, 39 times on average.** Against a live
chart that only gets its data again, the least work the original can do, it is 3 to 34 times faster, 18 on average. A whole job, from JSON
to PNG files on disk, is 10 to 17 times faster on two processors. The pictures are the same in every pixel.

Measured on two cores of an Intel Xeon at 2.6 GHz without a GPU, in Chrome for Testing 159. Every number is the median of five rounds
taken by turns, with the lowest and highest round in brackets. Averages are geometric means. [bench](bench/README.md) has the method and the commands.

### Whole job: 200 charts, JSON in, PNG files out

Charts per second, more is better. Our time includes starting the program; Chrome's start is left out.

| chart | this library, two processors | this library, one processor | original in Chrome | two processors against original |
|---|---|---|---|---|
| house | 483 (428-518) | 232 (222-305) | 28 (26-29) | 17x |
| house-long | 326 (307-359) | 187 (167-195) | 23 (21-23) | 14x |
| candles | 885 (870-963) | 522 (491-550) | 62 (59-65) | 14x |
| line-2 | 542 (485-609) | 303 (280-326) | 55 (52-55) | 10x |

### Drawing alone: 37 charts

Milliseconds from data in memory to pixels in memory, less is better. "New" makes a new chart each time, as this library does. "Reused"
gives one live chart its data again.

| chart | this library | original, new | original, reused | against new | against reused |
|---|---|---|---|---|---|
| bare | 0.35 (0.33-0.37) | 7.2 (6.70-8.10) | 3.5 (3.20-4.00) | 20.7x | 10.1x |
| bars | 0.13 (0.12-0.13) | 8.6 (8.20-9.20) | 3.8 (3.40-3.90) | 67.8x | 30.0x |
| bars-thick | 0.14 (0.14-0.23) | 8.9 (8.80-9.80) | 3.5 (3.40-5.70) | 61.6x | 24.2x |
| candles | 0.13 (0.13-0.16) | 9.5 (8.40-10.80) | 4.1 (3.60-4.20) | 72.9x | 31.5x |
| candles-bare | 0.14 (0.14-0.16) | 9.4 (8.10-9.50) | 3.9 (3.50-4.90) | 65.9x | 27.3x |
| candles-tight | 0.17 (0.16-0.18) | 11.1 (10.50-19.00) | 5.1 (4.80-7.90) | 63.6x | 29.2x |
| candles-wide | 0.13 (0.12-0.19) | 8.6 (8.50-9.90) | 4.3 (3.20-4.60) | 64.1x | 32.0x |
| dark | 0.16 (0.15-0.20) | 9.3 (8.00-12.80) | 4.2 (3.60-4.80) | 59.6x | 26.9x |
| dashes | 1.05 (1.01-1.15) | 10.3 (8.80-14.20) | 4.9 (4.40-5.50) | 9.8x | 4.7x |
| flat | 0.05 (0.05-0.08) | 3.9 (3.70-4.20) | 1.3 (1.30-1.30) | 76.5x | 25.5x |
| histogram | 0.18 (0.18-0.28) | 9.2 (8.40-9.70) | 4.1 (3.60-4.60) | 50.8x | 22.7x |
| histogram-tight | 0.21 (0.20-0.23) | 10.1 (9.90-11.20) | 4.7 (4.00-5.90) | 47.8x | 22.2x |
| house | 0.46 (0.43-0.48) | 21.9 (20.70-23.80) | 12.5 (11.30-13.60) | 47.2x | 27.0x |
| house-cents | 0.46 (0.45-0.48) | 21.1 (19.70-24.20) | 10.8 (10.10-11.30) | 45.7x | 23.4x |
| house-long | 0.61 (0.58-0.63) | 25.3 (23.90-28.90) | 15.5 (14.30-16.30) | 41.5x | 25.4x |
| house-minutes | 0.38 (0.37-0.42) | 21.2 (18.60-23.80) | 11.8 (10.30-12.10) | 56.2x | 31.3x |
| house-short | 0.40 (0.37-0.45) | 19.5 (17.20-21.00) | 10.5 (9.50-11.90) | 49.3x | 26.6x |
| house-small | 0.09 (0.09-0.09) | 6.1 (5.40-7.40) | 3.1 (2.40-3.60) | 66.8x | 34.0x |
| house-thousands | 0.43 (0.41-0.58) | 20.9 (18.70-23.80) | 12.4 (10.40-13.70) | 49.1x | 29.1x |
| indexed | 0.14 (0.13-0.14) | 9.1 (8.50-9.40) | 4.1 (3.50-4.50) | 67.2x | 30.3x |
| labels | 0.39 (0.38-0.46) | 10.1 (9.70-11.60) | 4.5 (4.00-5.30) | 25.6x | 11.4x |
| latest | 0.16 (0.15-0.22) | 9.3 (8.60-10.50) | 4.1 (3.70-4.80) | 58.4x | 25.7x |
| line-1 | 0.15 (0.15-0.18) | 8.6 (8.10-9.60) | 3.9 (3.50-4.10) | 56.8x | 25.7x |
| line-2 | 0.85 (0.83-0.88) | 9.8 (9.20-10.60) | 4.4 (4.10-4.70) | 11.6x | 5.2x |
| line-3 | 0.95 (0.91-0.96) | 9.3 (9.00-10.70) | 4.7 (4.30-5.50) | 9.8x | 5.0x |
| line-4 | 0.54 (0.52-0.92) | 8.5 (8.30-12.60) | 3.9 (3.70-6.70) | 15.6x | 7.2x |
| line-tight | 3.33 (3.29-3.48) | 16.7 (16.10-24.30) | 9.6 (9.30-11.10) | 5.0x | 2.9x |
| log | 0.17 (0.15-0.19) | 8.8 (8.70-10.70) | 3.8 (3.70-4.10) | 52.5x | 22.7x |
| markers | 0.22 (0.19-0.23) | 9.5 (8.90-10.70) | 3.9 (3.90-4.30) | 44.1x | 18.1x |
| marks | 0.47 (0.44-0.50) | 21.1 (19.90-24.40) | 11.2 (10.70-11.70) | 45.0x | 23.9x |
| percent | 0.71 (0.69-0.72) | 9.6 (8.60-10.70) | 4.2 (3.80-5.40) | 13.6x | 5.9x |
| percent-label | 0.39 (0.38-0.45) | 10.5 (10.20-13.40) | 4.3 (4.00-5.00) | 26.6x | 10.9x |
| steps | 0.36 (0.35-0.38) | 9.1 (8.50-11.10) | 3.7 (3.40-4.80) | 25.4x | 10.3x |
| steps-1 | 0.13 (0.12-0.14) | 8.7 (7.80-10.20) | 3.4 (3.20-3.70) | 67.9x | 26.5x |
| ticks | 0.13 (0.12-0.13) | 8.8 (8.30-10.40) | 3.7 (3.50-4.00) | 70.0x | 29.5x |
| upsidedown | 0.13 (0.12-0.16) | 9.3 (8.20-10.10) | 3.7 (3.40-4.80) | 74.2x | 29.5x |
| usual | 0.27 (0.25-0.30) | 9.9 (9.10-10.90) | 3.9 (3.70-4.00) | 36.8x | 14.5x |

Lines 2 px or wider and dashes gain least, because we follow each step of Chrome's own drawing code for them. The two test charts missing here,
`boxes` and `overlay`, use boxes, which the original doesn't have.

## What it draws

It draws bars, candles, histograms, straight and stepped lines (solid or dashed, 1 to 4 px), markers with text, filled boxes, price lines and
last-price labels, on one pane with a right price scale (normal, logarithmic, percentage or indexed to 100, either way up) and a
time scale.

Other packages can lay their own boxes, lines, labels, symbols, bar colours and price tags over a chart, without changing this one. See
[marks](.agents/skills/drawing-charts/reference/marks.md).

All 39 named and 4,800 random test charts match Chrome's picture in every pixel, with the Roboto font in `fonts/`. See
[cases](cases/README.md) for the setup and each chart's numbers.

Not there yet: curved lines, areas, baselines, point markers, a left scale, several panes, watermarks and the crosshair. Text is limited to the
characters in the font packs, at 8 to 24 px. The original's own font setting is the machine's default font; we only claim a match for the
font we ship.

## Use it in your project

```sh
blood pkg add github:dsebban/bloodcharts@COMMIT --name chart
```

The package is called `chart` and needs no permissions: you read the two files in `fonts/` and write the picture yourself.

```blood
let painter = chart.draw.Painter.new(chart.font.Font.parse(regular)?, chart.font.Font.parse(bold)?)
let picture = painter.draw(my_chart)?                       // my_chart is a chart.Chart; see model.blood
let encoder = chart.png.Encoder.new()
let png = encoder.encode(picture)                           // .None when the background is see-through
```

Keep the painter and the encoder for the next chart.

To add markings, write a function that returns a `Vec<chart.mark.Mark>` and put the list in the chart's `marks`. `painter.placed` then says
where each one landed. [examples/swings](examples/swings) is a small package that does this.

## Use the command

```sh
blood build chart_cli.main --release -o out/chart
out/chart out/pictures my-chart.json --json             # prints where every mark landed, or what is wrong
make-charts | out/chart out/pictures - --json           # one chart per line on standard input
```

The [command's reference](.agents/skills/drawing-charts/reference/command.md) lists the chart format, the report and the errors. Coding
agents can load the whole folder as a skill: [.agents/skills/drawing-charts](.agents/skills/drawing-charts/SKILL.md).

To compare with the original:

```sh
CHROME=/path/to/chrome node oracle/oracle.mjs out/theirs cases/*.json   # the original, in Chrome
out/chart out/ours --against out/theirs cases/*.json
```

## What is proved

`blood test` runs these. `node tools/plant.mjs` puts 25 mistakes into the code, one at a time, and checks that each makes its test fail.

Proved, by going through every case:

- Every day from 1800 to 2199, a whole cycle of the calendar, gets its right date, and the date gives the day back.
- Time labels keep their distance, and a bar goes without one only beside a bar as heavy or heavier. For charts of up to 9 bars of 3 weights.
- Drawing on an opaque pixel leaves it opaque, and no colour channel spills into the next.
- Every repeat length and distance in a PNG file reads back as itself.
- Every set of up to 6 symbol counts, each one of 6 chosen sizes, gets a whole Huffman code within its length limit.
- Every 4 x 3 picture in two colours reads back from its PNG file.

Checked while running: every array index and whole-number overflow, by Blood itself; that a canvas has an allowed size and an area lies on
it; that labels are at least one bar apart. The library refuses unordered times and prices that aren't numbers.

Only tested: what marks promise (labels that keep clear of each other and of the bars, merging, layers, and bars that stay as they were),
on a few whole charts. Also bar and price coordinates and price labels, on random charts, because decimals have too many values to go
through. The match with Chrome is tested too, chart by chart. It isn't proved for charts we haven't drawn.

## Credit and licence

The charts follow Lightweight Charts™, created by [TradingView](https://www.tradingview.com/). If you show these
charts on a website or in an app, Lightweight Charts' own licence terms ask you to show its attribution notice
(see [NOTICE](NOTICE)) and a link to https://www.tradingview.com/ there.

Apache License 2.0. Parts are ported from Skia (BSD, [licenses/Skia.txt](licenses/Skia.txt)). Roboto is Apache 2.0.
