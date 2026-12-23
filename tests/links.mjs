/* Opens every link in index.html. Reading a page only: nothing is sent to anyone. */
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const urls = [...new Set([...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1].replaceAll('&amp;', '&')))];
const UA = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36' };
let bad = 0;
await Promise.all(urls.map(async (u) => {
  let r;
  if (u.startsWith('#')) r = html.includes(`id="${u.slice(1)}"`) ? 'ok' : 'MISSING';
  else if (/^(tel|mailto):/.test(u)) r = 'format ok';
  else r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(25000) }).then((x) => x.status, (e) => `ERROR ${e.cause?.code || e.message}`);
  if (!(r === 200 || /ok$/.test(r))) bad++;
  console.log(String(r).padEnd(10), u);
}));
console.log(`\n${urls.length} links, ${bad} to look at`);
