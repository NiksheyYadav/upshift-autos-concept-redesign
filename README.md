# Upshift Autos, concept redesign

A pitch concept by Nikshey Yadav. Not the live Upshift Autos site, and not commissioned by them.

**Concept preview:** https://upshift-autos-concept.netlify.app

## Run it

Needs Node 20.19 or newer.

    npm install
    npm run build
    npm run preview

Open http://localhost:4173. For editing, use `npm run dev` (http://localhost:5173).

## Check it

With the preview running:

    npm test          behaviour, seven screen sizes, reduced motion, no JavaScript
    npm run links     opens every link
    npm run smooth    frame rate while scrolling the whole page

The tests use your installed Chrome. Set `CHROME` to a browser path to use another.

## Before anyone else sees it

- The preview link is public, labelled as an unofficial concept and hidden from search engines. Contacting Upshift still needs Nikshey's yes.
- Netlify does not redeploy on push. Redeploy from Netlify, or link the repository there.
- `index.html` has `noindex, nofollow`. Keep it while this is a concept. It lowers the Lighthouse SEO score on purpose.
- The WhatsApp, phone and email links are Upshift's real ones. A message sent from this page reaches them.
- Sources for every fact and image: `docs/CONTENT-SOURCES.md`.

## Where things are

- `index.html`, `src/style.css`: content and look
- `src/gearbox.js`: the P R N D lever. `src/orbit.js`: the walk-round. `src/road.js`: the tracking road. `src/gauge.js`: the speedometer. `src/streaks.js`: speed lines
- `render/`, `tools/images.py`: how the car images were made. Needs the model file and Python with `bpy`; not needed to run the site
