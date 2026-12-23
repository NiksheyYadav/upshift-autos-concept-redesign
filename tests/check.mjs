/* Behaviour checks against a running preview. npm run build && npm run preview, then npm test */
import { launch, URL_ } from './browser.mjs';
const b = await launch(); let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(`${c ? 'pass' : 'FAIL'}  ${n} ${x.slice(0, 260)}`); };
async function open(w, h, o = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, ...o }); const p = await c.newPage(); p.errs = [];
  p.on('pageerror', (e) => p.errs.push(e.message)); p.on('response', (r) => { const lost = /\/(img|assets)\//.test(r.url()) && /html/.test(r.headers()['content-type'] || ''); if (r.status() >= 400 || lost) p.errs.push(`${lost ? 'missing' : r.status()} ${new URL(r.url()).pathname}`); });
  await p.goto(URL_, { waitUntil: 'load' }); await p.waitForTimeout(700); return p;
}
const gear = (p) => p.locator('.shifter [aria-checked=true]').getAttribute('data-g').then(Number);
const at = (p, sel, k) => p.evaluate(([s, q]) => { const e = document.querySelector(s); scrollTo(0, e.getBoundingClientRect().top + scrollY + (e.offsetHeight - innerHeight) * q); }, [sel, k]);
const needle = (p) => p.evaluate(() => +document.querySelector('.g-needle').style.transform.match(/-?[\d.]+/)[0]);

async function desktop() {
  const p = await open(1440, 900);
  ok('desktop: needle starts at 0', Math.abs(await needle(p) + 135) < 1);
  for (let i = 0; i < 4; i++) { await at(p, '.gearbox', (i + .5) / 4); await p.waitForTimeout(500); ok(`desktop: scroll selects gear ${'PRND'[i]}`, await gear(p) === i); }
  await p.locator('.shifter [data-g="1"]').click(); await p.waitForTimeout(1900); ok('desktop: click R', await gear(p) === 1);
  await p.keyboard.press('ArrowDown'); await p.waitForTimeout(1900); ok('desktop: arrow key moves to N', await gear(p) === 2);
  ok('desktop: only one panel is reachable', await p.locator('.gears article:not([inert])').count() === 1);
  const k = await p.locator('.knob').boundingBox(), gate = await p.locator('.gate').boundingBox();
  await p.mouse.move(k.x + 36, k.y + 36); await p.mouse.down(); await p.mouse.move(k.x + 36, gate.y + gate.height - 30, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(700);
  ok('desktop: drag the lever to D', await gear(p) === 3);
  for (const [spot, g, svc] of [['bonnet', 0, 'paint-protection-film'], ['bumper', 1, 'carbon-fibre'], ['door', 2, 'paint-and-bodyshop'], ['wheel', 2, 'paint-and-bodyshop'], ['rear', 3, 'exhaust-systems']]) {
    await at(p, '.orbit', .95); await p.waitForTimeout(700); await p.locator(`[data-spot=${spot}]`).click(); await p.waitForTimeout(1900);
    ok(`desktop: ${spot} opens ${svc}`, await gear(p) === g && await p.evaluate((s) => document.activeElement?.dataset.service === s, svc));
  }
  const still = () => p.evaluate(() => { const c = document.querySelector('#orbit-canvas'), t = document.createElement('canvas'); t.width = 160; t.height = 90; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 160, 90); return [...x.getImageData(0, 0, 160, 90).data]; });
  // over a real network the pictures may still be arriving, so wait for all of them first
  await p.waitForFunction(() => performance.getEntriesByType('resource').filter((e) => e.name.includes('/orbit-l/') && e.responseEnd).length >= 63, null, { timeout: 30000 });
  const apart = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0), shots = [];
  for (const q of [.3995, .4, .4005]) { await at(p, '.orbit', q); await p.waitForTimeout(900); shots.push(await still()); }
  ok('desktop: car rests on a whole picture, not a blend', apart(shots[0], shots[1]) === 0 && apart(shots[1], shots[2]) === 0);
  await p.evaluate(() => scrollTo(0, 1e7)); await p.waitForTimeout(600); ok('desktop: needle ends at max', Math.abs(await needle(p) - 135) < 1);
  await p.fill('#car', 'BMW M340i 2023'); await p.locator('.quote fieldset label').nth(0).click(); await p.locator('.quote fieldset label').nth(3).click();
  const href = await p.locator('#send').getAttribute('href');
  ok('desktop: quote message', decodeURIComponent(href) === "https://wa.me/919800051117?text=Hi Upshift, I'd like a quote for paint protection and performance on my BMW M340i 2023. I'll send a photo next.", decodeURIComponent(href));
  ok('desktop: no errors or missing files', !p.errs.length, p.errs.join(' | '));
}
async function sizes() {
  for (const [w, h] of [[320, 640], [360, 780], [390, 844], [820, 1180], [844, 390], [1024, 768], [1920, 1080]]) {
    const p = await open(w, h, { isMobile: w < 1000, hasTouch: w < 1000 });
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    let clash = [];
    for (let i = 0; i < 4; i++) {
      await at(p, '.gearbox', (i + .5) / 4); await p.waitForTimeout(850);
      clash.push(...await p.evaluate(() => { const a = document.querySelector('.gears .on'), r = a.getBoundingClientRect(), s = document.querySelector('.shifter').getBoundingClientRect(), bar = 60, out = [];
        if (r.top < bar) out.push('text under header'); for (const l of a.querySelectorAll('h3,p,li a')) { const q = l.getBoundingClientRect(); if (q.right > innerWidth + 1 || q.bottom > innerHeight) out.push('off screen: ' + l.textContent.slice(0, 20)); if (q.left < s.right && q.right > s.left && q.top < s.bottom && q.bottom > s.top) out.push('over lever: ' + l.textContent.slice(0, 20)); } return out; }));
    }
    await at(p, '.orbit', .95); await p.waitForTimeout(700);
    clash.push(...await p.evaluate(() => { const L = [...document.querySelectorAll('.spots span')].map((e) => [e.textContent, e.getBoundingClientRect()]), out = [];
      const t = document.querySelector('.panels h2').getBoundingClientRect(); L.push(['title', t]);
      L.forEach(([n, a], i) => { if (a.left < 0 || a.right > innerWidth) out.push('label off screen: ' + n); L.slice(i + 1).forEach(([m, c]) => { if (a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top) out.push(`labels overlap: ${n} / ${m}`); }); }); return out; }));
    ok(`${w}x${h}: fits`, over === 0 && !clash.length && !p.errs.length, [over || '', ...new Set(clash), ...p.errs].filter(Boolean).join(' | ')); await p.context().close();
  }
}
async function calmMode() {
  const p = await open(1280, 800, { reducedMotion: 'reduce' });
  ok('reduced motion: road is a plain list', await p.evaluate(() => getComputedStyle(document.querySelector('.gantries')).flexDirection) === 'column');
  ok('reduced motion: no streaks', !(await p.locator('#streaks').isVisible()));
  await at(p, '.gearbox', .6); await p.waitForTimeout(300); ok('reduced motion: gears still change', await gear(p) === 2); ok('reduced motion: no errors', !p.errs.length, p.errs.join(' | '));
  const c = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } }), q = await c.newPage(); await q.goto(URL_);
  ok('no JavaScript: every service panel is visible', (await Promise.all([0, 1, 2, 3].map((i) => q.locator(`[data-panel="${i}"] h3`).isVisible()))).every(Boolean));
}
await Promise.all([desktop(), sizes(), calmMode()]);
await b.close(); console.log(bad ? `\n${bad} failed` : '\nall passed'); process.exit(bad ? 1 : 0);
