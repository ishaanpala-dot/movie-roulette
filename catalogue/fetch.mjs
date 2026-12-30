// Step 1 of the catalogue job: choose titles on TMDB and collect their details into raw.jsonl.
// Runs in GitHub Actions, where TMDB_TOKEN is a repository secret. Usage: node catalogue/fetch.mjs <out folder>
import fs from 'node:fs';
const out = process.argv[2] || 'work', token = (process.env.TMDB_TOKEN || '').trim();
if (!token) { console.error('TMDB_TOKEN is not set'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const PER_SECOND = 25; // TMDB asks for fewer than about 40
const pinned = JSON.parse(fs.readFileSync(new URL('./pinned.json', import.meta.url)));

let slot = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
async function api(path, params = {}) {
  const u = new URL('https://api.themoviedb.org/3/' + path); Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
  const long = token.length > 40; if (!long) u.searchParams.set('api_key', token); // either kind of TMDB key works
  for (let go = 0; go < 6; go++) {
    const now = Date.now(); slot = Math.max(now, slot + 1000 / PER_SECOND); await wait(slot - now);
    let r; try { r = await fetch(u, { headers: long ? { authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(20000) }); } catch { await wait(1000 * 2 ** go); continue; }
    if (r.ok) return r.json();
    if (r.status === 404) return null;
    if (r.status === 401) throw Error('TMDB refused the key (401)');
    await wait(r.status === 429 ? 1000 * (+r.headers.get('retry-after') || 2 ** go) : 1000 * 2 ** go);
  }
  throw Error(`TMDB kept failing on ${path}`); // never print the address: it can hold the key
}
async function pool(items, size, fn) { let i = 0; await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) { const n = i++; await fn(items[n], n); } })); }

// Fewest votes a title needs, by language. Vote counts differ hugely between industries, so one bar for all would erase the smaller ones.
const INDIA = ['hi', 'ta', 'te', 'ml', 'kn', 'pa', 'bn', 'mr'];
const BARS = {
  movie: [['en', 120], ...INDIA.map(l => [l, l === 'hi' ? 25 : 20]), ['ko', 35], ['ja', 45], ['zh', 25], ['cn', 25], ['ms', 3], ['MY', 5], ['animation', 70], ['any', 300]],
  tv: [['en', 60], ...INDIA.map(l => [l, 8]), ['ko', 15], ['ja', 30], ['zh', 10], ['cn', 5], ['ms', 1], ['MY', 2], ['animation', 40], ['any', 120]],
};
// Before 2000, only what the build counts as well known, so these follow the bars in build.mjs.
const OLD = { movie: [['en', 400], ['any', 500], ...INDIA.map(l => [l, 40]), ['ko', 80], ['ja', 120], ['cn', 60], ['zh', 60], ['ms', 4], ['MY', 4]], tv: [['en', 150], ['any', 200], ...INDIA.map(l => [l, 15]), ['ko', 30], ['ja', 80], ['cn', 20], ['zh', 20], ['MY', 1]] };
const scope = k => k === 'any' ? {} : k === 'MY' ? { with_origin_country: 'MY' } : k === 'animation' ? { with_genres: 16 } : { with_original_language: k };
const iso = d => d.toISOString().slice(0, 10), today = iso(new Date()), recent = iso(new Date(Date.now() - 540 * 864e5)), year = +today.slice(0, 4);
const found = new Map(), counts = {};

async function discover(type, key, from, to, votes) {
  const d = type === 'movie' ? 'primary_release_date' : 'first_air_date';
  const q = { ...scope(key), [`${d}.gte`]: from, [`${d}.lte`]: to, 'vote_count.gte': votes, 'vote_average.gte': 4.8, include_adult: false, sort_by: 'vote_count.desc', ...(type === 'tv' ? { without_genres: '10763,10767,10766' } : { 'with_runtime.gte': 40 }) };
  const add = r => r.results.forEach(x => { const id = type[0] + x.id; if (!found.has(id)) { found.set(id, { type, id: x.id }); counts[`${type} ${key}`] = (counts[`${type} ${key}`] || 0) + 1; } });
  const first = await api(`discover/${type}`, q); add(first);
  await Promise.all(Array.from({ length: Math.min(first.total_pages, 500) - 1 }, async (_, i) => add(await api(`discover/${type}`, { ...q, page: i + 2 }))));
}
const jobs = [];
for (const type of ['movie', 'tv']) {
  for (const [key, bar] of BARS[type]) {
    for (let y = 2000; y <= year; y += 3) jobs.push([type, key, `${y}-01-01`, [`${y + 2}-12-31`, recent].sort()[0], bar]);
    jobs.push([type, key, recent, today, Math.max(1, Math.round(bar * .35))]); // new titles haven't had time to collect votes
  }
  for (const [key, bar] of OLD[type]) jobs.push([type, key, '1920-01-01', '1999-12-31', bar]);
}
await pool(jobs.filter(j => j[2] <= j[3]), 8, j => discover(...j));
for (const p of pinned) { const type = p[0] === 'm' ? 'movie' : 'tv'; if (!found.has(p)) found.set(p, { type, id: +p.slice(1) }); }
console.log('New titles found by each search', counts); console.log('Total', found.size);
if (found.size < 3000) throw Error('Far fewer titles than expected, so the published catalogue is left alone');

const names = l => (l || []).map(x => x.name), file = fs.createWriteStream(`${out}/raw.jsonl`); let n = 0, gone = 0, listed = 0;
await pool([...found.values()], 20, async ({ type, id }) => {
  const d = await api(`${type}/${id}`, { append_to_response: 'keywords,videos,credits,watch/providers', include_video_language: 'en,null,ko,ja,hi,ta,te,ml,zh,cn,ms' });
  if (++n % 2000 === 0) console.log(n, 'done'); if (!d || d.adult) { gone++; return; }
  const au = d['watch/providers']?.results?.AU || {}, k = d.keywords || {};
  if (Object.values(au).some(l => l[0]?.provider_name)) listed++;
  file.write(JSON.stringify({
    id: type[0] + id, type, title: d.title || d.name, original: d.original_title || d.original_name, date: d.release_date || d.first_air_date, lang: d.original_language, countries: d.origin_country || [],
    mins: type === 'movie' ? d.runtime : d.episode_run_time?.[0] || d.last_episode_to_air?.runtime || d.next_episode_to_air?.runtime || 0, seasons: d.number_of_seasons || 0,
    genres: names(d.genres), keywords: names(k.keywords || k.results), overview: d.overview, tagline: d.tagline, poster: d.poster_path, backdrop: d.backdrop_path, votes: d.vote_count, rating: d.vote_average, popularity: d.popularity,
    cast: names(d.credits?.cast?.slice(0, 6)), by: type === 'movie' ? names(d.credits?.crew?.filter(c => c.job === 'Director')) : names(d.created_by),
    videos: (d.videos?.results || []).filter(v => v.site === 'YouTube' && ['Trailer', 'Teaser'].includes(v.type)).map(v => [v.key, v.type, v.official ? 1 : 0, v.iso_639_1, v.size, v.published_at?.slice(0, 10)]),
    au: Object.fromEntries(['flatrate', 'free', 'ads', 'rent', 'buy'].filter(x => au[x]).map(x => [x, au[x].map(s => s.provider_name)])), auLink: au.link || '',
  }) + '\n');
});
await new Promise(r => file.end(r)); if (!listed) throw Error('No streaming services came back, so something has changed at TMDB'); console.log(`${listed} have an Australian listing`); console.log(`Saved ${n - gone} titles, ${gone} no longer exist`);
