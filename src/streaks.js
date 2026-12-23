import { calm, clamp } from './env.js';

/* Long-exposure light trails. Length follows scroll speed; a gear change adds a burst. */
const COL = ['255,241,220', '255,176,46', '255,74,58', '255,241,220'];
export function streaks(canvas) {
  if (calm) return { burst() {}, draw() {} };
  const c = canvas.getContext('2d');
  let w, h, energy = 0, kick = 0, dirty = false;
  const n = 54;
  const S = Array.from({ length: n }, (_, i) => ({ a: (i + Math.random() * .8) / n * Math.PI * 2, r: Math.random(), k: .5 + Math.random(), y: Math.random(), col: COL[i % 4], t: .8 + Math.random() * 2.2 }));
  const size = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; };
  size(); addEventListener('resize', size);
  return {
    burst(v = 1) { kick = Math.max(kick, v); },
    draw(velocity, mode, dt) {
      const target = clamp((Math.abs(velocity) - 9) / 60);
      energy += (target - energy) * (1 - Math.exp(-dt * 9));
      kick *= Math.exp(-dt * 4.2);
      const e = Math.min(1, energy + kick);
      if (e < .02) { if (dirty) { c.clearRect(0, 0, w, h); dirty = false; } return; }
      dirty = true; c.clearRect(0, 0, w, h); c.lineCap = 'round';
      const dir = velocity < 0 && kick < .1 ? -1 : 1;
      const m = Math.hypot(w, h) * .62, cx = w * .5, cy = h * .46;
      for (const s of S) {
        s.r = (s.r + dir * dt * (.35 + e * 2.1) * s.k + 1) % 1;
        const len = e * s.k * (mode === 'road' ? w * .34 : m * .30);
        let x1, y1, x2, y2, fade;
        if (mode === 'road') {
          x1 = w * 1.2 - s.r * w * 1.5; y1 = y2 = s.y * h; x2 = x1 + len; fade = .55;
        } else {
          const r1 = m * (.34 + s.r * .8), r2 = r1 + len, cs = Math.cos(s.a), sn = Math.sin(s.a);
          x1 = cx + cs * r1; y1 = cy + sn * r1; x2 = cx + cs * r2; y2 = cy + sn * r2; fade = clamp(s.r * 2.4) * .8;
        }
        const g = c.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(0, `rgba(${s.col},0)`); g.addColorStop(1, `rgba(${s.col},${(fade * e).toFixed(3)})`);
        c.strokeStyle = g; c.lineWidth = s.t * (1 + e); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      }
    },
  };
}
