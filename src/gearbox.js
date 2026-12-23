import gsap from 'gsap';
import { $, $$, calm, clamp, pinned, portrait } from './env.js';

const LETTERS = ['P', 'R', 'N', 'D'];
/* A wipe with the hall's chevron as its leading edge. e runs 0..1. */
const chevron = (e) => { const x = -30 + e * 160; return `polygon(0 0,${x - 22}% 0,${x}% 50%,${x - 22}% 100%,0 100%)`; };

export function gearbox({ scrollTo, streaks, onGear }) {
  const root = $('.gearbox'), pin = pinned(root), knob = $('.knob'), gate = $('.gate'), box = $('.shifter');
  const radios = $$('.shifter button'), panels = $$('.gears article'), scenes = $$('.scenes picture');
  let g = -1, dragging = false, travel = 0, vertical = true, stick = { v: 0 }, wipe;

  const centre = (i) => pin.top + pin.len * (i + .5) / 4;
  const paint = () => { const d = stick.v * travel; knob.style.transform = vertical ? `translate3d(0,${d}px,0)` : `translate3d(${d}px,0,0)`; };

  function engage(i) {
    if (i === g) return;
    const from = g, dir = i > g ? 1 : -1; g = i;
    radios.forEach((r, k) => { r.setAttribute('aria-checked', k === i); r.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => { p.classList.toggle('on', k === i); p.inert = k !== i; });
    onGear(LETTERS[i]);
    if (!dragging) gsap.to(stick, { v: i / 3, duration: calm ? 0 : .5, ease: 'back.out(2.2)', overwrite: true, onUpdate: paint, onComplete: paint });
    wipe?.kill();
    scenes.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('was', k === from); s.style.clipPath = ''; });
    if (from < 0 || calm) { scenes.forEach((s) => s.classList.remove('was')); return; }
    streaks.burst(.85);
    const s = scenes[i], o = { e: 0 }, mir = dir < 0 ? 'scaleX(-1)' : '';
    const img = $('img', s); s.style.transform = mir; img.style.transform = mir; // same wipe, run backwards for a downshift
    s.style.clipPath = chevron(0);
    wipe = gsap.to(o, { e: 1, duration: .75, ease: 'power3.inOut', onUpdate: () => { s.style.clipPath = chevron(o.e); }, onComplete: () => { s.style.clipPath = s.style.transform = img.style.transform = ''; scenes[from].classList.remove('was'); } });
    const kids = panels[i].children;
    gsap.fromTo(kids, { x: dir * 130, skewX: dir * -11, opacity: 0 }, { x: 0, skewX: 0, opacity: 1, duration: .65, stagger: .055, ease: 'expo.out', overwrite: true, clearProps: 'all' });
  }
  const go = (i, focus) => { scrollTo(centre(i)); if (focus) radios[i].focus({ preventScroll: true }); };

  radios.forEach((r, i) => r.addEventListener('click', () => go(i)));
  box.addEventListener('keydown', (e) => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    const t = d ? g + d : e.key === 'Home' ? 0 : e.key === 'End' ? 3 : null;
    if (t === null) return; e.preventDefault(); if (t >= 0 && t < 4) go(t, true);
  });

  let grab = 0;
  knob.addEventListener('pointerdown', (e) => { dragging = true; knob.setPointerCapture(e.pointerId); gsap.killTweensOf(stick); grab = (vertical ? e.clientY : e.clientX) - stick.v * travel; e.preventDefault(); });
  knob.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const raw = clamp(((vertical ? e.clientY : e.clientX) - grab) / travel) * 3, n = Math.round(raw);
    stick.v = (n + Math.sign(raw - n) * Math.pow(Math.abs(raw - n) * 2, 2.2) / 2) / 3; // detents: heavy near a gear, light between
    paint(); if (n !== g) engage(n);
  });
  const drop = () => { if (!dragging) return; dragging = false; gsap.to(stick, { v: g / 3, duration: .35, ease: 'back.out(2.5)', onUpdate: paint }); scrollTo(centre(g), true); };
  knob.addEventListener('pointerup', drop); knob.addEventListener('pointercancel', drop);

  return {
    pin, go,
    open(i, service) {
      go(i); $$('.gears a.hit').forEach((a) => a.classList.remove('hit'));
      const a = $(`[data-service="${service}"]`, panels[i]); a?.classList.add('hit');
      setTimeout(() => a?.focus({ preventScroll: true }), calm ? 50 : 1500);
    },
    get gear() { return g; },
    measure() { pin.measure(); vertical = !portrait(); travel = vertical ? gate.offsetHeight - 60 : gate.offsetWidth - 54; paint(); },
    update(y) { if (!dragging && pin.near(y)) engage(clamp(Math.floor(pin.p(y) * 4), 0, 3)); else if (g < 0) engage(0); },
  };
}
