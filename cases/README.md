# Test charts

Made-up charts, written by `node cases/make.mjs`. Each file holds a `width`, a `height` and Lightweight Charts' own `options`, plus:

- `series`: each with a `type` (`bar`, `candlestick`, `line` or `histogram`), `options` and `data`, and if wanted `markers`,
  `markersOptions` and `priceLines`. `"autoscale": false` keeps a series from moving the price scale.
- `boxes` on a series: filled boxes behind the grid, as `from` and `to` (times), `low` and `high` (prices) and `color`. Lightweight
  Charts has none, so `oracle.mjs` draws them with a small plugin modelled on the rectangle in its plugin examples.
- `visible`: the bars to show, as `{"from": -3, "to": 222}`, or `"fit": true` for all of them. Without either the chart shows the latest.

The command refuses any option it doesn't know, so it never draws a chart that only looks right.

`node cases/make.mjs DIR 100 7` writes 100 random charts from seed 7, and `node cases/make.mjs DIR 100 7 marks` writes charts with marks.

## How they compare

Lightweight Charts 5.1.0 in Chrome for Testing 159.0.8154.112 on Linux, without a GPU, at scale 1, with the Roboto in `fonts/`. The
comparison is exact: a pixel differs when any of its channels is off by one. 4,800 random charts match as well.

| chart | pixels | pixels that differ | largest difference |
|---|---|---|---|
| bare | 450,000 | 0 | 0 |
| bars-thick | 450,000 | 0 | 0 |
| bars | 450,000 | 0 | 0 |
| boxes | 1,440,000 | 0 | 0 |
| candles-bare | 450,000 | 0 | 0 |
| candles-tight | 450,000 | 0 | 0 |
| candles-wide | 450,000 | 0 | 0 |
| candles | 450,000 | 0 | 0 |
| dark | 450,000 | 0 | 0 |
| dashes | 450,000 | 0 | 0 |
| flat | 135,000 | 0 | 0 |
| histogram-tight | 450,000 | 0 | 0 |
| histogram | 450,000 | 0 | 0 |
| house-cents | 1,440,000 | 0 | 0 |
| house-long | 1,440,000 | 0 | 0 |
| house-minutes | 1,440,000 | 0 | 0 |
| house-short | 1,440,000 | 0 | 0 |
| house-small | 230,400 | 0 | 0 |
| house-thousands | 1,440,000 | 0 | 0 |
| house | 1,440,000 | 0 | 0 |
| indexed | 450,000 | 0 | 0 |
| labels | 450,000 | 0 | 0 |
| latest | 450,000 | 0 | 0 |
| line-1 | 450,000 | 0 | 0 |
| line-2 | 450,000 | 0 | 0 |
| line-3 | 450,000 | 0 | 0 |
| line-4 | 450,000 | 0 | 0 |
| line-tight | 450,000 | 0 | 0 |
| log | 450,000 | 0 | 0 |
| markers | 450,000 | 0 | 0 |
| marks | 1,440,000 | 0 | 0 |
| overlay | 1,440,000 | 0 | 0 |
| percent | 450,000 | 0 | 0 |
| percent-label | 450,000 | 0 | 0 |
| steps-1 | 450,000 | 0 | 0 |
| steps | 450,000 | 0 | 0 |
| ticks | 450,000 | 0 | 0 |
| upsidedown | 450,000 | 0 | 0 |
| usual | 450,000 | 0 | 0 |

## Marks

Lightweight Charts has a counterpart for four kinds of mark: filled boxes, lines, painted bars and price tags. For these `oracle.mjs` draws
the counterpart, as in `overlay`, and refuses the rest. Of 300 random charts with such marks, 293 match in every pixel. In the other seven
between 4 and 648 pixels differ, by up to 13. The cause is the same in all seven. Chrome rounds even dashes differently depending on what it
drew before, and these charts have a grid that is hidden or has a single line one way, so the lines drawn after it decide. A mark's dashes
always fall the way a full grid leads to, so that a mark looks the same on every chart, and a mark never changes how the chart's own dashed
lines fall, as the counterpart does. Drawn as the counterpart by this library, all seven match.

Labels, symbols, borders, extended lines and lines that end between bars have no counterpart. Our tests check them, Chrome doesn't.
