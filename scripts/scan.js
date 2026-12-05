#!/usr/bin/env node
// Scan this week's Jupiter Perps top-trader wallets and summarise how close their open
// positions are to liquidation. Same logic as the page's board, run from the command line.
// usage: node scripts/scan.js [--json out.json]
"use strict";
const L = require("../docs/lib.js");
const PERPS = "https://perps-api.jup.ag/v1";
const MARKETS = { SOL: Object.keys(L.MINTS).find((m) => L.MINTS[m] === "SOL"),
  BTC: Object.keys(L.MINTS).find((m) => L.MINTS[m] === "BTC"), ETH: Object.keys(L.MINTS).find((m) => L.MINTS[m] === "ETH") };

async function getJSON(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(url);
    if (r.ok) return r.json();
    if (r.status !== 429 && r.status < 500) throw new Error(url + " " + r.status);
    await new Promise((s) => setTimeout(s, 1500 * (i + 1)));
  }
  throw new Error(url + " failed after retries");
}

(async () => {
  const year = new Date().getUTCFullYear();
  const prices = {}, lists = [];
  for (const [k, mint] of Object.entries(MARKETS)) {
    prices[k] = Number((await getJSON(PERPS + "/market-stats?mint=" + mint)).price);
    lists.push(await getJSON(PERPS + "/top-traders?marketMint=" + mint + "&year=" + year + "&week=current"));
  }
  const owners = L.topTraderOwners(lists);
  const wp = []; let failed = 0;
  for (let i = 0; i < owners.length; i += 4) {
    const chunk = await Promise.all(owners.slice(i, i + 4).map(async (owner) => {
      try { return { owner, dataList: (await getJSON(PERPS + "/positions?walletAddress=" + owner)).dataList || [] }; }
      catch (e) { failed++; return { owner, dataList: [] }; }
    }));
    wp.push(...chunk);
  }
  const raw = wp.reduce((n, w) => n + w.dataList.length, 0);
  const rows = L.boardRows(wp, prices);
  const within = (x) => rows.filter((r) => r.distance <= x).length;
  const summary = {
    scannedAt: new Date().toISOString(), prices, wallets: owners.length, walletsFailed: failed,
    walletsWithPositions: wp.filter((w) => w.dataList.length).length,
    positionsReturned: raw, positionsMapped: rows.length,
    within5pct: within(0.05), within10pct: within(0.10), within20pct: within(0.20),
    nearest: rows.slice(0, 5).map((r) => ({ wallet: r.owner.slice(0, 4) + "..." + r.owner.slice(-4), market: r.pos.mkt, side: r.pos.side,
      sizeUsd: Math.round(r.pos.sizeUsd), leverage: r.pos.leverage, liq: r.pos.venueLiq, price: r.price, distancePct: +(r.distance * 100).toFixed(2) })),
  };
  console.log(JSON.stringify(summary, null, 2));
  const i = process.argv.indexOf("--json");
  if (i > 0) require("node:fs").writeFileSync(process.argv[i + 1], JSON.stringify(summary, null, 2) + "\n");
})().catch((e) => { console.error(e.message); process.exit(1); });
