# bloodcharts

Draws the picture TradingView's Lightweight Charts™ 5.1.0 draws in Chrome, without a browser, in Blood.

Early work. It draws bars, candles, histograms, straight and stepped lines, markers and price lines on one pane with a
right price scale. All 4,236 made-up test charts match Chrome's picture in every pixel, with the Roboto font in `fonts/`.
Curved lines, areas, baselines, a left scale and several panes aren't there yet.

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

## Use the command

```sh
CHROME=/path/to/chrome node oracle/oracle.mjs out/theirs cases/*.json   # the original, in Chrome
blood build chart_cli.main --release -o out/chart
out/chart out/ours --against out/theirs cases/*.json
```

## Credit and licence

The charts follow Lightweight Charts™, created by [TradingView](https://www.tradingview.com/). If you show these
charts on a website or in an app, Lightweight Charts' own licence terms ask you to show its attribution notice
(see [NOTICE](NOTICE)) and a link to https://www.tradingview.com/ there.

Apache License 2.0. Parts are ported from Skia (BSD, [licenses/Skia.txt](licenses/Skia.txt)). Roboto is Apache 2.0.
