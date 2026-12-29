// Step 2 of the catalogue job: turn raw.jsonl into the small files the site reads.
// Usage: node catalogue/build.mjs <folder with raw.jsonl> <output folder>
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import sharp from 'sharp';
import * as T from './tone.mjs'; import { askFiles } from './ask.mjs';
const [, , work, out] = process.argv, year = new Date().getFullYear();
const raw = fs.readFileSync(`${work}/raw.jsonl`, 'utf8').trim().split('\n').map(l => JSON.parse(l));

const GENRE = { 'Science Fiction': ['Sci-fi'], 'Sci-Fi & Fantasy': ['Sci-fi', 'Fantasy'], 'Action & Adventure': ['Action', 'Adventure'], Kids: ['Family'], 'War & Politics': ['War'], 'TV Movie': [], Soap: ['Drama'], News: [], Talk: [] };
const SPORT = /\b(sports?|basketball|football|soccer|baseball|boxing|boxer|tennis|cricket|squash|badminton|volleyball|swimming|ice hockey|rugby|wrestling|athlete|olympic games|car racing|auto racing|motorsport|formula one|formula 1|grand prix|racing car|figure skating|surfing)\b/;
const LANG = { en: 'English', hi: 'Hindi', ta: 'Tamil', te: 'Telugu', ml: 'Malayalam', kn: 'Kannada', pa: 'Punjabi', bn: 'Bengali', mr: 'Marathi', ko: 'Korean', ja: 'Japanese', zh: 'Mandarin', cn: 'Cantonese', ms: 'Malay', fr: 'French', es: 'Spanish', de: 'German', it: 'Italian', sv: 'Swedish', da: 'Danish', no: 'Norwegian', fi: 'Finnish', is: 'Icelandic', nl: 'Dutch', pt: 'Portuguese', pl: 'Polish', ru: 'Russian', uk: 'Ukrainian', tr: 'Turkish', ar: 'Arabic', fa: 'Persian', he: 'Hebrew', th: 'Thai', id: 'Indonesian', vi: 'Vietnamese', tl: 'Filipino', el: 'Greek', hu: 'Hungarian', cs: 'Czech', ro: 'Romanian' };
// The same service appears under several plan and reseller names. Keep one plain name for each, best-known services first.
const PLAIN = { 'amazon prime video': 'Prime Video', 'amazon video': 'Prime Video Store', 'disney plus': 'Disney+', 'paramount plus': 'Paramount+', 'binge': 'Binge', 'amc plus': 'AMC+', 'britbox': 'BritBox', 'acorntv': 'Acorn TV', 'netflix kids': 'Netflix', 'tubi tv': 'Tubi', 'apple tv plus': 'Apple TV', 'apple tv+': 'Apple TV', 'foxtel now': 'Foxtel', 'mubi': 'MUBI' };
const FIRST = ['Netflix', 'Prime Video', 'Disney+', 'Stan', 'Binge', 'HBO Max', 'Paramount+', 'Apple TV', 'Crunchyroll', 'SBS On Demand', 'ABC iview', '7plus', '9Now', '10', 'Tubi'];
const service = n => { const x = n.trim().replace(/\s+(Amazon|Apple TV) Channel$/i, '').replace(/\s+(Standard |Basic |Premium )?with Ads$/i, '').replace(/^(Paramount Plus|Paramount\+).*$/i, 'Paramount+').trim(); return PLAIN[x.toLowerCase()] || x; };
const uniq = a => [...new Set(a)], place = n => FIRST.includes(n) ? FIRST.indexOf(n) : 99;
const services = l => uniq((l || []).filter(Boolean).map(service)).sort((a, b) => place(a) - place(b));
// First sentences only, for places with little room. The title page shows all of it.
const brief = s => { if (s.length <= 140) return s; let o = ''; for (const p of s.match(/[^.!?]+[.!?]+["”’']*\s*|[^.!?]+$/g) || [s]) { if ((o + p).length > 140 && o) break; o += p; } o = o.trim(); return o.length <= 170 ? o : o.slice(0, 135).replace(/[\s,;:–-]+\S*$/, '') + '…'; };
const trailer = v => v.map(([key, type, official, lang, size, date]) => ({ key, s: (type === 'Trailer' ? 8 : 0) + official * 4 + (lang === 'en' ? 2 : 0) + (size >= 1080 ? 1 : 0), date: date || '' })).sort((a, b) => b.s - a.s || b.date.localeCompare(a.date))[0]?.key || '';

let list = raw.map(r => {
  const keys = (r.keywords || []).map(k => k.toLowerCase()), genres = uniq((r.genres || []).flatMap(g => GENRE[g] || [g]));
  if (keys.some(k => SPORT.test(k)) && !genres.includes('Horror')) genres.push('Sport');
  if (keys.some(k => /\b(christmas|santa claus)\b/.test(k)) && (keys.filter(k => /christmas|santa|holiday/.test(k)).length > 1 || /christmas|santa|grinch|\belf\b/i.test(r.title + ' ' + r.overview))) genres.push('Christmas');
  return { ...r, keywords: keys, genres, year: +(r.date || '').slice(0, 4), language: LANG[r.lang] || (r.lang ? new Intl.DisplayNames('en', { type: 'language' }).of(r.lang) : 'Other') };
}).filter(r => r.year && r.poster && r.overview && r.overview.length > 30 && r.genres.length && r.title && !(r.genres.length === 1 && r.genres[0] === 'Reality' && r.votes < 100));
console.log(`${raw.length} collected, ${list.length} usable`);

// Well-known titles from 2000 on are the main list, used for every suggestion. The rest are only found by searching.
const INDIA = ['hi', 'ta', 'te', 'ml', 'kn', 'pa', 'bn', 'mr'], recent = Date.now() - 540 * 864e5;
const bar = t => { const m = t.type === 'movie', l = t.lang; return ((t.countries || []).includes('MY') || l === 'ms' ? (m ? 4 : 1) : l === 'en' ? (m ? 400 : 150) : INDIA.includes(l) ? (m ? 40 : 15) : l === 'ko' ? (m ? 80 : 30) : l === 'ja' ? (m ? 120 : 80) : l === 'zh' || l === 'cn' ? (m ? 60 : 20) : m ? 500 : 200) * (new Date(t.date) > recent ? .4 : 1); };
const pinned = new Set(JSON.parse(fs.readFileSync(new URL('./pinned.json', import.meta.url)))), isMain = t => t.year >= 2000 && (pinned.has(t.id) || (t.votes >= bar(t) && t.rating >= 5.3));

// Work that rarely changes between runs is remembered: poster colours and text positions.
const cacheFile = `${work}/remembered.json`, old = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile)) : { colour: {}, sim: {} }, keep = { colour: {}, sim: {} };
const hash = s => crypto.createHash('sha1').update(T.MODEL + JSON.stringify(s)).digest('base64url').slice(0, 14);

async function tones() {
  const embed = await T.embedder(), anc = await T.anchors(embed), need = [];
  list.forEach(t => { t.h = hash(T.textOf(t)); if (old.sim[t.h]) t.sim = old.sim[t.h]; else need.push(t); });
  need.sort((a, b) => T.textOf(a).length - T.textOf(b).length);
  for (let i = 0; i < need.length; i += 32) { const part = need.slice(i, i + 32), v = await embed(part.map(T.textOf)); part.forEach((t, j) => t.sim = T.closeness(v[j], anc).map(x => +x.toFixed(4))); }
  const st = T.stats(list.map(t => t.sim)); list.forEach(t => { keep.sim[t.h] = t.sim; t.tone = T.tone(t, t.sim, st); });
  console.log(`Tone scored, ${need.length} new`);
}

// Four colours from each poster: ground, two accents, and black or white for text. Themes use them for spines and backgrounds.
const lum = c => { const f = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
const hex = c => c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
async function colours(p) {
  if (old.colour[p]) return old.colour[p];
  for (let go = 0; go < 3; go++) try {
    const r = await fetch(`https://image.tmdb.org/t/p/w92${p}`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) { if (r.status === 404) return ''; throw 0; }
    const { data } = await sharp(Buffer.from(await r.arrayBuffer())).resize(32, 48, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true }), bins = new Map();
    for (let i = 0; i < data.length; i += 3) { const c = [data[i], data[i + 1], data[i + 2]], k = c.map(v => v >> 5).join(); const b = bins.get(k) || [0, 0, 0, 0]; b[0]++; c.forEach((v, j) => b[j + 1] += v); bins.set(k, b); }
    const all = [...bins.values()].map(b => { const c = [b[1] / b[0], b[2] / b[0], b[3] / b[0]], mx = Math.max(...c), mn = Math.min(...c); return { c, n: b[0], s: mx ? (mx - mn) / mx : 0, v: mx / 255 }; }), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    const ground = [...all].sort((a, b) => b.n * (.5 + b.s) - a.n * (.5 + a.s))[0].c, vivid = [...all].sort((a, b) => Math.sqrt(b.n) * b.s * b.v - Math.sqrt(a.n) * a.s * a.v);
    const one = (vivid.find(x => far(x.c, ground) > 70) || vivid[0]).c, two = (vivid.find(x => far(x.c, ground) > 60 && far(x.c, one) > 70) || all.sort((a, b) => far(b.c, ground) - far(a.c, ground))[0]).c;
    return hex(ground) + hex(one) + hex(two) + (lum(ground) > .3 ? '1' : '0');
  } catch { await new Promise(r => setTimeout(r, 800 * 2 ** go)); }
  return '';
}
async function posters() {
  const l = list.filter(isMain); let i = 0;
  await Promise.all(Array.from({ length: 32 }, async () => { while (i < l.length) { const t = l[i++]; t.col = await colours(t.poster); if (t.col) keep.colour[t.poster] = t.col; } }));
  console.log(`Poster colours for ${l.filter(t => t.col).length} of ${l.length}`);
}
await Promise.all([tones(), posters()]); fs.writeFileSync(cacheFile, JSON.stringify(keep));

// How well thought of a title is, 0 to 1: its rating pulled towards average when few people voted, plus a little for being well known.
const typical = { en: 400, ko: 90, ja: 150, hi: 60 };
list.forEach(t => { const c = typical[t.lang] || 45, r = (t.rating * t.votes + 6.4 * c * .6) / (t.votes + c * .6), known = Math.min(1, Math.log1p(t.votes / c) / Math.log(30)); t.known = known; t.q = Math.max(0, Math.min(1, (r - 5) / 3.4)) * .72 + known * .28; });
list.sort((a, b) => b.q - a.q);

const genres = uniq(list.flatMap(t => t.genres)), langs = uniq(list.map(t => t.language)), shops = [], shop = n => { let k = shops.indexOf(n); if (k < 0) k = shops.push(n) - 1; return k; };
const A = '0123456789abcdefghijklmnopqrstuvwxyz';
const row = t => { const p = t.au || {}; t.w = [services(p.flatrate), services([...(p.free || []), ...(p.ads || [])]), services(p.rent), services(p.buy)]; t.w[1] = t.w[1].filter(x => !t.w[0].includes(x));
  return [t.id, t.title, t.year, t.mins || 0, t.type === 'tv' ? t.seasons || 1 : 0, langs.indexOf(t.language), t.genres.map(g => genres.indexOf(g)), t.tone.map(x => A[Math.round(x * 35)]).join(''), Math.round(t.q * 100), Math.round(t.known * 100), t.poster.slice(1).replace(/\.jpg$/, ''), t.col || '', t.w[0].map(shop), t.w[1].map(shop), (t.w[2].length ? 1 : 0) + (t.w[3].length ? 2 : 0), (t.countries || []).includes('MY') ? 1 : 0, Math.round((Date.now() - new Date(t.date)) / 864e5) < 120 ? 1 : 0]; };
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(`${out}/about`, { recursive: true });
const write = (f, d) => fs.writeFileSync(path.join(out, f), JSON.stringify(d)), main = list.filter(isMain), rest = list.filter(t => !isMain(t)), PART = 2000, parts = [];
for (let k = 0; k < main.length; k += PART) { const f = `titles-${k / PART}.json`; write(f, main.slice(k, k + PART).map(row)); parts.push(f); }
write('search.json', rest.map(row));
// Longer details are read only when a title is opened, from one of 256 files chosen by the number in its id.
const about = Array.from({ length: 256 }, () => ({}));
list.forEach(t => { about[+t.id.slice(1) % 256][t.id] = [brief(t.overview.trim()), brief(t.overview.trim()) === t.overview.trim() ? '' : t.overview.trim(), trailer(t.videos), t.by.slice(0, 2), t.cast.slice(0, 5), t.backdrop ? t.backdrop.slice(1).replace(/\.jpg$/, '') : '', t.w[2].map(shop), t.w[3].map(shop), t.original !== t.title ? t.original : '']; });
about.forEach((d, k) => write(`about/${k}.json`, d));
// If the model can't be fetched, the site still publishes and Ask matches key words.
const ask = await askFiles(main, out).catch(e => { console.log('::warning::No Ask files this time:', e.message); });
write('meta.json', { ask, built: new Date().toISOString().slice(0, 10), count: main.length, search: rest.length, parts, genres, langs, shops });

const tally = (l, f) => Object.entries(l.reduce((o, t) => { const k = f(t); o[k] = (o[k] || 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 16).map(x => x.join(' ')).join(', ');
console.log(`${main.length} main titles, ${rest.length} more by search`); console.log('Types', tally(main, t => t.type)); console.log('Languages', tally(main, t => t.language)); console.log('Decades', tally(main, t => Math.floor(t.year / 5) * 5));
console.log('With a trailer', main.filter(t => t.videos.length).length, 'with an Australian listing', main.filter(t => t.w.some(x => x.length)).length); console.log('Services', shops.slice(0, 40).join(', '));
if (main.length < 3000) throw Error('Far fewer titles than expected, so nothing is published');
process.exit(0);
