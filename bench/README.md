# How the speed is measured

The results are at the top of the [main README](../README.md#speed).

```sh
blood build chart_cli.main --release -o out/chart
export CHROME=/path/to/chrome
node bench/bench.mjs out/chart 5 $(ls cases/*.json | grep -v 'boxes\|overlay')              # drawing alone
node bench/batch.mjs out/chart 200 5 cases/{house,house-long,candles,line-2}.json          # whole job; needs Linux's taskset
node bench/work.mjs 7 out/chart                                                             # marked-up batches; needs GNU time too
```

## Drawing alone

Both sides start with the data in memory and end with the pixels in memory. Files and start-up are left out. The original's time includes
reading its pixels back, since Chrome puts off painting until then: 0.5 to 5.6 ms of each drawing. A round is the median of 30 drawings of
the original, after ten to warm up, and 200 of ours. The script prints a sum over the original's pixels, and all 37 equal the sums of our pictures.

Our canvas is used again from drawing to drawing, as in a batch, so only the parts drawn on last time are cleared.

## Whole job

Each side gets 200 charts as JSON and leaves 200 PNG files on disk. Ours is a new process every round. The original gets a warm page with its
fonts loaded, encodes with Chrome's own PNG writer, and sends the files over Chrome's debugging connection, as a script that drives Chrome would.
Neither side waits until the disk has the files.
Afterwards every file of ours is compared with the original's picture: none of the 800 differs.

The original may still widen its price scale in a chart's second frame, as it does for `house-long`. Neither benchmark times that frame, which
favours the original. The pictures are compared after it.

## Marked-up batches

`work.mjs` makes up its own charts from fixed seeds and starts the command once per round. Peak memory is what GNU time reports. Give it two or
more builds and they take turns; it then also checks that their files and reports are the same, byte for byte.
