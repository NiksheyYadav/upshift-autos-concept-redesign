import gsap from 'gsap';
import Lenis from 'lenis';
import { $$, calm, seg } from './env.js';
import { gauge } from './gauge.js';
import { gearbox } from './gearbox.js';
import { orbit } from './orbit.js';
import { quote } from './quote.js';
import { road } from './road.js';
import { streaks } from './streaks.js';

const lenis = calm ? null : new Lenis({ autoRaf: false, lerp: .11, anchors: true });
const scrollTo = (y, immediate = false) => {
  if (lenis) lenis.scrollTo(y, immediate ? { immediate: true } : { duration: 1.35, easing: (t) => (t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2) });
  else window.scrollTo(0, y);
};
const fx = streaks(document.querySelector('#streaks'));
const dial = gauge();
const box = gearbox({ scrollTo, streaks: fx, onGear: () => {} });
const walk = orbit({ onSpot: (g, s) => { fx.burst(1); box.open(g, s); } });
const drive = road();
quote();

/* Headings and rows pull up from the right like a car arriving: fast, then settling. */
const movers = calm ? [] : $$('[data-drive]').map((el) => ({ el, y: 0, last: -1 }));
function measure() {
  walk.measure(); box.measure(); drive.measure();
  movers.forEach((m) => { m.el.style.transform = ''; m.y = m.el.getBoundingClientRect().top + scrollY; m.last = -1; });
}
function arrive(y) {
  for (const m of movers) {
    const t = seg(y + innerHeight * 1.02 - m.y, 0, innerHeight * .5), k = (1 - t) ** 3;
    if (Math.abs(k - m.last) < .0004) continue; m.last = k;
    m.el.style.transform = k ? `translate3d(${k * 62}vw,0,0) skewX(${-k * 16}deg)` : '';
  }
}
let prev = scrollY, speed = 0;
function tick(time, ms) {
  const dt = Math.min(ms, 50) / 1000;
  lenis?.raf(time * 1000);
  // speed in pixels per 1/60 s, averaged over about 25 ms: browsers round scrollY, which would jitter at 144 Hz
  const y = scrollY; speed += ((y - prev) / Math.max(dt, .001) / 60 - speed) * (1 - Math.exp(-dt * 40)); prev = y; const v = Math.abs(speed) < .05 ? 0 : speed;
  walk.update(y, dt); box.update(y); drive.update(y, dt, v); arrive(y);
  dial.set(y / Math.max(1, document.documentElement.scrollHeight - innerHeight));
  const r = drive.pin, inGears = y >= box.pin.top - innerHeight * .5 && y < box.pin.top + box.pin.len + innerHeight * .5;
  dial.gear(inGears ? 'PRND'[Math.max(0, box.gear)] : y >= r.top - innerHeight * .5 && y < r.top + r.len + innerHeight ? 'D' : 'P');
  fx.draw(v, r.p(y) > -.02 && r.p(y) < 1.02 ? 'road' : 'warp', dt);
}
measure();
gsap.ticker.lagSmoothing(0);
gsap.ticker.add(tick);
let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(measure, 120); });
document.fonts?.ready.then(measure);
const boot = () => { measure(); (window.requestIdleCallback || setTimeout)(() => walk.start()); };
document.readyState === 'complete' ? boot() : addEventListener('load', boot);
