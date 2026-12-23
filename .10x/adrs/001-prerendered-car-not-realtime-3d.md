# ADR-001: Pre-rendered frames, not real-time 3D

**Status:** Accepted  **Date:** 2026-12-23  **Feature:** upshift-concept

## Context
The car is the page. It has to look like a studio photograph, hold 60fps on a mid-range phone and keep Lighthouse at 90+.

## Decision
Render with Blender Cycles offline. Ship AVIF stills per gear plus a short frame sequence drawn to a canvas on scroll. Vite, vanilla JS, GSAP core and Lenis. No framework.

## Alternatives considered
| Option | Why not |
|---|---|
| three.js / WebGL | Several MB of model and code, weaker paint and carbon, GPU cost on phones |
| Stock photos | Four matching shots of one car in four finishes do not exist; brand and customer rights |
| Video scrubbing | Seeking stutters on iOS |

## Consequences
Hotspot positions come from the same 3D camera, so labels sit on the panels. Changing the car means re-rendering (`render/all.sh`). The model is CC BY 4.0 and must stay credited.
