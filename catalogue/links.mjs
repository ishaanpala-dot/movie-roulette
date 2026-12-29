// Collects links to each title's own page on Australian streaming services, from the Streaming Availability API by Movie of the Night.
// Usage: STREAMING_KEY=... node catalogue/links.mjs <folder>. Adds to links.json there, which build.mjs reads.
// The free plan allows 1,000 requests a month and stops, without charging, when they run out. Each request returns 20 titles,
// so every run looks at what's popular now, then carries on down the full list from where the last run stopped.
import fs from 'node:fs';
import { safe } from './services.mjs';
const work = process.argv[2], key = (process.env.STREAMING_KEY || '').trim(), API = process.env.STREAMING_API || 'https://api.movieofthenight.com/v4';
if (!key) { console.log('No STREAMING_KEY, so links stay as they were'); process.exit(0); }
const file = `${work}/links.json`, day = Math.floor(Date.now() / 864e5), MONTH = 950, wait = ms => new Promise(r => setTimeout(r, ms));
const kept = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : { uses: {}, next: {}, titles: {} };
Object.keys(kept.uses).forEach(d => { if (+d < day - 31) delete kept.uses[d]; });
Object.keys(kept.titles).forEach(id => { if (kept.titles[id].on < day - 90) delete kept.titles[id]; });
// Half of what's left each time, so there is always some over for a run started by hand.
const used = Object.values(kept.uses).reduce((a, b) => a + b, 0); let left = Math.floor((MONTH - used) / 2), asked = 0, found = 0;
console.log(`${used} requests in the last month, up to ${left} this time`);

const Stop = class extends Error {};
async function page(type, order, cursor) {
  const q = new URLSearchParams({ country: 'au', show_type: type, series_granularity: 'show', year_min: '2000', order_by: order, order_direction: 'desc', output_language: 'en', ...(cursor && { cursor }) });
  for (let go = 0; go < 3; go++) {
    if (left < 1) throw new Stop('this run has used its share');
    left--; asked++; kept.uses[day] = (kept.uses[day] || 0) + 1; await wait(250);
    const r = await fetch(`${API}/shows/search/filters?${q}`, { headers: { 'X-API-Key': key }, signal: AbortSignal.timeout(40000) }).catch(e => ({ status: e.name }));
    if (r.ok) try { const d = await r.json(); d.shows.forEach(take); return d; } catch { continue; }
    if ([400, 401, 403, 404].includes(r.status)) { const e = new Stop(`the service answered ${r.status}`); e.bad = r.status; throw e; }
    if (go < 2) await wait(r.status === 429 ? 15000 : 2000);
  }
  throw new Stop('the service stopped answering, perhaps because the month is used up');
}
const hosts = {};
function take(s) {
  const m = /^(movie|tv)\/(\d+)$/.exec(s.tmdbId || ''); if (!m) return;
  const ways = (s.streamingOptions?.au || []).map(o => [o.type, String(o.service?.name || '').slice(0, 40), safe(o.link), String(o.addon?.name || '').slice(0, 40), o.expiresOn ? Math.floor(o.expiresOn / 86400) : 0]).filter(o => o[1] && o[2]);
  ways.forEach(o => (hosts[o[1]] ||= new Set()).add(new URL(o[2]).hostname)); kept.titles[m[1][0] + m[2]] = { on: day, ways }; found++;
}

try {
  for (const type of ['movie', 'series']) for (let i = 0, cursor = ''; i < 5; i++) { const d = await page(type, 'popularity_1month', cursor); if (!i) console.log(`Popular now (${type}):`, d.shows.slice(0, 5).map(s => s.title).join(', ')); if (!d.hasMore || !(cursor = d.nextCursor)) break; }
  // Two pages of films for each page of shows, because there are more films. next holds where each list had got to.
  const done = {};
  for (let i = 0; !(done.movie && done.series); i++) {
    const type = i % 3 === 2 ? 'series' : 'movie'; if (done[type]) continue;
    const d = await page(type, 'popularity_alltime', kept.next[type]).catch(e => { if (e.bad === 400 && kept.next[type]) { kept.next[type] = ''; return null; } throw e; }); // a bookmark that no longer works starts again
    if (!d) continue; kept.next[type] = d.hasMore ? d.nextCursor || '' : ''; if (!kept.next[type]) { done[type] = true; console.log(`Reached the end of the ${type} list`); }
  }
} catch (e) { if (!(e instanceof Stop)) throw e; console.log(`${e.bad ? '::warning::Links not collected: ' : 'Stopped: '}${e.message}`); }
finally { fs.writeFileSync(file, JSON.stringify(kept)); }
console.log(`${asked} requests, ${found} titles read, ${Object.keys(kept.titles).length} known`);
console.log('Links go to', Object.entries(hosts).map(([n, h]) => `${n}: ${[...h].join(' ')}`).join('; '));
