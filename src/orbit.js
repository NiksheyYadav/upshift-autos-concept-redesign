import { $, $$, calm, clamp, pinned, portrait, seg } from './env.js';
import anchors from './anchors.json';

const SETS = { l: { n: 63, w: 1440, h: 810, max: 1920 }, p: { n: 47, w: 720, h: 1184, max: 900 } };

export function orbit({ onSpot }) {
  const root = $('.orbit'), stage = $('.stage', root), media = $('#orbit-media'), cv = $('#orbit-canvas'), hero = $('.hero');
  const ctx = cv.getContext('2d', { alpha: false }), pin = pinned(root), spots = $$('#spots button');
  const frames = { l: [], p: [] };
  let key, box, shown = -1, cur = 0, spotAt = -1, lastY = -1, rest = 0, arrived = false, heroOff = null;

  /* Files arrive coarse-to-fine, so scrubbing works early. They stay compressed; only pictures near the
     current position are decoded, plus every 8th as a fallback, which keeps memory flat on phones. */
  const files = { l: [], p: [] }, busy = { l: new Set(), p: new Set() }, SPAN = 11;
  const keep = (k, i, at) => Math.abs(i - at) <= SPAN || i % 8 === 0 || i === SETS[k].n - 1;
  async function decode(k, i) {
    if (frames[k][i] || busy[k].has(i) || !files[k][i]) return;
    busy[k].add(i);
    try {
      const bmp = await createImageBitmap(files[k][i]);
      if (k === key && keep(k, i, cur)) { frames[k][i] = bmp; shown = -1; } else bmp.close();
    } catch { files[k][i] = null; } // a missing frame falls back to its neighbour
    busy[k].delete(i);
  }
  function tend() {
    const a = frames[key], at = Math.round(cur);
    for (let d = 0; d <= SPAN; d++) { decode(key, at + d); decode(key, at - d); }
    a.forEach((b, i) => { if (b && Math.abs(i - at) > SPAN + 3 && !keep(key, i, at)) { b.close(); a[i] = undefined; } });
  }
  async function load(k) {
    if (files[k].started) return; files[k].started = true;
    const n = SETS[k].n, order = calm ? [n - 1, 0] : [n - 1];
    if (!calm) for (const step of [8, 4, 2, 1]) for (let i = 0; i < n; i += step) if (!order.includes(i)) order.push(i);
    const work = async () => {
      while (order.length) {
        const i = order.shift();
        try { files[k][i] = await (await fetch(`/img/orbit-${k}/${String(i).padStart(2, '0')}.avif`)).blob(); } catch { continue; }
        if (keep(k, i, cur)) await decode(k, i);
      }
    };
    await Promise.all([work(), work(), work(), work()]);
  }
  const nearest = (a, i) => { for (let d = 0; d < 64; d++) { if (a[i - d]) return i - d; if (a[i + d]) return i + d; } return -1; };

  function measure() {
    pin.measure(); key = portrait() ? 'p' : 'l';
    box = { w: media.offsetWidth, h: media.offsetHeight };
    const s = SETS[key], q = Math.min(devicePixelRatio, s.max / box.w);
    cv.width = Math.round(box.w * q); cv.height = Math.round(box.h * q); shown = spotAt = -1;
    if (started) load(key);
  }
  function map([x, y], f) {
    const s = SETS[key], k = Math.max(box.w / s.w, box.h / s.h), ox = (s.w * k - box.w) * f, oy = (s.h * k - box.h) / 2;
    return [x / 100 * s.w * k - ox, y / 100 * s.h * k - oy];
  }
  function place() {
    const P = key === 'p', at = Object.fromEntries(spots.map((b) => [b.dataset.spot, map(anchors[key][b.dataset.spot], 1)]));
    // Each label: stem length, below the point?, sideways nudge. Phones line labels up in rows clear of each other.
    let L = { bonnet: [150, 0, -70], bumper: [44, 1, -120], door: [118, 0, -40], wheel: [70, 1, -90], rear: [66, 0, -110] };
    const short = !P && box.h < 620;
    if (short) L = { bonnet: [40, 0, -30], bumper: [0, 1, -30], door: [40, 0, -14], wheel: [0, 1, -22], rear: [22, 0, -14] };
    if (P) {
      const wide = (n) => spots.find((b) => b.dataset.spot === n).lastElementChild.offsetWidth, row = at.bumper[1] + 58;
      const to = (n, left) => Math.max(8, Math.min(box.w - 8 - wide(n), left)) - at[n][0] + 22;
      L = {
        bonnet: [30, 0, to('bonnet', at.bonnet[0] - 80)], door: [44, 0, to('door', at.door[0] - 50)],
        rear: [row - at.rear[1] - 33, 1, to('rear', 0)], bumper: [25, 1, to('bumper', box.w)],
        wheel: [row + 60 - at.wheel[1] - 33, 1, to('wheel', at.wheel[0] - 70)],
      };
    }
    spots.forEach((b, i) => {
      const [x, y] = at[b.dataset.spot], [stem, down, nudge] = L[b.dataset.spot];
      b.style.cssText = `--i:${i};--stem:${stem.toFixed(1)}px;--nudge:${nudge.toFixed(1)}px;transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      b.classList.toggle('down', !!down);
    });
  }
  function draw(f) {
    const s = SETS[key], a = frames[key], lo = Math.min(s.n - 1, Math.floor(f)), mix = f - lo;
    const pair = a[lo] && (mix < .004 || a[lo + 1]), i = pair ? lo : nearest(a, Math.round(f)); if (i < 0) return;
    const at = pair ? f : i; if (Math.abs(at - shown) < .004) return;
    const t = seg(f / (s.n - 1), 0, 1), focal = .5 + .5 * t * t * (3 - 2 * t);
    const k = Math.max(cv.width / s.w, cv.height / s.h), W = s.w * k, H = s.h * k, x = -(W - cv.width) * focal, y = -(H - cv.height) / 2;
    ctx.drawImage(a[i], x, y, W, H);
    // blend into the next picture, so a fast screen gets a new image on every refresh
    if (pair && mix >= .004) { ctx.globalAlpha = mix; ctx.drawImage(a[lo + 1], x, y, W, H); ctx.globalAlpha = 1; }
    shown = at; cv.classList.add('live');
  }
  spots.forEach((b) => b.addEventListener('click', () => onSpot(+b.dataset.gear, b.dataset.service)));

  let started = false;
  return {
    pin,
    start() { started = true; load(key); },
    measure() { measure(); place(); },
    update(y, dt) {
      if (!pin.near(y)) return;
      const p = clamp(pin.p(y));
      let goal = calm ? (p > .3 ? SETS[key].n - 1 : 0) : seg(p, .07, .74) * (SETS[key].n - 1);
      // blends look like motion blur while turning, but soft at rest: once scrolling stops, settle on a whole picture
      rest = y === lastY ? rest + dt : 0; lastY = y; if (rest > .06) goal = Math.round(goal);
      cur += (goal - cur) * (calm ? 1 : 1 - Math.exp(-dt * 14)); if (Math.abs(goal - cur) < .01) cur = goal;
      if (started && Math.round(cur) !== spotAt) { spotAt = Math.round(cur); tend(); }
      if (cur > 0 || shown >= 0) draw(cur);
      const off = calm ? (p > .3 ? 1 : 0) : seg(p, .04, .26);
      if (off !== heroOff) {
        heroOff = off;
        hero.style.transform = off ? `translate3d(${-off * off * 118}vw,0,0) skewX(${off * 14}deg)` : '';
        hero.style.visibility = off >= 1 ? 'hidden' : '';
      }
      const a = p > (calm ? .3 : .73);
      if (a !== arrived) { arrived = a; stage.classList.toggle('arrived', a); }
    },
  };
}
