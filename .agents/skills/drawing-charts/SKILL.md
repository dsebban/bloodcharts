---
name: drawing-charts
description: "Draws price charts as PNG files without a browser, with boxes, lines, labels, symbols, recoloured bars and price tags on them. Use when asked to draw, render or mark up bar, candlestick, line or histogram charts, to draw many charts at once, or to write a package that adds its own markings to charts. Not for interactive charts or charts on web pages."
---

# Drawing charts with bloodcharts

bloodcharts draws the picture Lightweight Charts 5.1.0 draws in Chrome. Use the command when you have data and want pictures; it takes marks in JSON from any language. Use the library when a Blood program draws charts itself.

## The command

```sh
blood build chart_cli.main --release -o out/chart      # once, from the repository, with Blood 0.0.19
export BLOODCHARTS_FONTS=$PWD/fonts                    # so that it runs from any folder
out/chart OUT_FOLDER one.json two.json --json          # one PNG per chart, one line of JSON per chart
make-charts | out/chart OUT_FOLDER - --json            # one chart per line on standard input, each with a "name"
```

Send all charts in one call: they share the fonts and all processors. Pass `--json` and read each line's `ok`; one bad chart doesn't stop the others. Exit code 0 means all are drawn, 1 that `--against` found a difference, 2 that a chart failed. `--dry-run` checks and places everything without writing pictures.

A chart, whole:

```json
{"name": "demo", "width": 900, "height": 500, "fit": true,
 "options": {"layout": {"fontSize": 15}, "crosshair": {"mode": 0}},
 "series": [{"type": "bar", "options": {"lastValueVisible": false, "priceLineVisible": false},
   "data": [{"time": "2024-01-02", "open": 10, "high": 12, "low": 9, "close": 11},
            {"time": "2024-01-03", "open": 11, "high": 14, "low": 10, "close": 13},
            {"time": "2024-01-04", "open": 13, "high": 13.5, "low": 11, "close": 11.5}]}],
 "marks": [{"kind": "box", "id": "range", "from": "2024-01-02", "to": "2024-01-04", "low": 9, "high": 14, "fill": "#dce8fb"},
           {"kind": "label", "id": "peak", "at": {"time": "2024-01-03", "level": "high"}, "text": "Peak", "color": "#111111"}]}
```

`options` and each series' `options` are Lightweight Charts' own names. Read `reference/command.md` for every key, the report's fields and the error codes. Read `reference/marks.md` before you write marks.

## Rules that are easy to get wrong

- Marks go in the chart's `marks`, beside `series`, and stand on the bars of the first series.
- Every time a mark names must be the time of one of those bars. There is no snapping: move a weekend date to a trading day yourself.
- An unknown key is an error, so a misspelt option never passes in silence.
- Colours are `#rgb`, `#rrggbb` or `rgba(r, g, b, a)`. Text is Latin letters, digits and common signs; any other character leaves a gap.
- Marks don't move the price scale. Give one `"fit": true` when it must be seen whole.
- After drawing, read each mark's `state`. `hidden` was out of view, and `crowded` found no free place, so it covers something. Then look at the picture.

## Your own markings in Blood

An extension is a function that returns `Vec<chart.mark.Mark>`; it needs no change to this library, no fonts and no permissions. `examples/swings` is a whole one to copy: `marks.blood` finds turning points, `main.blood` draws them.

```sh
blood pkg add github:dsebban/bloodcharts@COMMIT --name chart
```

```blood
let c = chart.Chart { width: 1600, height: 900, series, view: .Fit, marks: my_marks(bars) }
painter.draw_on(mut canvas, c)?          // fails with Unfit.Mark { mark, id, why } when a mark can't stand
let where_ = painter.placed[0]           // where the first mark landed, and its state
```

Join several extensions by appending their lists; later marks lie in front within a layer, and earlier labels keep their place. Keep one painter, canvas and encoder for all charts, because the painter keeps every glyph it has drawn. `mark.blood` holds the types, each with its defaults.

Changing the library itself: run `blood test`, and compare every chart in `cases/` with Chrome as the README shows. A difference of one pixel is a failure.
