# Speed

This library drew the same ten charts 6 to 73 times faster than Lightweight Charts 5.1.0 in Chrome, and 3 to 27 times faster than one
live chart that only got its data again.

```sh
blood build chart_cli.main --release -o out/chart
CHROME=/path/to/chrome node bench/bench.mjs out/chart 5 cases/{house,house-long,house-small,marks,candles,dark,line-2,line-tight,dashes,labels}.json
```

Both sides start with the data in memory and end with the pixels in memory. The original's time includes reading its pixels back, since
Chrome puts off painting until then. Files and start-up are left out. Each number is the median of five rounds taken by turns, with
the lowest and highest round in brackets; a round is the median of 30 drawings of the original and 200 of ours. The machine has
two cores of an Intel Xeon at 2.6 GHz and no GPU. All ten pictures were the same in every pixel.

| chart | this library, ms | original, fresh, ms | original, reused, ms | of which painting and reading back | against fresh | against reused |
|---|---|---|---|---|---|---|
| house | 0.53 (0.46-0.60) | 23.5 (22.20-24.30) | 12.9 (10.90-14.50) | 5.5 | 44.2x | 24.2x |
| house-long | 0.66 (0.60-0.71) | 26.3 (25.10-30.70) | 15.2 (15.00-19.30) | 4.9 | 40.0x | 23.1x |
| house-small | 0.11 (0.09-0.13) | 7.7 (6.20-8.20) | 2.7 (2.50-3.10) | 0.8 | 72.9x | 25.6x |
| marks | 0.53 (0.50-0.73) | 24.2 (19.40-26.60) | 12.7 (10.60-13.40) | 5.4 | 45.8x | 24.0x |
| candles | 0.18 (0.13-0.22) | 10.0 (9.60-11.50) | 4.3 (4.20-5.70) | 1.6 | 54.5x | 23.5x |
| dark | 0.18 (0.16-0.22) | 11.2 (9.60-12.60) | 4.8 (4.10-5.20) | 1.7 | 64.0x | 27.4x |
| line-2 | 0.98 (0.92-1.19) | 10.6 (9.60-12.50) | 5.4 (4.60-7.10) | 1.9 | 10.8x | 5.5x |
| line-tight | 3.50 (3.31-3.88) | 21.5 (16.90-25.30) | 10.9 (10.60-14.70) | 1.8 | 6.1x | 3.1x |
| dashes | 1.04 (1.03-1.14) | 11.1 (10.60-13.60) | 5.1 (4.60-6.00) | 1.8 | 10.7x | 4.9x |
| labels | 0.39 (0.38-0.44) | 10.5 (10.10-15.30) | 4.8 (4.30-5.30) | 1.7 | 26.7x | 12.2x |

Filling 1600 x 900 pixels once takes 0.2 ms on this machine even in C, which is a third to a half of our time for the large charts.
Thick lines gain least, because we follow Skia's steps for them one by one.
