# bloodcharts

Draws the picture TradingView's Lightweight Charts™ 5.1.0 draws in Chrome, without a browser, in Blood.

It draws bars, candles, histograms, straight and stepped lines (solid or dashed, 1 to 4 px), markers with text, filled boxes, price lines and
last-price labels, on one pane with a right price scale (normal, logarithmic, percentage or indexed to 100, either way up) and a
time scale.

Other packages can lay their own boxes, lines, labels, symbols, bar colours and price tags over a chart, without changing this one. See
[marks](.agents/skills/drawing-charts/reference/marks.md).

All 39 named and 4,800 random test charts match Chrome's picture in every pixel, with the Roboto font in `fonts/`. See
[cases](cases/README.md) for the setup and each chart's numbers, and [bench](bench/README.md) for the speed.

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
