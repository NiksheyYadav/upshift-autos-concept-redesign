export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const portrait = () => innerWidth <= innerHeight;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
/** Progress 0..1 of a tall section whose stage is pinned while it scrolls past. */
export function pinned(el) {
  const m = { top: 0, len: 1 };
  m.measure = () => { m.top = el.getBoundingClientRect().top + scrollY; m.len = Math.max(1, el.offsetHeight - innerHeight); };
  m.p = (y) => (y - m.top) / m.len;
  m.near = (y) => y > m.top - innerHeight * 1.2 && y < m.top + m.len + innerHeight * 1.2;
  return m;
}
