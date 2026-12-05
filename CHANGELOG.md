# Changelog

## 0.3.0: 5 December 2026

- Fix: read the live Jupiter Perps `positions` format (plain decimal fields and `marketMint`). 0.2.0 only parsed the older documented sample, so live positions were dropped.
- New: board of this week's top-trader positions nearest to liquidation, with a Watch button.
- New: `scripts/scan.js`, the same scan from the command line, and its 5 December output.
- Tests: 15 (was 11), including a fixture copied from a live response.

## 0.2.0: 2 December 2026

- Load open Jupiter Perps positions for any Solana wallet address (read-only, public API).
- Use Jupiter Perps `market-stats` as the price source, with Jupiter Price API and CoinGecko as fallbacks.
- Show Jupiter Perps open fee and borrow rates per market.
- Remove the JUP market, which has no perpetual on Jupiter Perps.
- README, docs, banners, social preview, sitemap and robots.txt. Tests moved to `node --test`.

## 0.1.0: 2 December 2026

- First version: manual positions, liquidation price, distance, touch probability, alerts, leverage table.
