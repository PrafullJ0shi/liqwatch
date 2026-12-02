const test = require("node:test");
const assert = require("node:assert");
const L = require("../docs/lib.js");
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

test("isolated-margin liquidation price, long and short", () => {
  near(L.liquidationPrice({ side: "long", entry: 100, qty: 1, collateral: 10, mmr: 0.05 }), 90 / 0.95);
  near(L.liquidationPrice({ side: "short", entry: 100, qty: 1, collateral: 10, mmr: 0.05 }), 110 / 1.05);
});

test("equity at the liquidation price equals the maintenance requirement", () => {
  for (const side of ["long", "short"]) {
    const pos = { side, entry: 187.3, qty: 4.2, collateral: 61.5, mmr: 0.03 };
    const liq = L.liquidationPrice(pos);
    near(pos.collateral + L.pnl(pos, liq), pos.mmr * pos.qty * liq, 1e-7);
  }
});

test("a fully collateralised long with no maintenance margin cannot be liquidated above zero", () => {
  assert.strictEqual(L.liquidationPrice({ side: "long", entry: 100, qty: 1, collateral: 100, mmr: 0 }), 0);
});

test("distance is positive when safe and negative when past liquidation", () => {
  const p = { side: "long", entry: 100, qty: 1, collateral: 10, mmr: 0.05 };
  assert.ok(L.distanceToLiq(p, 100) > 0);
  assert.ok(L.distanceToLiq(p, 90) < 0);
});

test("normal CDF reference values", () => {
  near(L.normCdf(0), 0.5, 1e-6);
  near(L.normCdf(1.96), 0.975, 1e-3);
});

test("touch probability: at the barrier 1, far away tiny, grows with time, matches a hand value", () => {
  near(L.touchProbability(100, 100, 0.05, 1), 1);
  assert.ok(L.touchProbability(100, 50, 0.03, 1) < 1e-6);
  assert.ok(L.touchProbability(100, 90, 0.03, 7) > L.touchProbability(100, 90, 0.03, 1));
  near(L.touchProbability(100, 90, 0.05, 1), 0.0351, 2e-3);
});

test("volatility estimator recovers a known sigma from synthetic 5-minute data", () => {
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  const sig = 0.04, step = 300000, n = 20000; let p = 100; const s = [[0, p]];
  for (let i = 1; i <= n; i++) { p *= Math.exp(sig * Math.sqrt(step / 86400000) * gauss()); s.push([i * step, p]); }
  assert.ok(Math.abs(L.dailyVol(s) - sig) / sig < 0.05, "vol estimate " + L.dailyVol(s));
});

test("leverage ladder: higher leverage means a smaller move to liquidation", () => {
  const lad = L.leverageLadder("long", 0.05, [2, 5, 10, 20]);
  for (let i = 1; i < lad.length; i++) assert.ok(lad[i].moveToLiq < lad[i - 1].moveToLiq);
});

// Fixture copied from the documented response of GET /v1/positions (perps-api.jup.ag/v1/docs).
const SAMPLE = {
  asset: "SOL", assetMint: "So11111111111111111111111111111111111111112", collateralToken: "SOL",
  positionPubkey: "815wh1VLC8D7ZWMa3uB7GgjHFetANuML2dPrJiLV1nVF", side: "long", leverage: "21.30",
  sizeUsd: "1234567800", collateralUsd: "250000000", entryPriceUsd: "123450000",
  markPriceUsd: "125000000", liquidationPriceUsd: "113450000",
};

test("Jupiter Perps position is mapped with 6-decimal USD amounts and the venue's liquidation price", () => {
  const p = L.fromJupiterPosition(SAMPLE);
  assert.strictEqual(p.mkt, "SOL"); assert.strictEqual(p.side, "long");
  near(p.entry, 123.45); near(p.collateral, 250); near(p.venueLiq, 113.45);
  near(p.qty, 1234.5678 / 123.45, 1e-9);
  near(L.liqOf(p), 113.45);
  near(L.distanceOf(p, 125), (125 - 113.45) / 125);
});

test("a malformed Jupiter position is rejected instead of guessed", () => {
  assert.strictEqual(L.fromJupiterPosition({ ...SAMPLE, side: "flat" }), null);
  assert.strictEqual(L.fromJupiterPosition({ ...SAMPLE, entryPriceUsd: "0" }), null);
});

test("Solana address check", () => {
  assert.ok(L.isSolanaAddress("9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM"));
  assert.ok(!L.isSolanaAddress("0xabc"));
  assert.ok(!L.isSolanaAddress("9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWW0"));
});
