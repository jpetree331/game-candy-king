// Balance test: a bot plays Candy Crown like a keen student (about 1.7 aimed
// clicks a second with hands or mittens; holds the vacuum and sweeps toward
// candy later; walks toward candy), buys upgrades between rounds, and stops
// when it is crowned. Runs at 8x game speed inside a sandboxed iframe.
//
//   npm run balance -- [maxRounds]

import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const MAX = Number(process.argv[2] || 40);
const SPEED = 8;
const html = readFileSync(new URL('../index.html', import.meta.url));
const PORT = 5393;
const server = createServer((req, res) => {
  if (req.url === '/host') {
    res.end(`<!doctype html><body style="margin:0"><iframe sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
      src="http://127.0.0.1:${PORT}/game" style="border:0;width:1366px;height:700px"></iframe></body>`);
  } else { res.setHeader('content-type', 'text/html'); res.end(html); }
});
await new Promise((r) => server.listen(PORT, r));
import { mkdirSync } from 'node:fs';
mkdirSync(new URL('./shots/', import.meta.url), { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage({ viewport: { width: 1366, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://localhost:${PORT}/host`);
await page.waitForTimeout(800);
const frame = page.frames()[1];

await frame.evaluate((SPEED) => {
  window.__candySpeed = SPEED;
  const G = window.__candy;
  const bot = { nextClick: 0, cx: 683, cy: 350, target: null, retarget: 0 };
  window.__bot = bot;
  function step() {
    try { inner(); } catch (e) { window.__botErr = String(e.stack || e); }
    requestAnimationFrame(step);
  }
  function inner() {
    const s = G.state();
    if (s.mode === 'play') {
      const run = s.run, st = run.st;
      if (bot.run !== run) { bot.run = run; bot.nextClick = 0; bot.retarget = 0; bot.target = null; }
      // Walk toward a candy-rich spot: the nearest candy outside the reach we already sweep.
      if (run.clock > bot.retarget || !bot.target) {
        let best = null, bd = 1e9;
        const near = st.autoR || 150;
        for (const c of run.candies) {
          const d = Math.hypot(c.x - run.px, c.y - run.py) - (c.ty.rare ? 400 : 0);
          if (d > near * 0.8 && d < bd) { bd = d; best = c; }
        }
        bot.target = best ? { x: best.x, y: best.y } : null;
        bot.retarget = run.clock + 0.7;
      }
      for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) G.key(k, false);
      // With hands or mittens a student mostly stands and clicks what is on screen.
      const onScreen = run.candies.filter((c) => c.x > s.camX && c.x < s.camX + s.VW && c.y > s.camY && c.y < s.camY + s.VH).length;
      const walk = st.tool >= 2 || onScreen < 12;
      if (bot.target && walk) {
        const dx = bot.target.x - run.px, dy = bot.target.y - run.py;
        if (Math.abs(dx) > 20) G.key(dx > 0 ? 'KeyD' : 'KeyA', true);
        if (Math.abs(dy) > 20) G.key(dy > 0 ? 'KeyS' : 'KeyW', true);
      }
      // Hand: aim at the candy nearest the cursor that is on screen.
      let aim = null, ad = 1e9;
      for (const c of run.candies) {
        const sx = c.x - s.camX, sy = c.y - s.camY;
        if (sx < 20 || sy < 60 || sx > s.VW - 20 || sy > s.VH - 20) continue;
        const d = Math.hypot(sx - bot.cx, sy - bot.cy);
        if (d < ad) { ad = d; aim = { x: sx, y: sy }; }
      }
      if (st.tool >= 2) {
        // Vacuum: hold the button and sweep the cursor toward candy at hand speed.
        if (aim) {
          const dx = aim.x - bot.cx, dy = aim.y - bot.cy, d = Math.hypot(dx, dy) || 1;
          const m = Math.min(d, 1100 / 60 * SPEED);
          bot.cx += dx / d * m; bot.cy += dy / d * m;
        }
        G.mouse(bot.cx, bot.cy, true);
      } else if (run.clock >= bot.nextClick && aim) {
        // ~1.7 clicks a second, landing within a few pixels (sometimes missing).
        const miss = Math.random() < 0.15 ? 30 : 4;
        bot.cx = aim.x + (Math.random() - 0.5) * miss; bot.cy = aim.y + (Math.random() - 0.5) * miss;
        G.mouse(bot.cx, bot.cy, true); G.click(); G.mouse(bot.cx, bot.cy, false);
        bot.nextClick = run.clock + 1 / 1.7;
      }
    }
  }
  requestAnimationFrame(step);
}, SPEED);

const log = [];
let crownedAt = 0, gameSeconds = 0;
for (let round = 1; round <= MAX; round++) {
  const before = await frame.evaluate(() => { window.__candy.start(); return window.__candy.state().run.tMax; });
  gameSeconds += before + 20; // plus ~20 s in the shop
  if ([1, 3, 7, 10].includes(round)) { await page.waitForTimeout(3500); await page.screenshot({ path: `tools/shots/candy-mid-r${round}.png` }); }
  await frame.waitForFunction(() => window.__candy.state().mode === 'shop', null, { timeout: 120000, polling: 200 });
  if (round === 1 || round === 6 || round === 14) await page.screenshot({ path: `tools/shots/candy-shop-r${round}.png` });
  const r = await frame.evaluate(() => {
    const G = window.__candy, s = G.state();
    const got = s.run.got;
    const bought = [];
    // Spend like a student: the next tool first, then the cheapest thing, until broke.
    for (let n = 0; n < 60; n++) {
      if (s.save.candy >= 250000 && !s.save.crowned) { G.buy('crown'); G.crownAs('Queen'); bought.push('CROWN'); break; }
      if (G.buy('tool')) { bought.push('tool' + s.save.up.tool); continue; }
      const opts = ['reach', 'boots', 'tooth', 'rain', 'clock', 'luck'].map((id) => ({ id, c: G.upCost(id) }))
        .filter((o) => o.c !== undefined && s.save.up[o.id] < ({ reach: 10, boots: 8, tooth: 12, rain: 8, clock: 5, luck: 6 })[o.id]).sort((a, b) => a.c - b.c);
      // Save up for the next tool when it is close.
      const nextTool = G.upCost('tool');
      if (nextTool && s.save.candy > nextTool * 0.5 && opts[0] && opts[0].c > s.save.candy - nextTool * 0.5) break;
      if (!opts.length || !G.buy(opts[0].id)) break;
      bought.push(opts[0].id);
    }
    return { got: Math.round(got), bank: Math.round(s.save.candy), tool: s.save.up.tool, up: { ...s.save.up }, crowned: s.save.crowned, bought: bought.join(',') };
  });
  log.push(r);
  console.log(`r${String(round).padStart(2)} got ${String(r.got).padStart(6)} bank ${String(r.bank).padStart(6)} tool ${r.tool} ${JSON.stringify(r.up)} ${r.bought}`);
  if (r.crowned) { crownedAt = round; break; }
}
console.log(crownedAt ? `CROWNED after ${crownedAt} rounds, about ${Math.round(gameSeconds / 60)} minutes of play` : 'not crowned');
console.log("errors:", errors.length ? errors : "none", "bot:", await frame.evaluate(() => window.__botErr || "ok"));
await browser.close();
server.close();
