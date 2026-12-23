# The command

`chart OUT CHARTS... [--json] [--dry-run] [--fonts DIR] [--against DIR] [--layout] [--repeat N]`

`OUT` is made when missing. A chart is a file, or `-` for one chart per line on standard input. The picture is `OUT/NAME.png`, where NAME is the chart's `name`, else its file name. Only its owner may read a new picture; one that is replaced keeps the permissions it had. Fonts come from `--fonts`, else `BLOODCHARTS_FONTS`, else `fonts` in the current folder.

## A chart's keys

- `name`: needed on standard input. No `/`, and no dot at the start.
- `width`, `height`: 2 to 16384. An odd size is drawn one smaller, as Lightweight Charts does; the last row or column stays white.
- `series`: a list, needed. Each has `type` (`bar`, `candlestick`, `line`, `histogram`), `options`, `data`, and if wanted `markers`, `markersOptions`, `priceLines`, `boxes` and `autoscale`.
- `data`: `time` with `open`, `high`, `low`, `close`, or with `value`; `color` recolours one bar. Times rise from bar to bar.
- `options`: `layout`, `grid`, `rightPriceScale`, `timeScale` and `crosshair`, with Lightweight Charts' names. Choices such as a line style are its numbers here, not names.
- `visible`: `{"from": -3, "to": 222}` in bar numbers, or `"fit": true` for all bars. Without either, the latest bars.
- `marks`: see `marks.md`.

`cases/*.json` in the repository holds a chart for nearly every option.

## The report

With `--json`, standard output has one line per chart, in the order given:

```json
{"source":"line 1","name":"demo","ok":true,"picture":"out/demo.png","width":900,"height":500,"marks":[{"mark":0,"id":"peak","kind":"label","state":"drawn","left":401,"top":71,"right":435,"bottom":89}]}
{"source":"line 2","name":"late","ok":false,"error":{"code":"mark","at":"marks[0]","id":"peak","why":"no bar of the first series has the time 2024-01-06"}}
```

`compared` appears with `--against`, and `notes` with `--layout` or `--repeat`.

Error codes:

- `input`: the JSON is wrong. `at` is the path, such as `series[0].data[5].high`, or the line and column when it isn't JSON.
- `mark`: a mark can't stand; `id` is the mark's.
- `times`: a series' times don't rise. `price`: a price isn't a number. `size`: the picture or font size is out of range.
- `name`: two charts in one call share a name, so one picture replaced the other.
- `file`: a file can't be read or written. `font`: the font pack is broken. `compare`: the two pictures can't be compared.
