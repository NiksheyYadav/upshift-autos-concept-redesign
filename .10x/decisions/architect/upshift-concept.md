# Architecture
One HTML page. `src/main.js` starts Lenis and one animation loop; each section module exposes `update(scrollY)`.
- `orbit.js` frame sequence and hotspots, `gearbox.js` lever and scenes, `road.js` gantries, `streaks.js` canvas, `gauge.js` speedometer, `quote.js` message builder.
- Scroll position is the single source of truth. Nothing hijacks it.
- `prefers-reduced-motion`: no Lenis, no streaks, no frame sequence, road becomes a list, gears swap instantly.
- Without JavaScript every section is readable in order.
