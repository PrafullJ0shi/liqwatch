// liqwatch core maths. No dependencies; works in the browser (window.LiqWatch) and in Node.
(function (root) {
  "use strict";

  // Standard normal CDF (Abramowitz-Stegun 7.1.26 via erf).
  function erf(x) {
    const s = x < 0 ? -1 : 1;
    x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  }
  function normCdf(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }

  // Isolated-margin liquidation price.
  // side: "long" | "short"; entry: price; qty: base units; collateral: USD margin left in the
  // position after fees and funding already paid; mmr: maintenance margin rate (0.05 = 5% of notional).
  // Long:  collateral + qty*(P-entry) = mmr*qty*P
  // Short: collateral + qty*(entry-P) = mmr*qty*P
  function liquidationPrice({ side, entry, qty, collateral, mmr }) {
    if (!(entry > 0 && qty > 0 && collateral > 0 && mmr >= 0 && mmr < 1)) return NaN;
    if (side === "long") {
      const p = (qty * entry - collateral) / (qty * (1 - mmr));
      return Math.max(p, 0);
    }
    if (side === "short") return (qty * entry + collateral) / (qty * (1 + mmr));
    return NaN;
  }

  function pnl({ side, entry, qty }, price) {
    return (side === "long" ? price - entry : entry - price) * qty;
  }

  // Distance from the current price to liquidation, as a fraction of the current price.
  // Positive means still safe; zero or negative means already past the liquidation price.
  function distanceToLiq(pos, price) {
    const liq = liquidationPrice(pos);
    if (!isFinite(liq)) return NaN;
    return pos.side === "long" ? (price - liq) / price : (liq - price) / price;
  }

  // Daily volatility (standard deviation of log returns, scaled to one day) from a price series
  // of [timestampMs, price] pairs. Uses the actual sampling interval so it works for 5-minute data.
  function dailyVol(series) {
    if (!series || series.length < 10) return NaN;
    const r = [];
    for (let i = 1; i < series.length; i++) {
      const dt = (series[i][0] - series[i - 1][0]) / 86400000;
      if (dt <= 0) continue;
      r.push({ x: Math.log(series[i][1] / series[i - 1][1]), dt });
    }
    // variance per day = sum(x^2) / sum(dt)  (zero-mean estimator)
    let sx2 = 0, sdt = 0;
    for (const o of r) { sx2 += o.x * o.x; sdt += o.dt; }
    return Math.sqrt(sx2 / sdt);
  }

  // Probability that price touches the liquidation level at any point within `days`,
  // for a driftless geometric random walk with daily volatility `sigmaDay`.
  // Reflection principle: P = 2 * N( -|ln(L/P0)| / (sigma*sqrt(T)) ).
  // This is a simple model, not a forecast: real prices jump and volatility changes.
  function touchProbability(price, liq, sigmaDay, days) {
    if (!(price > 0) || !(sigmaDay > 0) || !(days > 0)) return NaN;
    if (!(liq > 0)) return 0;
    const d = Math.abs(Math.log(liq / price));
    return Math.min(1, 2 * normCdf(-d / (sigmaDay * Math.sqrt(days))));
  }

  // Price move (as a fraction) that would trigger liquidation, shown on a ladder of leverage.
  function leverageLadder(side, mmr, levels) {
    return levels.map((L) => {
      const entry = 100, qty = 1, collateral = (entry * qty) / L;
      const liq = liquidationPrice({ side, entry, qty, collateral, mmr });
      return { leverage: L, liq, moveToLiq: side === "long" ? (entry - liq) / entry : (liq - entry) / entry };
    });
  }


  // ---- Jupiter Perps API (read-only, no key) -------------------------------------------
  // USD amounts in the API are strings with 6 decimals ("123450000" = 123.45).
  function usd6(v) { return v === undefined || v === null || v === "" ? NaN : Number(v) / 1e6; }

  // Turn one entry of GET https://perps-api.jup.ag/v1/positions?walletAddress=... into a
  // liqwatch position. The venue's own liquidation price is kept, and used instead of the
  // generic formula, because it includes borrow fees and the venue's own parameters.
  function fromJupiterPosition(j) {
    const entry = usd6(j.entryPriceUsd), sizeUsd = usd6(j.sizeUsd);
    const side = String(j.side || "").toLowerCase();
    if (!(entry > 0) || !(sizeUsd > 0) || (side !== "long" && side !== "short")) return null;
    return {
      id: "jup-" + j.positionPubkey,
      source: "jupiter",
      mkt: String(j.asset || "").toUpperCase().replace(/^WBTC$/, "BTC"),
      side,
      entry,
      qty: sizeUsd / entry,
      collateral: usd6(j.collateralUsd),
      mmr: NaN,
      venueLiq: usd6(j.liquidationPriceUsd),
      leverage: Number(j.leverage),
      alert: 10,
    };
  }

  // Liquidation price of a position: the venue's figure when we have one, else the formula.
  function liqOf(pos) {
    return pos.venueLiq > 0 ? pos.venueLiq : liquidationPrice(pos);
  }
  function distanceOf(pos, price) {
    const liq = liqOf(pos);
    if (!isFinite(liq)) return NaN;
    return pos.side === "long" ? (price - liq) / price : (liq - price) / price;
  }

  // Basic check that a string looks like a Solana address (base58, 32 bytes -> 32 to 44 chars).
  function isSolanaAddress(s) {
    return typeof s === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
  }

  const api = { usd6, fromJupiterPosition, liqOf, distanceOf, isSolanaAddress, normCdf, liquidationPrice, pnl, distanceToLiq, dailyVol, touchProbability, leverageLadder };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LiqWatch = api;
})(typeof window !== "undefined" ? window : globalThis);
