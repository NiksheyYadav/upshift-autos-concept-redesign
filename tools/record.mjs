/* Pitch recording: steps the real page one frame at a time, so the clip is even on any machine.
   node tools/record.mjs out.mp4 [WxH] [fps]      needs ffmpeg and a preview on 4173 */
import { spawn } from 'node:child_process';
import { launch, URL_ } from '../tests/browser.mjs';
const [out, size = '1920x1080', rate = '60'] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number), fps = +rate, tall = H > W, dpr = tall ? 2.5 : W > 1500 ? 1.25 : 1;
const vw = Math.round(W / dpr), vh = Math.round(H / dpr);
const b = await launch(), c = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr });
await c.addInitScript(() => {
  let frozen = false, now = 0, base = 0, id = 1e6, rafs = [], timers = [];
  const pn = performance.now.bind(performance), dn = Date.now.bind(Date), raf = requestAnimationFrame.bind(window), st = setTimeout.bind(window), ct = clearTimeout.bind(window);
  performance.now = () => frozen ? now : pn(); Date.now = () => frozen ? Math.round(base + now) : dn();
  window.requestAnimationFrame = (f) => frozen ? (rafs.push([++id, f]), id) : raf((t) => frozen ? rafs.push([++id, f]) : f(t));
  window.cancelAnimationFrame = (i) => { rafs = rafs.filter((r) => r[0] !== i); };
  window.setTimeout = (f, ms = 0, ...a) => frozen ? (timers.push([++id, now + ms, () => f(...a)]), id) : st(f, ms, ...a);
  window.clearTimeout = (i) => { timers = timers.filter((t) => t[0] !== i); ct(i); };
  const cib = createImageBitmap.bind(window); window.__open = 0;
  window.createImageBitmap = (...a) => { window.__open++; return cib(...a).finally(() => { window.__open--; }); };
  window.__settled = async () => { while (window.__open) await new Promise((r) => st(r, 2)); };
  const css = new Map();
  window.__freeze = () => { now = pn(); base = dn() - now; frozen = true; };
  window.__step = (ms) => {
    now += ms;
    const due = timers.filter((t) => t[1] <= now); timers = timers.filter((t) => t[1] > now); due.forEach((t) => t[2]());
    const r = rafs; rafs = []; r.forEach((x) => x[1](now));
    for (const a of document.getAnimations()) {
      if (!css.has(a)) { a.pause(); css.set(a, 0); }
      const t = css.get(a) + ms, end = a.effect.getComputedTiming().endTime; css.set(a, t);
      if (t >= end) a.finish(); else a.currentTime = t;
    }
  };
});
const p = await c.newPage(); await p.goto(URL_, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
await p.evaluate(() => {
  const m = document.createElement('div'); m.id = '__cur'; m.style.cssText = 'position:fixed;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:#fff6;border:2px solid #fff;box-shadow:0 2px 10px #0006;z-index:9999;pointer-events:none;opacity:0';
  document.body.append(m); document.documentElement.style.scrollbarWidth = 'none'; window.__freeze();
});
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${W}:${H}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
let n = 0, cur = { x: vw * .7, y: vh * .8, o: 0, s: 1 };
const ease = (t) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, soft = (t) => t * t * (3 - 2 * t);
async function frame() {
  await p.evaluate(([ms, q]) => { const m = document.getElementById('__cur'); m.style.transform = `translate(${q.x}px,${q.y}px) scale(${q.s})`; m.style.opacity = q.o; window.__step(ms); return window.__settled(); }, [1000 / fps, cur]);
  const jpg = await p.screenshot({ type: 'jpeg', quality: 93 });
  if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r)); n++;
}
const run = async (sec, f = () => {}) => { const k = Math.round(sec * fps); for (let i = 1; i <= k; i++) { await f(i / k); await frame(); } };
const hold = (s) => run(s);
const yOf = (sel, q) => p.evaluate(([s, v]) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return r.top + scrollY + Math.max(0, e.offsetHeight - innerHeight) * v; }, [sel, q]);
async function scroll(sel, q, sec, e = ease) { const a = await p.evaluate(() => scrollY), z = await yOf(sel, q); await run(sec, (t) => p.evaluate((y) => scrollTo(0, y), a + (z - a) * e(t))); }
async function point(x, y, sec, down = false) { const a = { ...cur }; await run(sec, async (t) => { const k = soft(t); cur = { x: a.x + (x - a.x) * k, y: a.y + (y - a.y) * k, o: Math.min(1, a.o + t * 3), s: down ? .75 : 1 }; if (down) await p.mouse.move(cur.x, cur.y); }); await p.mouse.move(x, y); }
async function click(sel, sec = .6) { const r = await p.locator(sel).boundingBox(); await point(r.x + r.width / 2, r.y + r.height / 2, sec); cur.s = .7; await hold(.1); await p.mouse.down(); await p.mouse.up(); cur.s = 1; }
const fade = (o) => run(.25, (t) => { cur.o += (o - cur.o) * t; });

await hold(1.9);
await scroll('.orbit', .88, 5.6, soft);
await hold(1);
await click('[data-spot=bonnet]', .7);
await hold(2.7);
const k = await p.locator('.knob').boundingBox(), gate = await p.locator('.gate').boundingBox();
const kx = k.x + k.width / 2, ky = k.y + k.height / 2, run3 = tall ? gate.width - 54 : gate.height - 60;
await point(kx, ky, .6); await p.mouse.down();
for (const i of [1, 2, 3]) { await point(tall ? kx + run3 * i / 3 : kx, tall ? ky : ky + run3 * i / 3, .4, true); await hold(1.45); }
await p.mouse.up(); cur.s = 1; await fade(0); await hold(.9);
await scroll('.film', 0, 1.4); await hold(.8); await scroll('.film', 1, 1.6); await hold(.3);
await scroll('.road', 0, 1.1); await scroll('.road', 1, 5.6, (t) => t);
await scroll('.limits', 0, 1.2); await hold(.9);
await scroll('.workshop', 0, 1.2); await hold(.8);
await scroll('.quote', 0, 1.3); await hold(.3);
const chips = '.quote fieldset label';
await click(`${chips} >> nth=0`, .5); await click(`${chips} >> nth=2`, .4); await fade(0); await hold(1.6);
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close();
console.log(`${out}: ${n} frames, ${(n / fps).toFixed(1)} s`);
