# Results

Run on 2 December 2026.

## Unit tests

`npm test` (Node 24, `node --test`): **11 passed, 0 failed.**

They cover the long and short formulas, the equity identity at the liquidation price, the sign of the distance, the normal CDF, the touch probability against a hand-computed value (0.0351 for a 10% move at 5% daily volatility), recovery of a known 4% daily volatility from 20,000 synthetic 5-minute points, the leverage table, the mapping of a Jupiter Perps position, rejection of malformed positions, and the address check.

## Live checks against Jupiter

- `market-stats`, `pool-info` and `positions` return HTTP 200 with `access-control-allow-origin: *`, so the page reads them directly from the browser.
- `market-stats` prices for SOL, BTC and ETH loaded in the live page.
- `positions` for the wallet used in testing returned `{"dataList":[],"count":0}`, so the page shows "no open positions". The mapping of a non-empty response is tested against the sample in Jupiter's published API specification, not against a live open position.

## Screenshot

`docs/assets/demo.png` is the page opened with `?demo`: three sample positions with the figures computed from live prices on the day. They are not a real wallet.
