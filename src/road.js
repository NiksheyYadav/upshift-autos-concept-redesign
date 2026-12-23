import { $, $$, calm, clamp, pinned } from './env.js';

/* The road: scroll distance is road distance, for the signs, the lane markings and the wheels alike. */
export function road() {
  const root = $('.road'), pin = pinned(root), track = $('.gantries'), dashes = $('.dashes'), via = $('.viaduct'), car = $('.runner'), wheels = $$('.wheel');
  if (calm) return { pin, measure() { pin.measure(); }, update() {} };
  let gap, dist, wheelR, lean = 0;
  // wheel centres and size as a share of the render, measured from it by tools/images.py
  import('./wheels.json').then(({ default: W }) => wheels.forEach((el, i) => { const [cx, cy, d] = W[i]; el.style.cssText = `left:${(cx - d / 2) * 100}%;top:${(cy - d * 1600 / 600 / 2) * 100}%;width:${d * 100}%`; }));
  return {
    pin,
    measure() { pin.measure(); gap = track.children[0].offsetWidth; dist = gap * 6; wheelR = car.offsetWidth * .078; },
    update(y, dt, v) {
      if (!pin.near(y)) return;
      const raw = pin.p(y), p = clamp(raw), x = p * dist;
      track.style.transform = `translate3d(${(innerWidth - gap) / 2 - x}px,0,0)`;
      dashes.style.transform = `translate3d(${-((x * 1.25) % 240)}px,0,0)`;
      via.style.transform = `translate3d(${-((x * .28) % 520)}px,0,0)`;
      lean += (clamp(v / 70, -1, 1) - lean) * (1 - Math.exp(-dt * 6));
      // pulls away at the start, rolls out of frame once delivered
      const inOut = raw < 0 ? raw * innerWidth * 1.1 : 0;
      car.style.transform = `translate3d(${inOut + lean * innerWidth * .06}px,0,0) rotate(${-lean * .9}deg)`;
      const deg = (x + inOut) / wheelR * 57.3;
      const smear = clamp((Math.abs(v) - 5) / 22).toFixed(2);
      for (const w of wheels) { w.children[0].style.transform = `rotate(${deg % 360}deg)`; w.children[1].style.opacity = smear; }
    },
  };
}
