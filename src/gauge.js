import { $, clamp } from './env.js';

/* Speedometer: the needle runs from 0 to max as the page scrolls. The hub shows the current gear. */
export function gauge() {
  const needle = $('.g-needle'), fill = $('.g-fill'), gear = $('.g-gear');
  $('.g-ticks').innerHTML = Array.from({ length: 11 }, (_, i) => `<path d="M60 ${i % 5 ? 15 : 15}V${i % 5 ? 20 : 25}" transform="rotate(${-135 + i * 27} 60 60)"/>`).join('');
  let last = -1, letter = 'P';
  return {
    set(p) {
      p = clamp(p); if (Math.abs(p - last) < .00005) return; last = p;
      needle.style.transform = `rotate(${-135 + p * 270}deg)`;
      fill.style.strokeDasharray = `${(p * 100).toFixed(2)} 200`;
    },
    gear(l) { if (l !== letter) gear.textContent = letter = l; },
  };
}
