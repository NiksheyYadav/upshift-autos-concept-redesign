import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
/* Uses CHROME, then a pre-installed Chromium, then the Chrome already on your PC. */
export const launch = (o = {}) => {
  const p = process.env.CHROME || ['/opt/pw-browsers/chromium'].find(existsSync);
  return chromium.launch(p ? { executablePath: p, ...o } : { channel: 'chrome', ...o });
};
export const URL_ = process.env.URL || 'http://localhost:4173/';
