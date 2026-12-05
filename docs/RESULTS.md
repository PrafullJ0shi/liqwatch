# Results

## 5 December 2026 (version 0.3.0)

### Unit tests

`npm test` (Node 24, `node --test`): **15 passed, 0 failed.** The four new tests cover the live
`positions` format (using a fixture copied from a real response), skipping unknown markets, the
sort order of the board, and de-duplication of top-trader wallets.

### Bug found in 0.2.0

On 5 December the live `positions` endpoint returned plain decimal fields (`entryPrice`, `size`,
`collateral`, `liquidationPrice`) and the market as `marketMint`. Version 0.2.0 expected the older
documented sample (`entryPriceUsd` and the like, 6-decimal integers, and `asset`), so it rejected
every live position and reported "no open positions". 0.3.0 reads both shapes.

### Live wallet import

In a headless browser, the page's top-trader board was opened, a wallet with an open SOL long was
chosen with **Watch**, and the wallet view loaded "1 open Jupiter Perps position" with Jupiter's
liquidation price (53.84), the live distance and the touch probabilities. No console errors.

### Top-trader scan (`node scripts/scan.js`)

Run at 13:59 UTC (7:29 PM IST). Output: [scan-2026-12-05.json](scan-2026-12-05.json).

| Figure | Value |
|---|---|
| Wallets in this week's top-traders lists (PnL and volume, SOL, BTC, ETH), de-duplicated | 220 |
| Wallets that could not be read | 0 |
| Wallets with open positions | 27 |
| Open positions returned / mapped | 37 / 37 |
| Within 5% of liquidation | 12 |
| Within 10% | 20 |
| Within 20% | 28 |
| Nearest | BTC short, 33.9x, 0.58% from liquidation |

Prices at the time: SOL 55.30, BTC 42,413.26, ETH 1,300.59 (Jupiter Perps `market-stats`). These are
one snapshot; positions open and close by the minute.

## 2 December 2026 (version 0.2.0)

### Unit tests

`npm test` (Node 24, `node --test`): **11 passed, 0 failed.**

They cover the long and short formulas, the equity identity at the liquidation price, the sign of the distance, the normal CDF, the touch probability against a hand-computed value (0.0351 for a 10% move at 5% daily volatility), recovery of a known 4% daily volatility from 20,000 synthetic 5-minute points, the leverage table, the mapping of a Jupiter Perps position, rejection of malformed positions, and the address check.

### Live checks against Jupiter

- `market-stats`, `pool-info` and `positions` return HTTP 200 with `access-control-allow-origin: *`, so the page reads them directly from the browser.
- `market-stats` prices for SOL, BTC and ETH loaded in the live page.
- `positions` for the wallet used in testing returned `{"dataList":[],"count":0}`, so the page shows "no open positions". The mapping of a non-empty response is tested against the sample in Jupiter's published API specification, not against a live open position. (This hid the bug fixed on 5 December.)

### Screenshot

`docs/assets/demo.png` is the page opened with `?demo`: three sample positions with the figures computed from live prices on the day. They are not a real wallet.
