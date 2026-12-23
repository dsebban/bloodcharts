# Marks

Each mark is an object in the chart's `marks`. `kind` is required. `id` is optional and comes back in the report and in errors, so give every mark one. The Blood types in `mark.blood` have the same fields, in snake case.

## Shared values

- A time is a date such as `"2024-01-31"` or seconds since 1970, and must be a bar's time.
- A spot is `{"time": …}` with either `"price": 101.5` or `"level"`: `high`, `low`, `open` or `close` of that bar. `"shift": 2` moves it two bars to the right, also past the last bar.
- A stroke is `{"color": …, "width": 1 to 4, "style": …}`. Styles: `solid`, `dotted`, `dashed`, `largeDashed`, `sparseDotted`.
- `extend` runs a box or line on to the pane's edge: `no`, `left`, `right`, `both`.
- `layer` says what the mark is in front of: `back` (nothing, it is behind the grid), `under` (the grid), `over` (the bars), `top` (everything). Within a layer, later marks are in front.
- `fit: true` makes the price scale show the mark whole. Without it, marks never move the scale.

## Kinds

Values after `=` are what you get when you leave the key out.

- `box`: `from`, `to`, `low`, `high`, and at least one of `fill` (a colour) and `border` (a stroke). `sides` = `all`, or `topAndBottom`. `extend` = `no`, `layer` = `back` (the fill's), `borderLayer` = `over`, `fit`.
- `line`: `from` and `to` (spots), `stroke`. `extend` = `no`, `layer` = `over`, `fit`.
- `label`: `at` (a spot), `text`, `color`. `side` = `above`, or `below`, `left`, `right`, `centre`. `size` = the chart's font size, 8 to 24. `bold`. `ground`, a colour behind the text. `avoid` = `bars` (and other words), `words` or `nothing`. `layer` = `top`, `fit`.
- `symbol`: `at`, `shape` (`circle`, `square`, `arrowUp`, `arrowDown`), `color`. `side` = `centre`, `size` = 1, `layer` = `over`, `fit`.
- `paint`: `from`, `to`, `color`. Recolours the bars of the first series.
- `tag`: `price`, `color`. A label on the price scale. `text` = the price, `ink` = black or white, whichever reads better, `fit`.

## Who gives way

- Labels are placed in their order, after all symbols; an earlier one keeps its place. One that would cover something steps away from its spot, and goes to the opposite side when that is much nearer. A label at the `left` or `right` steps up or down, so it stays beside its bar.
- The same `text` at the same spot and `side` is drawn once. The second gets the state `merged` and names the first in `into`. Its own colour and size are dropped.
- Different texts at one spot stack. They are never joined.
- The same symbol at the same spot is drawn once too.
- Where two `paint` marks cover one bar, the later one wins.
- Tags move apart with the scale's other price labels.
- Boxes and lines never move, and labels don't avoid them.

## States in the report

- `drawn`: where you asked.
- `moved`: a label or tag that stepped aside.
- `crowded`: no free place within ten heights, so it stands where you asked and covers something. Use a smaller `size`, another `side` or fewer labels.
- `merged`: the same as the earlier mark named in `into`.
- `hidden`: outside the pane, so not drawn.

`left`, `top`, `right` and `bottom` are pixels of the picture; right and bottom lie just past the mark. A box or line that leaves the pane is cut to it.

## Example: two ranges that share a corner

```json
[{"kind": "box", "id": "short", "from": "2024-01-02", "to": "2024-01-04", "low": 9, "high": 14, "fill": "#dce8fb", "border": {"color": "#0057d9"}},
 {"kind": "box", "id": "long", "from": "2024-01-02", "to": "2024-01-10", "low": 8, "high": 14, "border": {"color": "#d32f2f", "style": "dashed"}, "sides": "topAndBottom"},
 {"kind": "label", "id": "short name", "at": {"time": "2024-01-02", "price": 14}, "text": "Range", "color": "#0057d9"},
 {"kind": "label", "id": "long name", "at": {"time": "2024-01-02", "price": 14}, "text": "Range", "color": "#d32f2f"}]
```

"Range" appears once. The report has a row for each label, and the second reads `"state":"merged","into":{"mark":2,"id":"short name"}`.
