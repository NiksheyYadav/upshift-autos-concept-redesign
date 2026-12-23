# Built
Vite, GSAP core and Lenis, no framework. Scroll position is the single source of truth: lever, clicks, keys and drags all resolve to a scroll position, so they cannot disagree.
# Changed from the first plan
- Hotspot labels sit in measured rows on phones, because fixed offsets collided.
- Upshift's YouTube link was left out: it returns 404.
- "Armour you can't see" became "Armour you barely see": their PPF page says a fine edge line can show.
# 144 Hz
- All easing uses elapsed time, so speed is the same at any refresh rate.
- The walk-round has 63 desktop and 47 phone pictures, blended while turning and settled on a whole picture at rest.
- Only pictures near the current position stay decoded.
# Known limits
- One car model stands in for all jobs. Real Upshift photos, with permission, would be stronger.
- Paths assume the site is served from the root of a domain.
