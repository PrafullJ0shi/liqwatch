<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.png">
    <img alt="liqwatch: liquidation distance and risk for Jupiter Perps and Solana perpetuals positions" src="docs/assets/banner-light.png" width="100%">
  </picture>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-1F4E79"></a>
  <img alt="Solana" src="https://img.shields.io/badge/Solana-read--only-1F4E79">
  <img alt="Data: Jupiter Perps API" src="https://img.shields.io/badge/data-Jupiter%20Perps%20API-1F4E79">
  <img alt="npm test: 15 passed" src="https://img.shields.io/badge/npm%20test-15%20passed-1F4E79">
  <img alt="No backend, no keys" src="https://img.shields.io/badge/backend-none-1F4E79">
</p>

# liqwatch: liquidation distance and risk for Jupiter Perps and Solana perpetuals

**liqwatch** is a free, read-only web tool for perpetuals traders on Solana. Paste a wallet address
and it loads the open [Jupiter Perps](https://jup.ag/perps) positions for that address. For each
position it shows the venue's liquidation price, the live distance to it, PnL, and the modelled
chance that price touches liquidation within 1 hour, 24 hours and 7 days. It can also notify you
in the browser when a position gets within a distance you choose. You can add positions from any
other venue by hand. A second view scans this week's Jupiter Perps top-trader wallets and lists
their open positions nearest to liquidation. There is no backend, no key and no wallet connection.

**Live demo:** [prafullj0shi.github.io/liqwatch](https://prafullj0shi.github.io/liqwatch/) ·
[with sample positions](https://prafullj0shi.github.io/liqwatch/?demo)

![liqwatch with three sample positions](docs/assets/demo.png)

## What it does

- Scans this week's Jupiter Perps top-trader wallets (by PnL and volume, SOL, BTC and ETH) and sorts their open positions by distance to liquidation; one click watches any of them.
- Loads a wallet's open Jupiter Perps positions from the public API and refreshes them every 30 seconds.
- Shows the liquidation price Jupiter reports, the distance from the current price, and PnL.
- Estimates the chance of touching liquidation in 1 hour, 24 hours and 7 days from the last 24 hours of realised volatility.
- Alerts in the browser when a position is within your chosen distance.
- Shows Jupiter Perps price, 24 hour range, open fee and borrow rates for SOL, BTC and ETH.
- Lists how far price must move to liquidate at 2x to 50x leverage.

## Why it matters

A venue shows a liquidation price, but not how close the market is to it compared with how much
the asset normally moves. A position 8% from liquidation is comfortable for a quiet market and
risky for a volatile one. liqwatch puts the distance next to realised volatility so the number
is easier to judge, and keeps watching in a tab.

## Status

Version 0.3.0. What is true today ([full results](docs/RESULTS.md)):

- `npm test` reports **15 passed, 0 failed**.
- The Jupiter Perps `market-stats`, `pool-info`, `positions` and `top-traders` endpoints answer from the browser (CORS open).
- The wallet import now reads the live response format, checked on 5 December 2026 against real
  open positions. Version 0.2.0 parsed only the older documented sample and showed live
  positions as "none open"; that is fixed.
- A scan on 5 December 2026 read **220** top-trader wallets: 27 held **37** open positions, and
  **12** of those were within 5% of their liquidation price ([scan output](docs/scan-2026-12-05.json)).

![Top-trader positions nearest to liquidation, 5 December 2026](docs/assets/board.png)

## Quick start (Windows)

You need [Node.js 18+](https://nodejs.org) and [Git](https://git-scm.com). In PowerShell:

```powershell
git clone https://github.com/PrafullJ0shi/liqwatch
cd liqwatch
npm start
```

Open http://localhost:8024. Or open `docs/index.html` directly in a browser. To run the tests:

```powershell
npm test
```

## Usage

1. Paste a Solana wallet address (a public key, never a seed phrase or private key) and press
   **Load Jupiter Perps positions**.
2. Or add a position by hand: market, side, entry, size, collateral and your venue's
   maintenance margin.
3. Press **Enable browser alerts** and keep the tab open.

4. Or press **Scan top-trader wallets** to see which of this week's most active Jupiter Perps
   traders are closest to liquidation, and **Watch** any of them.

Add `?demo` to the address to see sample positions without entering anything.

The same scan runs from the command line and prints a summary:

```powershell
node scripts/scan.js --json scan.json
```

## How it works

```mermaid
flowchart LR
  W["Wallet address"] -->|"GET /v1/positions"| J["Jupiter Perps API"]
  B["Top-trader scan"] -->|"GET /v1/top-traders,<br/>then /v1/positions per wallet"| J
  J --> L["liqwatch (browser)"]
  C["CoinGecko 24h prices"] -->|"realised volatility"| L
  L --> T["Liquidation price, distance,<br/>touch probability, alerts"]
```

Everything is calculated in the page. Positions you add by hand and your last wallet address stay in
your browser's `localStorage`. Formulas and assumptions: [docs/METHOD.md](docs/METHOD.md).

## Tests

```powershell
npm test
```

Results on 5 December 2026: 15 passed, 0 failed. They include a fixture copied from a live
Jupiter Perps response.

## Project structure

```text
docs/index.html, app.js, lib.js, style.css   the page and its maths
docs/METHOD.md, RESULTS.md, ROADMAP.md        method, results, roadmap
docs/assets/                                  banners, screenshot, social preview
tests/lib.test.js, tests/fixtures/            unit tests and a live API fixture
scripts/serve.js                              local static server
scripts/scan.js                               command-line top-trader scan
docs/scan-2026-12-05.json                     scan output used in this README
```

## Documentation

[Method](docs/METHOD.md) · [Results](docs/RESULTS.md) · [Roadmap](docs/ROADMAP.md) ·
[Changelog](CHANGELOG.md) · [Design notes](DESIGN.md)

## Roadmap

- Keep a history of scans to show how often top traders get close to liquidation.
- Show Jupiter's take-profit and stop-loss requests next to each position.
- Cross-margin and partial-liquidation modelling for hand-entered positions.

## Limits

- Only Jupiter Perps positions can be loaded by address. Other venues need manual entry.
- For hand-entered positions the maintenance margin is whatever you type; no venue's parameters are built in, and cross-margin, partial liquidation and liquidation fees are not modelled.
- The touch probability assumes no drift and constant volatility, uses CoinGecko's index price, and is a rough guide, not a forecast.
- Borrow rates are shown as the API returns them. Check Jupiter's documentation for the period they apply to.
- Not financial advice.

## Credits

Prices and positions: Jupiter Perps API. Volatility history: CoinGecko. Fonts: Gabarito, Atkinson
Hyperlegible and IBM Plex Mono (SIL Open Font License). This project was built with AI-assisted
coding. Every figure in this README comes from a test or a request in this repository and can be re-run.

## Licence

MIT. See [LICENSE](LICENSE).
