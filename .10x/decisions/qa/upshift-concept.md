# QA, 23 December 2026, production build on localhost
| Check | Result |
| --- | --- |
| Behaviour, 29 checks (`npm test`) | all pass |
| Screen sizes | 320x640, 360x780, 390x844, 820x1180, 844x390, 1024x768, 1920x1080 |
| Lighthouse phone and desktop | performance 100, accessibility 100, best practices 100, SEO 66 |
| SEO without the deliberate noindex audit | 100 |
| Scroll, desktop | 60.0 fps, worst frame 17 ms, no long tasks |
| Scroll, phone size with processor slowed 4x | 59.5 fps, worst frame 33 ms, no long tasks |
| Reduced motion, no JavaScript | content all readable |

Measured in Chromium in a cloud container, not on a real phone. Safari and Firefox were not tested.
Bugs found and fixed: hotspot labels overlapping on phones, road sign over text on short phones, logo lost over the strip lights, long heading over the car.
