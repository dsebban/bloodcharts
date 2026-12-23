# bloodcharts

Draws the picture TradingView's Lightweight Charts™ 5.1.0 draws in Chrome, without a browser, in Blood.

Early work. It draws bars, candles, histograms, lines, steps, markers and price lines. Many made-up cases match
Chrome's picture in every pixel, and some don't yet.

```sh
CHROME=/path/to/chrome node oracle/oracle.mjs out/theirs cases/*.json   # the original, in Chrome
blood run --release -- out/ours --against out/theirs cases/*.json
```

## Credit and licence

The charts follow Lightweight Charts™, created by [TradingView](https://www.tradingview.com/). If you show these
charts on a website or in an app, Lightweight Charts' own licence terms ask you to show its attribution notice
(see [NOTICE](NOTICE)) and a link to https://www.tradingview.com/ there.

Apache License 2.0. Parts are ported from Skia (BSD, [licenses/Skia.txt](licenses/Skia.txt)). Roboto is Apache 2.0.
