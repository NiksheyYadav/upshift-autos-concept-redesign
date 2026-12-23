# QA, 23 December 2026, production build on localhost
| Check | Result |
| --- | --- |
| Behaviour, 30 checks (`npm test`) | all pass |
| Screen sizes | 320x640, 360x780, 390x844, 820x1180, 844x390, 1024x768, 1920x1080 |
| Lighthouse phone and desktop | performance 100, accessibility 100, best practices 100, SEO 66 |
| SEO without the deliberate noindex audit | 100 |
| Scroll at a 60 Hz limit | desktop 60.0 fps, phone size with processor slowed 4x 57.9 fps, no long tasks |
| Scroll with the limit removed, no graphics card | desktop 312 fps average, 92% of frames inside a 144 Hz refresh; slowed phone 107 fps |
| Slowest part | the opening walk-round, 135 fps average on desktop, because the processor was scaling the pictures |
| Reduced motion, no JavaScript | content all readable |
| Live site, Lighthouse phone and desktop | performance 100, accessibility 100, best practices 100 |
| Live site, behaviour checks | all pass |

Measured in Chromium in a cloud container without a graphics card, not on a real phone or a real 144 Hz screen. Safari and Firefox were not tested.
Bugs found and fixed: hotspot labels overlapping on phones, road sign over text on short phones, logo lost over the strip lights, long heading over the car.
