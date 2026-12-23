# bloodcharts

Draws the picture TradingView's Lightweight Charts™ 5.1.0 draws in Chrome, without a browser, in Blood.

## Speed

**Drawing one chart is 6 to 106 times faster than making it with Lightweight Charts 5.1.0 in Chrome, 45 times on average.** Against a live
chart that only gets its data again, the least work the original can do, it is 3 to 41 times faster, 20 on average. A whole job, from JSON
to PNG files, is 17 to 25 times faster on two processors. The pictures are the same in every pixel.

Measured on two cores of an Intel Xeon at 2.6 GHz without a GPU, in Chrome for Testing 159. Every number is the median of five rounds
taken by turns, with the lowest and highest round in brackets. Averages are geometric means. [bench](bench/README.md) has the method and the commands.

### Whole job: 200 charts, JSON in, PNG files out

Charts per second, more is better. Our time includes starting the program; Chrome's start is left out.

| chart | this library, two processors | this library, one processor | original in Chrome | two processors against original |
|---|---|---|---|---|
| house | 640 (586-747) | 379 (355-393) | 28 (27-28) | 23x |
| house-long | 382 (327-410) | 239 (204-257) | 21 (20-22) | 18x |
| candles | 1413 (1244-1681) | 852 (821-967) | 56 (53-59) | 25x |
| line-2 | 803 (695-853) | 449 (406-495) | 48 (47-51) | 17x |

### Marked-up batches

Jobs of 1600 x 900 charts with 100 to 500 bars, 2 to 10 overlapping boxes, solid and dashed lines, words and symbols, start-up included.
The original has no boxes or placed words, so this library stands alone here. Median of seven rounds, 35 for the single chart.

| job | charts | two processors, ms | one processor, ms | charts per second, two processors | peak memory, two processors |
|---|---|---|---|---|---|
| one chart, a cold start | 1 | 9.9 (8.9-13.5) | 10.7 (10.0-14.8) | 101 | 11 MB |
| 100 different charts | 100 | 150 (138-176) | 272 (265-296) | 666 | 22 MB |
| 1,000 different charts | 1,000 | 1,599 (1,514-1,908) | 2,900 (2,832-3,017) | 625 | 50 MB |
| 10 charts, 50 sets of marks each | 500 | 735 (701-884) | 1,482 (1,331-1,607) | 680 | 35 MB |
| one chart growing bar by bar | 401 | 726 (696-868) | 1,180 (1,010-1,304) | 553 | 31 MB |

The command reads all of standard input first, so memory grows with the JSON: 27 MB of it for the 1,000 charts.

### Drawing alone: 37 charts

Milliseconds from data in memory to pixels in memory, less is better. "New" makes a new chart each time, as this library does. "Reused"
gives one live chart its data again.

| chart | this library | original, new | original, reused | against new | against reused |
|---|---|---|---|---|---|
| bare | 0.23 (0.23-0.26) | 7.6 (7.30-8.00) | 3.9 (3.60-4.20) | 32.4x | 16.6x |
| bars | 0.10 (0.10-0.11) | 8.8 (8.50-11.40) | 3.7 (3.60-4.40) | 85.7x | 36.0x |
| bars-thick | 0.13 (0.13-0.13) | 8.9 (8.40-10.80) | 3.7 (3.50-4.30) | 68.0x | 28.3x |
| candles | 0.13 (0.12-0.24) | 10.7 (9.00-13.20) | 4.4 (3.60-5.30) | 85.4x | 35.1x |
| candles-bare | 0.14 (0.14-0.16) | 9.3 (9.00-9.70) | 3.9 (3.60-4.20) | 65.5x | 27.5x |
| candles-tight | 0.19 (0.18-0.20) | 11.7 (10.70-12.90) | 5.3 (5.10-6.00) | 62.4x | 28.3x |
| candles-wide | 0.18 (0.12-0.21) | 9.3 (8.10-11.80) | 3.7 (3.20-4.80) | 51.2x | 20.4x |
| dark | 0.13 (0.12-0.18) | 10.1 (8.80-12.00) | 4.5 (4.00-4.50) | 75.8x | 33.8x |
| dashes | 1.15 (1.10-1.27) | 10.4 (10.20-12.60) | 4.8 (4.80-5.70) | 9.1x | 4.2x |
| flat | 0.04 (0.04-0.04) | 4.1 (4.00-4.40) | 1.3 (1.20-1.80) | 105.6x | 33.5x |
| histogram | 0.17 (0.17-0.17) | 9.1 (8.80-11.10) | 3.7 (3.40-4.50) | 53.0x | 21.5x |
| histogram-tight | 0.23 (0.20-0.33) | 11.0 (9.60-11.70) | 4.7 (4.40-5.00) | 48.1x | 20.6x |
| house | 0.44 (0.41-0.68) | 24.0 (21.10-24.20) | 12.1 (11.60-12.90) | 54.9x | 27.7x |
| house-cents | 0.49 (0.47-0.60) | 24.0 (20.80-26.80) | 12.6 (11.20-13.90) | 49.2x | 25.8x |
| house-long | 0.58 (0.56-0.65) | 27.5 (25.70-34.90) | 16.7 (15.20-18.90) | 47.3x | 28.7x |
| house-minutes | 0.37 (0.36-0.47) | 24.8 (21.50-25.50) | 12.3 (11.80-13.90) | 66.7x | 33.1x |
| house-short | 0.39 (0.36-0.51) | 23.8 (22.30-25.10) | 12.1 (11.10-14.50) | 61.3x | 31.2x |
| house-small | 0.09 (0.09-0.09) | 7.0 (6.20-9.60) | 2.8 (2.60-4.60) | 75.8x | 30.3x |
| house-thousands | 0.40 (0.36-0.65) | 22.5 (20.10-25.10) | 14.4 (11.10-15.80) | 55.6x | 35.6x |
| indexed | 0.13 (0.13-0.13) | 9.5 (9.00-11.70) | 4.2 (3.90-5.30) | 74.7x | 33.0x |
| labels | 0.40 (0.39-0.41) | 10.3 (9.80-11.70) | 5.3 (4.10-6.50) | 25.7x | 13.2x |
| latest | 0.16 (0.15-0.20) | 10.2 (9.30-13.00) | 4.6 (4.20-5.20) | 63.4x | 28.6x |
| line-1 | 0.16 (0.15-0.18) | 9.9 (9.10-12.20) | 4.0 (4.00-4.80) | 60.6x | 24.5x |
| line-2 | 0.65 (0.64-0.69) | 10.2 (9.20-14.00) | 4.8 (4.30-6.20) | 15.7x | 7.4x |
| line-3 | 0.78 (0.74-0.80) | 9.8 (8.90-11.70) | 5.1 (4.40-5.10) | 12.5x | 6.5x |
| line-4 | 0.47 (0.46-0.48) | 9.9 (8.60-11.10) | 4.5 (3.70-5.50) | 21.0x | 9.6x |
| line-tight | 2.87 (2.82-3.00) | 17.3 (16.50-22.60) | 10.1 (9.40-11.90) | 6.0x | 3.5x |
| log | 0.16 (0.14-0.19) | 9.8 (8.80-11.10) | 4.2 (3.70-4.90) | 62.6x | 26.8x |
| markers | 0.21 (0.19-0.33) | 10.3 (10.00-11.40) | 4.5 (3.80-4.50) | 49.6x | 21.7x |
| marks | 0.44 (0.43-0.45) | 22.6 (21.20-26.30) | 11.9 (10.60-13.10) | 50.9x | 26.8x |
| percent | 0.57 (0.55-0.93) | 10.1 (9.60-13.70) | 4.6 (4.30-5.90) | 17.7x | 8.0x |
| percent-label | 0.33 (0.32-0.36) | 11.7 (11.20-14.90) | 4.5 (4.10-4.90) | 35.4x | 13.6x |
| steps | 0.30 (0.29-0.34) | 9.6 (9.10-10.90) | 3.9 (3.80-4.30) | 32.0x | 13.0x |
| steps-1 | 0.12 (0.11-0.15) | 9.3 (8.90-11.30) | 3.9 (3.60-4.70) | 76.3x | 32.0x |
| ticks | 0.11 (0.11-0.11) | 10.3 (8.20-12.00) | 3.9 (3.70-4.90) | 92.5x | 35.0x |
| upsidedown | 0.10 (0.10-0.11) | 9.2 (8.40-10.20) | 4.2 (3.70-4.40) | 89.5x | 40.8x |
| usual | 0.35 (0.24-0.45) | 9.9 (9.50-10.30) | 4.0 (3.90-4.80) | 28.0x | 11.3x |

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

`blood test` runs these. `node tools/plant.mjs` puts 32 mistakes into the code, one at a time, and checks that each makes its test fail.

Proved, by going through every case:

- Every day from 1800 to 2199, a whole cycle of the calendar, gets its right date, and the date gives the day back.
- Time labels keep their distance, and a bar goes without one only beside a bar as heavy or heavier. For charts of up to 9 bars of 3 weights.
- Drawing on an opaque pixel leaves it opaque, and no colour channel spills into the next.
- A stretch of pixels is noted in the blocks it touches and in no others. For every stretch of up to 64 blocks of 1 or 2 pixels.
- Every repeat length and distance in a PNG file reads back as itself.
- Every set of up to 6 symbol counts, each one of 6 chosen sizes, gets a whole Huffman code within its length limit.
- Every 4 x 3 picture in two colours reads back from its PNG file.

Checked while running: every array index and whole-number overflow, by Blood itself; that a canvas has an allowed size and an area lies on
it; that labels are at least one bar apart. The library refuses unordered times and prices that aren't numbers.

Only tested: that the notes of what was drawn never miss a changed pixel, on random strokes. What marks promise (labels that keep clear of
each other and of the bars, merging, layers, and bars that stay as they were), on a few whole charts. Also bar and price coordinates and
price labels, on random charts, because decimals have too many values to go through. The match with Chrome is tested too, chart by chart. It
isn't proved for charts we haven't drawn.

## Credit and licence

The charts follow Lightweight Charts™, created by [TradingView](https://www.tradingview.com/). If you show these
charts on a website or in an app, Lightweight Charts' own licence terms ask you to show its attribution notice
(see [NOTICE](NOTICE)) and a link to https://www.tradingview.com/ there.

Apache License 2.0. Parts are ported from Skia (BSD, [licenses/Skia.txt](licenses/Skia.txt)). Roboto is Apache 2.0.
