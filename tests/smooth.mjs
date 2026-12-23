/* Scrolls the whole page with the wheel for 14 s and reports frame timing. Run it with nothing else busy.
   Default: the usual 60 Hz limit. UNCAPPED=1 opens a window without that limit, to see how far above 144 the page can go
   (on a machine with no screen: UNCAPPED=1 xvfb-run -a node tests/smooth.mjs). */
import { launch, URL_ } from './browser.mjs';
const free = !!process.env.UNCAPPED, b = await launch(free ? { headless: false, args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] } : {});
for (const [name, w, h, slow] of [['phone, processor slowed 4x', 390, 844, 4], ['desktop', 1440, 900, 1]]) {
  const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); await p.goto(URL_, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  const cdp = await c.newCDPSession(p); await cdp.send('Performance.enable'); if (slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
  const read = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  await p.evaluate(() => { window.D = []; window.L = []; let a = performance.now(); (function f(t) { D.push(t - a); a = t; requestAnimationFrame(f); })(a); new PerformanceObserver((l) => l.getEntries().forEach((e) => L.push(Math.round(e.duration)))).observe({ type: 'longtask' }); });
  await p.mouse.move(w / 2, h / 2); const m0 = await read(), total = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const t0 = Date.now(); let sent = 0; while (Date.now() - t0 < 14000) { const want = total * Math.min(1, (Date.now() - t0) / 13500); await p.mouse.wheel(0, want - sent); sent = want; await p.waitForTimeout(16); }
  const m1 = await read(), { D, L, y } = await p.evaluate(() => ({ D: D.slice(5), L, y: scrollY })), s = [...D].sort((x, z) => x - z), n = D.length;
  const per = (k) => ((m1[k] - m0[k]) * 1000 / n).toFixed(2);
  console.log(`${name}: ${(1000 * n / D.reduce((x, z) => x + z)).toFixed(1)} fps average, 95th percentile frame ${s[Math.floor(n * .95)].toFixed(1)} ms, worst ${s.at(-1).toFixed(0)} ms, within a 144 Hz refresh (6.94 ms) ${(s.filter((d) => d <= 6.95).length / n * 100).toFixed(1)}%, long tasks ${L.length} [${L.slice(0, 8)}], per frame: script ${per('ScriptDuration')} ms, style ${per('RecalcStyleDuration')} ms, layout ${per('LayoutDuration')} ms, reached ${(y / total * 100).toFixed(0)}%`);
  await c.close();
}
await b.close();
