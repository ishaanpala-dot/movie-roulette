// App state and shared logic. Themes ask this for data and draw everything themselves.
{
const KEY = 'picker.v1';
const blank = () => ({ names: {}, viewer: '', theme: 'apple', detail: 55, mood: '', quick: { p1: {}, p2: {} }, diary: [], saved: [], hidden: [], services: [], since: 2000, ask: '', asked: '', type: 'all', seed: 7, route: 'who', title: '', draft: null, quickWho: '', sample: false, real: false, look: {}, wl: { stream: false, short: false } });
// The first draft used other ids for the two people. Anything saved under those moves to p1 and p2, in the same order.
const convert = o => {
  const old = Object.keys(o.quick || {}).filter(k => k !== 'p1' && k !== 'p2'); if (old.length !== 2) return o;
  const id = w => ['p1', 'p2'][old.indexOf(w)] || w, keys = m => Object.fromEntries(Object.entries(m || {}).map(([k, v]) => [id(k), v]));
  const entry = e => e && ({ ...e, who: id(e.who), ratings: keys(e.ratings) }), label = w => w[0].toUpperCase() + w.slice(1);
  return { ...o, names: { p1: label(old[0]), p2: label(old[1]) }, viewer: id(o.viewer), quickWho: id(o.quickWho), quick: keys(o.quick), diary: (o.diary || []).map(entry), draft: entry(o.draft) };
};
// The first draft's sample titles were numbered t0, t1 and so on. Point anything saved about them at the real titles.
// Real shows can have low numbers too, so this runs once and then marks the saved data as real.
const SAMPLE = 'm445571 m290250 m587792 m814776 m1035259 m501929 m315162 m629542 m614930 m324849 m269149 m961323 m803796 m508965 m324857 m8871 m455207 m545611 m496243 m396535 m666277 m372058 m129 m916224 m20453 m360814 m579974 m61202 m247645 m546554 m661374 m157336 m693134 m361743 m76341 m313369 m122906 m346648 m120467 m2062 m354912 m1022789 m419430 m447332 m329865 m937287 m359724 m96721 m566525 m9470 m10719 m371645 m493529 t66573 t67070 t48891 t94796 t64010 t197067 t31911 t94605 t87108 t76148 t61662 t124834 t246 t79352 t87407 t87739 - t82728 m771 m862 m603 m9603'.split(' ');
const fromSample = s => { if (s.real) return s; const id = x => /^t\d+$/.test(x) ? SAMPLE[+x.slice(1)] || x : x, e = d => d && ({ ...d, title: id(d.title) }), q = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [id(k), v])); return { ...s, real: true, title: id(s.title), saved: s.saved.map(id), hidden: s.hidden.map(id), diary: s.diary.map(e), draft: e(s.draft), quick: { p1: q(s.quick.p1), p2: q(s.quick.p2) } }; };
let S = blank();
try { S = Object.assign(blank(), convert(JSON.parse(localStorage.getItem(KEY) || '{}'))); } catch {}
const THEMES = {}, themeGroups = THEME_LIST.map(([g, l]) => [g, l.map(t => THEMES[t.id] = { ...t, swatch: `<svg viewBox="0 0 40 40" aria-hidden="true">${t.swatch}</svg>` })]); let root, model, last = '', past = [], pageScroll = {}, toastTimer;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Real names never go in the code: they are saved data, and typed in Settings or brought in by js/sync.js after sign-in.
const NAMES = { both: 'Both' };
const setNames = n => { S.names = { ...S.names, ...n }; ['p1', 'p2'].forEach((p, i) => NAMES[p] = String(S.names[p] || '').replace(/[<>&"]/g, '').trim() || `Person ${i + 1}`); };
const initial = p => NAMES.p1[0].toUpperCase() === NAMES.p2[0].toUpperCase() ? p[1] : NAMES[p][0].toUpperCase();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} Sync.push(); };
const get = id => Catalogue.get(id) || (id ? { id, i: 0, title: 'Title no longer listed', year: 2000, type: 'movie', mins: 0, seasons: 0, lang: '', genres: [], tone: Array(11).fill(.4), blurb: '', about: '', where: 'No listing right now', by: [], cast: [], q: 0, known: 0, mask: 0, gone: true } : undefined);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const niceDate = s => { const [y, m, d] = s.split('-'); return new Date(+y, m - 1, +d).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }); };
const mins = t => t.type === 'tv' ? (t.mins ? `${t.mins} min episodes` : 'Series') : t.mins < 60 ? `${t.mins}m` : `${Math.floor(t.mins / 60)}h ${String(t.mins % 60).padStart(2, '0')}m`;
const kind = t => t.type === 'tv' ? (t.seasons === 1 ? '1 season' : `${t.seasons} seasons`) : 'Movie';
let version = 0; // goes up whenever ratings change, so remembered scores are dropped
// Everything they have watched: the diary, then each person's quick-start ratings as entries of their own. Logging a title
// properly takes the place of its quick-start rating, so nothing counts twice. Everything the site learns comes from this list.
const startLike = v => Math.round(Math.max(.1, Math.min(.9, v)) * 100); // hated 10, not for me 35, liked 70, loved 90
let watchedKept = {};
const watched = () => {
  if (watchedKept.v !== version) {
    const logged = new Set(S.diary.flatMap(e => Object.keys(e.ratings).map(p => p + e.title)));
    const starters = ['p1', 'p2'].flatMap(p => Object.entries(S.quick[p]).filter(([id, v]) => v != null && !logged.has(p + id)).reverse().map(([id, v]) => ({ id: `q-${p}-${id}`, starter: true, title: id, who: p, season: 0, date: '', moodBefore: '', moodAfter: '', occasion: '', where: 'Home', ratings: { [p]: { like: startLike(v) } } })));
    watchedKept = { v: version, l: [...S.diary, ...starters] };
  }
  return watchedKept.l;
};
const theirs = () => { const w = who(); return watched().filter(e => w === 'both' || e.who === 'both' || e.who === w); };
const rebuild = () => { version++; model = Taste.build(watched()); };
const who = () => S.viewer || 'both';
const seen = t => S.diary.some(e => e.title === t.id && (e.who === who() || e.who === 'both' || who() === 'both'));
// What can be suggested. Older titles wait until Settings lets them in, except in Ask, which passes `every`.
const inYears = t => t.year >= S.since;
const fresh = (byType, every) => {
  const skip = new Set(S.hidden); theirs().forEach(e => skip.add(e.title));
  const l = TITLES.filter(t => (every || inYears(t)) && !skip.has(t.id) && (!byType || S.type === 'all' || t.type === S.type)); return l.length ? l : TITLES.filter(inYears);
};
const moodV = () => S.mood ? MOODS[S.mood].v : null;
// Scoring thousands of titles takes a moment on a phone, so scores are kept until a rating, viewer or mood changes them.
const kept = new Map();
const score = (t, v = moodV()) => { const k = `${version}|${who()}|${v || ''}`; let m = kept.get(k); if (!m) { if (kept.size > 3) kept.delete(kept.keys().next().value); kept.set(k, m = new Map()); } let s = m.get(t.id); if (!s) m.set(t.id, s = model.score(t, who(), v)); return s; };
const festive = t => t.genres.includes('Christmas') && new Date().getMonth() !== 11 ? .25 : 0; // Christmas titles wait for December
// Leans towards newer titles, and shifts a little each day so Home isn't the same every night.
const lean = t => Math.max(-.05, (t.year - 2018) * .003);
const daily = (t, d) => { const x = Math.sin(t.i * 12.9898 + d * 78.233) * 43758.5453; return (x - Math.floor(x) - .5) * .07; };
const rank = (list, v = moodV(), vary = false, d = Math.floor(Date.now() / 864e5)) => list.map(t => { const s = score(t, v); return { t, s, n: s.total - festive(t) + lean(t) + (vary ? daily(t, d) : 0) + t.known * .04 }; }).sort((a, b) => b.n - a.n);
const TONE = ['light', 'funny', 'cosy', 'romantic', 'sad', 'tense', 'action-packed', 'clever', 'full of wonder', 'odd', 'scary'];
const topTones = (t, n = 2) => t.tone.map((v, i) => [v, TONE[i]]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
const reason = (t, s = score(t), v = moodV()) => {
  if (s.because) return `Because you liked ${s.because.title}`;
  if (v) { const hit = v.map((m, i) => [m * (t.tone[i] - .3), i]).sort((a, b) => b[0] - a[0]).filter(x => x[0] > .1 && v[x[1]] > 0 && t.tone[x[1]] > .5).slice(0, 2).map(x => TONE[x[1]]); if (hit.length) { const h = hit.join(' and '); return h[0].toUpperCase() + h.slice(1); } }
  const h = topTones(t).join(' and '); return h[0].toUpperCase() + h.slice(1);
};
const day = () => new Date().toLocaleDateString('en-AU', { weekday: 'long' });
// One wildcard: decent on average, but a title the model is unsure about.
const wildcard = ranked => { const mid = ranked.slice(60, 460).filter(t => t.known > .25).filter((t, i) => i % 3 === S.seed % 3); return mid.map(t => [score(t).sd, t]).sort((a, b) => b[0] - a[0])[S.seed % Math.min(9, mid.length || 1)]?.[1]; };

let homeKept = {};
function home() {
  const type = S.theme === 'windows' ? S.type : 'all', key = [version, who(), S.mood, type, S.seed, S.since, S.hidden.length, new Date().toDateString()].join('|');
  if (homeKept.key !== key) homeKept = { key, ...rowsFor() };
  // Saving something adds it to the saved row without rearranging the rest of the page.
  const { hero, wild } = homeKept, rows = [...homeKept.rows], saved = S.saved.map(get).filter(t => t && !t.gone && !seen(t));
  if (saved.length) rows.splice(1, 0, { id: 'saved', title: 'Your watchlist', items: saved.slice(0, 14) });
  const n = S.detail < 8 ? 0 : Math.max(1, Math.round(S.detail / 100 * rows.length));
  return { hero, rows: rows.slice(0, n), wild };
}
function rowsFor() {
  const all = rank(fresh(S.theme === 'windows'), moodV(), true).map(x => x.t), hero = all[0], used = new Set([hero.id]);
  // One favourite can't fill a row: neighbours are there because of different ones, as long as there are other good picks.
  const whys = new Map(), why = t => { if (!whys.has(t)) whys.set(t, score(t).because); return whys.get(t); };
  const mix = (list, n, near = []) => { const pool = list.slice(0, n * 12), out = []; while (out.length < n && pool.length) { const free = k => pool.findIndex(t => !why(t) || !near.slice(-k).includes(why(t))), i = [free(3), free(2), free(1), 0].find(i => i >= 0), [t] = pool.splice(i, 1); out.push(t); near = [...near, why(t)]; } return out; };
  // Each title appears once on the page, in the first row that wants it.
  const row = (id, title, list, n = 14, least = 4) => { const left = list.filter(t => !used.has(t.id)), items = id === 'near' ? left.slice(0, n) : mix(left, n, id === 'top' ? [why(hero)] : []); if (items.length < least) return null; items.forEach(t => used.add(t.id)); return { id, title, items }; };
  const familiar = all.filter(t => t.known >= .12), cat = (id, title, f, list = familiar) => row(id, title, list.filter(f));
  S.saved.forEach(id => used.add(id));
  const wild = wildcard(all.filter(t => !used.has(t.id)));
  const first = row('top', S.mood ? `When you're ${MOODS[S.mood].label.toLowerCase()}` : `Good for ${day()} night`, all.filter(t => t !== wild), 13); if (wild && first) { first.items.splice(3, 0, wild); used.add(wild.id); }
  // The latest one they logged and loved. Before there is one, a favourite from the quick start, a different one each day.
  const liked = theirs().filter(e => Object.entries(e.ratings).some(([p, r]) => r.like >= 75 && (who() === 'both' || p === who())) && !get(e.title).gone), from20 = liked.filter(e => e.starter), pick = liked.find(e => !e.starter) || from20[Math.floor(Date.now() / 864e5) % from20.length], loved = pick && get(pick.title);
  const india = ['Hindi', 'Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Punjabi', 'Bengali', 'Marathi'], year = new Date().getFullYear(), december = new Date().getMonth() === 11;
  const rows = [
    first,
    loved && row('near', `More like ${loved.title}`, nearKept(loved), 10),
    december && cat('xmas', 'Christmas', t => t.genres.includes('Christmas')),
    cat('new', 'From the last few years', t => t.year >= year - 2),
    S.since < 2000 && cat('old', 'From before 2000', t => t.year < 2000),
    cat('short', 'Under 100 minutes', t => t.type === 'movie' && t.mins < 100),
    cat('ep', 'Half-hour shows', t => t.type === 'tv' && t.mins && t.mins <= 32 && !t.genres.includes('Animation')),
    cat('laugh', 'Proper laughs', t => t.tone[1] > .75),
    cat('anim', 'Animated', t => t.genres.includes('Animation') && t.lang !== 'Japanese'),
    cat('edge', 'Keeps you on edge', t => t.tone[5] > .75),
    cat('korea', 'Korean', t => t.lang === 'Korean'),
    cat('india', 'Indian', t => india.includes(t.lang)),
    cat('anime', 'Anime', t => t.genres.includes('Animation') && t.lang === 'Japanese'),
    cat('china', 'Mandarin and Cantonese', t => t.lang === 'Mandarin' || t.lang === 'Cantonese'),
    cat('love', 'Love stories', t => t.genres.includes('Romance') && t.tone[3] > .6),
    cat('sport', 'Sport and speed', t => t.genres.includes('Sport')),
    cat('malaysia', 'Malaysian', t => t.lang === 'Malay' || t.malaysian, all),
    cat('japan', 'Japanese, live action', t => t.lang === 'Japanese' && !t.genres.includes('Animation')),
  ].filter(Boolean);
  return { hero, rows, wild };
}
const near = (t, list) => {
  const a = t.tone.map(v => v - .3), an = Math.hypot(...a);
  return list.filter(x => x !== t).map(x => { let d = 0, b = 0, g = 0; for (let i = 0; i < 11; i++) { const v = x.tone[i] - .3; d += a[i] * v; b += v * v; } for (const y of x.genres) if (t.genres.includes(y)) g++; return [x, d / (an * Math.sqrt(b) || 1) + g / Math.max(2, x.genres.length, t.genres.length) * .8 + (x.lang === t.lang ? .15 : 0) + x.q * .5]; }).sort((a, b) => b[1] - a[1]).map(x => x[0]);
};
// Search by name: exact first, then names that start with the words, then any that contain them.
const plainText = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’.:,!?-]/g, ' ').replace(/\s+/g, ' ').trim();
const search = q => {
  const w = plainText(q); if (w.length < 2) return [];
  return [...TITLES, ...EXTRA].map(t => { const n = t.plain ||= plainText(t.title); return [n === w ? 3 : n.startsWith(w + ' ') ? 2 : ` ${n}`.includes(' ' + w) && w.length > 2 ? 1 : 0, t]; }).filter(x => x[0]).sort((a, b) => b[0] - a[0] || b[1].known - a[1].known).map(x => x[1]);
};
// The watchlist, newest first, with its two filters.
const watchlist = () => { const all = S.saved.map(get).filter(t => t && !t.gone), f = S.wl; return { all, items: all.filter(t => (!f.stream || t.ready) && (!f.short || (t.mins && t.mins < 100))) }; };
// The subscriptions they can say they have: every one with a fair number of titles, most titles first. Ten show until they ask for more.
let shops, allShops = false;
const services = () => {
  if (!shops) { const n = {}; TITLES.forEach(t => t.stream.forEach(s => n[s] = (n[s] || 0) + 1)); shops = Object.keys(n).filter(s => n[s] >= 20 && Sync.shop.test(s)).sort((a, b) => n[b] - n[a]); }
  const all = [...shops, ...S.services.filter(s => !shops.includes(s))], list = all.filter((s, i) => allShops || i < 10 || S.services.includes(s)); return { list, more: all.length - list.length };
};
// The quickest way to start it: a service they have, or a free one, with a link to the title's own page.
// An add-on's link opens the service it's sold through, so that one has to be theirs too.
const watchNow = t => { for (const [k, l] of t.ways || []) if (k === 'Stream' || k === 'Free') { const o = l.find(o => o.link && (!o.via || S.services.includes(o.via)) && (o.mine || k === 'Free')); if (o) return o; } };
// Ask waits a few seconds for the model the first time, then answers with key words. An answer on screen isn't swapped for another.
let asking = {}; const WAIT = 4000;
const askAgain = () => { asking = {}; Ask.load(); };
Ask.onchange(() => { if (!Ask.ready) asking.until = 0; if (asking.q && !asking.deep && S.asked) draw('ask'); });
// "Something like Paddington" starts from that title.
const likeTitle = q => { const m = !/\b(i|we|you|would|don't|i'd|we'd)\s+like\b/i.test(q) && q.match(/\b(?:like|similar to)\s+(.+)$/i); if (!m) return null; const n = m[1].replace(/[,.;]?\s+(but|and|only|except|with|without)\b.*$/i, ''), w = plainText(n); return search(n).find(t => t.plain === w && t.at != null) || null; };
const LOOSE = ['Family', 'Sci-fi', 'Music', 'Sport', 'Crime', 'Western', 'Christmas']; // in a described story, "family" or "space" is part of the story, not a genre
function ask() {
  Ask.load(); const q = S.asked.trim(); if (!q) return null;
  if (asking.q !== q) { asking = { q, deep: Ask.ready, until: Ask.loading ? Date.now() + WAIT : 0 }; if (asking.until) setTimeout(() => { if (asking.q === S.asked.trim() && !asking.deep) draw('ask'); }, WAIT + 30); }
  if (!asking.deep && Ask.ready && Date.now() < asking.until) asking.deep = true;
  const r = readMood(q), byName = search(q).slice(0, 5);
  if (!asking.deep && Date.now() < asking.until) return { byName, tags: [], picks: [], known: true, waiting: true };
  const near = asking.deep ? likeTitle(q) : null, extra = asking.deep && r.tones.length ? Ask.count(r.bare) : 9, m = asking.deep ? Ask.read(r.left, near, extra < 4 ? r.bare : r.left) : null;
  if (m && !near && extra < 4) m.feel = extra ? Math.max(m.feel, .65) : 1; // a few words that name a mood are a mood, with whatever is left as the subject
  const tale = m && m.clear && m.feel < .5;
  const v = !m || !m.feel ? r.v : m.v.map((x, i) => x * m.feel * (r.v ? .5 : 1) + (r.v ? r.v[i] : 0)), genres = tale ? r.genres.filter(g => !LOOSE.includes(g)) : r.genres;
  let list = fresh(false, true); if (m) list = list.filter(t => t.at != null && t !== near && !m.avoid(t.at));
  if (genres.length) list = list.filter(t => genres.some(g => t.genres.includes(g)));
  if (r.langs.length) list = list.filter(t => r.langs.includes(t.lang) || (r.malaysian && t.malaysian));
  if (r.max) list = list.filter(t => t.mins && t.mins <= r.max);
  if (r.type) list = list.filter(t => t.type === r.type);
  if (r.decade) list = list.filter(t => t.year >= r.decade && t.year < r.decade + 10);
  const n = 1 + Math.round(S.detail / 100 * 11);
  const known = !!(r.tags.length || (m ? m.clear : r.v)), tags = !m ? r.tags : tale ? [near ? `titles like ${near.title}` : 'a story like that', ...r.limits] : [...(r.tones.length || m.feel < .25 ? r.tones : [m.label]), ...r.kinds, ...r.limits]; list = list.filter(t => t.known > .1 || t.lang === 'Malay' || t.malaysian);
  const why = x => { if (!tale) return reason(x.t, x.s, v); if (near) return `Close to ${near.title}`; const w = m.why(x.t).slice(0, 3).map(y => `“${y}”`); return w.length ? `Mentions ${w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0]}` : 'Close to what you described'; };
  return { byName, tags: known ? tags : [], picks: known ? rank(list, v).map(x => ({ ...x, n: x.n + .25 * (x.s.fit - x.s.like) + x.t.known * .06 + (m ? (1 - m.feel) * (near && r.v ? 1 : 2) * m.story[x.t.at] + daily(x.t, q.length * 31 + q.charCodeAt(q.length >> 1)) : 0) })).sort((a, b) => b.n - a.n).slice(0, n).map(x => ({ t: x.t, why: why(x) })) : [], known };
}
function random() {
  // Truly random, but better known and better liked titles come up more often.
  let s = S.seed * 7919 + 13; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647; rnd();
  return fresh(true).map(t => [Math.log(rnd() + 1e-9) / Math.max(.02, (t.q - .3) * (.3 + t.known) * (festive(t) ? .1 : 1) * (t.year > 2014 ? 1.4 : 1)), t]).sort((a, b) => b[0] - a[0]).slice(0, 3 + Math.round(S.detail / 100 * 15)).map(x => x[1]);
}
const QUICK = 'm269149 m546554 m496243 m313369 m157336 t66573 m419430 m455207 m129 m361743 m20453 t48891 m8871 m324857 m396535 m2062 m76341 m372058 t67070 m693134 m346648 m803796 m329865 t94796 m354912 m120467 m447332 m122906 t246 m359724 m579974 m545611 m10719 m1035259 t94605 t124834'.split(' ');
const quick = () => {
  const p = S.quickWho || (who() === 'both' ? '' : who()); if (!p) return { p: '' };
  const done = S.quick[p], rated = Object.values(done).filter(v => v != null).length;
  return { p, rated, next: rated >= 20 ? null : QUICK.filter(id => !(id in done)).map(get).find(t => !t.gone), left: Math.max(0, 20 - rated) };
};
let nearlyKept = {};
const nearKept = t => { const k = `${t.id}|${version}|${S.since}`; if (nearlyKept.k !== k) nearlyKept = { k, l: near(t, fresh().filter(x => x.known > .12)) }; return nearlyKept.l; };
let simKept = {};
const similar = t => { const k = `${t.id}|${version}|${who()}|${S.since}|${S.hidden.length}`; if (simKept.k !== k) simKept = { k, l: near(t, fresh().filter(x => x.known > .12)).slice(0, 10) }; return simKept.l; };

// The spotlight: towards Everything, a film fills the top of Home, with a few more to flick between. words: { open, b, alt } names the button and its classes.
let spotAt = '', spotWas = '';
const spotFilms = () => { const h = home(); return [h.hero, ...(h.rows[0]?.items || []).filter(t => t !== h.hero).slice(0, 4)]; };
const spotPic = (t, w) => t.wide ? `https://image.tmdb.org/t/p/w${w}/${t.wide}.jpg` : '';
const spotNow = () => { const l = spotFilms(); return l.find(t => t.id === spotAt) || l[0]; };
const spotImg = (t, cls) => t.wide ? `<img class="${cls}" data-key="sp${t.id}" src="${spotPic(t, 780)}" srcset="${spotPic(t, 780)} 780w, ${spotPic(t, 1280)} 1280w" sizes="max(100vw, 150vh)" alt="" decoding="async">` : '';
const spotBack = () => { const t = spotNow(), was = spotWas && spotWas !== t.id && spotFilms().find(x => x.id === spotWas); return `${was ? spotImg(was, 'was') : ''}${spotImg(t, 'now')}`; };
const spotReel = () => { const t = spotNow(); return `<div class="spot-reel" role="group" aria-label="More for the spotlight">${spotFilms().map(x => `<button data-act="spot:${x.id}" data-fk="sp-${x.id}" aria-pressed="${x === t}" aria-label="${esc(x.title)}">${cover(x)}</button>`).join('')}</div>`; };
function spot(w = {}) {
  if (S.detail < 70) return ''; const t = spotNow(), p = palette(t); spotFilms().forEach(x => x.a || Catalogue.more(x));
  return `<section class="spot" style="--g:${p[0]}"><div class="spot-bg" data-key="spbg">${spotBack()}</div><div class="spot-in"><div class="spot-plate" data-key="pl${t.id}"><h1>${esc(t.title)}</h1><p>${esc(reason(t))}. ${mins(t)}, ${t.year}.</p><p>${esc(t.blurb)}</p><div class="k-acts"><button class="${w.b || 'k-btn'}" data-act="open:${t.id}" data-fk="spopen">${w.open || 'Open'}</button><button class="${w.alt || 'k-btn alt'}" data-act="save:${t.id}" data-fk="spsave">${isSaved(t) ? 'On your watchlist' : 'Add to watchlist'}</button></div></div>${spotReel()}</div></section>`;
}
async function spotTo(id) {
  const t = get(id), now = spotNow(); if (t === now) return; await ready(t); if (t.wide) { const i = new Image(); i.srcset = `${spotPic(t, 780)} 780w, ${spotPic(t, 1280)} 1280w`; i.sizes = 'max(100vw, 150vh)'; await Promise.race([i.decode().catch(() => {}), new Promise(r => setTimeout(r, 1500))]); }
  if (S.detail < 70) return; spotWas = now.id; spotAt = id; draw('spot');
}

// Drawing
let from = '', shared = '', land = 0, justLogged = '';
// Light, dark or whatever the device uses. Each viewer has their own choice, kept on this device.
const night = matchMedia('(prefers-color-scheme: dark)');
const look = () => S.look[who()] || 'auto';
const applyLook = () => { const d = document.documentElement.dataset, l = look(); if (l === 'auto') delete d.theme; else d.theme = l; d.shade = l === 'auto' ? night.matches ? 'dark' : 'light' : l; d.rich = S.detail <= 15 ? 0 : S.detail < 70 ? 1 : 2; Feel.wear(S.theme); };
night.addEventListener('change', () => applyLook());
function draw(kindOfChange = '') {
  applyLook(); if (kindOfChange === 'route') { Motion.cancel(); Feel.hide(); }
  const th = THEMES[S.theme], keep = {}, act = document.activeElement, fk = act && act.dataset ? act.dataset.fk : '', sel = fk && 'selectionStart' in act ? act.selectionStart : null;
  $$('[data-keep]', root).forEach(e => keep[e.dataset.keep] = [e.scrollLeft, e.scrollTop]);
  const sameRoute = kindOfChange !== 'route';
  const paint = () => {
    if (sameRoute || th.ownScroll) Motion.update(root, th.view(api));
    else {
      const had = new Map(); $$('img', root).forEach(i => { if (i.complete && i.naturalWidth) had.set(i.className + (i.srcset || i.src), i); });
      root.innerHTML = th.view(api);
      $$('img', root).forEach(i => { const k = i.className + (i.srcset || i.src), o = had.get(k); if (o) { had.delete(k); i.replaceWith(o); } }); // posters already loaded don't flicker
    }
    root.dataset.route = S.route; if (kindOfChange === 'reroll') root.offsetWidth; // so the deal can play again
    $$('[data-keep]', root).forEach(e => { const k = keep[e.dataset.keep]; if (k && (sameRoute || e.dataset.sticky)) { e.scrollLeft = k[0]; e.scrollTop = k[1]; } });
    if (th.after) th.after(root, api, kindOfChange);
    if (fk) { const f = $(`[data-fk="${CSS.escape(fk)}"]`, root); if (f && (sameRoute || f.matches('input'))) { f.focus({ preventScroll: true }); if (sel != null && f.setSelectionRange) try { f.setSelectionRange(sel, sel); } catch {} } }
    $$('input[type=range]', root).forEach(paintRange); Trailer.attach(root);
    if (!sameRoute && !th.ownScroll) scrollTo(0, land);
    if (!sameRoute && twin) { // the poster that was tapped becomes the one on the title page, and the other way round
      const c = S.route === 'title' ? $('[data-hero] .cover', root) : $$(`[data-act="open:${shared}"]`, root).map(b => Motion.coverNear(b, root)).find(Motion.onScreen);
      if (Motion.onScreen(c)) { c.style.viewTransitionName = 'poster'; twin = c; document.documentElement.dataset.nav = 'zoom'; } else twin = null;
    }
  };
  let twin = null;
  if (kindOfChange === 'route' && shared && th.transitions && !calm()) { const c = from === 'out' ? $('[data-hero] .cover', root) : origin && Motion.coverNear(origin, root); if (Motion.onScreen(c)) { c.style.viewTransitionName = 'poster'; twin = c; } }
  document.documentElement.dataset.nav = kindOfChange === 'route' ? from : '';
  let done = null; // settles once the new page is in place
  if (kindOfChange === 'route' && th.transitions && document.startViewTransition && !calm()) { const v = fading = document.startViewTransition(paint); done = v.updateCallbackDone.catch(() => {}); v.ready.catch(() => {}); v.finished.catch(() => {}).then(() => { if (fading === v) fading = null; if (twin) twin.style.viewTransitionName = ''; }); } else paint();
  if (kindOfChange === 'route') { if (done) done.then(() => shared = ''); else shared = ''; }
  return done;
}
const paintRange = e => e.style.setProperty('--v', ((e.value - e.min) / (e.max - e.min) * 100) + '%');
// Give a title's details a moment to arrive, so the page doesn't jump once it's open.
const ready = t => t && !t.gone && !t.a ? Promise.race([Catalogue.more(t), new Promise(r => setTimeout(r, 350))]) : null;
let fading = null; // the fade between two pages, while it runs
let trip = 0, origin = null; // origin: the button that was tapped to open a title
async function go(route, title, el) {
  if (route === 'settings' || route === 'who') Sync.prepare();
  const mine = ++trip;
  const want = route === 'title' ? get(title || S.title) : route === 'home' ? home().hero : null, wait = ready(want); if (wait) { await wait; if (mine !== trip) return; }
  if (route !== S.route || (title && title !== S.title)) { past.push([S.route, S.title, scrollY]); if (past.length > 30) past.shift(); }
  from = ['title', 'log', 'quick', 'themes'].includes(route) ? 'in' : 'tab'; S.route = route; if (title) S.title = title; origin = el && el.isConnected ? el : null; shared = route === 'title' && origin ? S.title : ''; land = 0; save(); await draw('route');
}
function back() { trip++; const p = past.pop() || ['home', '', 0]; from = 'out'; shared = S.route === 'title' && p[0] !== 'title' ? S.title : ''; origin = null; land = p[2] || 0; S.route = p[0]; if (p[1]) S.title = p[1]; if (S.route === 'log' && !S.draft) S.route = 'home'; save(); draw('route'); }
let undo = null;
function toast(msg, undoFn) { undo = undoFn || null; let t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${undoFn ? '<button data-act="undo">Undo</button>' : ''}`; t.className = 'on'; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.className = '', 5000); }
// A theme's files are fetched the first time it's needed, and kept for the rest of the visit.
const fetched = {};
const need = id => fetched[id] ||= new Promise((ok, no) => {
  const add = (tag, o) => { const x = Object.assign(document.createElement(tag), o); document.head.append(x); return x; }, t = THEMES[id]; if (t.fonts) add('link', { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${t.fonts}&display=swap` });
  let left = 2; const one = () => { if (!--left) t.view ? ok() : no(Error('empty theme')); }; [add('link', { rel: 'stylesheet', href: `themes/${id}/theme.css` }), add('script', { src: `themes/${id}/theme.js` })].forEach(x => { x.onload = one; x.onerror = no; });
}).catch(e => { delete fetched[id]; throw e; });
let changing = '';
async function setTheme(id) {
  if (id === S.theme || !THEMES[id] || changing === id) return; changing = id; const b = $('#boot');
  try { await need(id); } catch { if (changing === id) { changing = ''; toast("That theme didn't load. Check your connection and try again"); } return; } if (changing !== id) return; changing = '';
  if (THEMES[S.theme].leave) THEMES[S.theme].leave();
  b.className = 'boot-' + id + ' on'; b.innerHTML = THEMES[id].boot || '';
  await new Promise(r => setTimeout(r, calm() ? 0 : 380));
  S.theme = id; root.innerHTML = ''; save(); document.documentElement.dataset.platform = id; if (S.route === 'who') S.route = 'home'; draw(); scrollTo(0, 0);
  setTimeout(() => b.classList.add('off'), calm() ? 0 : 650); setTimeout(() => b.className = '', calm() ? 10 : 1150);
}
// The form for a new entry starts from what they said in the quick start, if they rated it there.
const firstRatings = id => Object.fromEntries(['p1', 'p2'].map(p => [p, { like: S.quick[p][id] != null ? startLike(S.quick[p][id]) : 60, fit: 60 }]));
const newDraft = (t, e) => e && e.starter ? { ...e, date: today(), ratings: firstRatings(e.title) } : e ? JSON.parse(JSON.stringify(e)) : { title: t.id, who: who(), season: t.type === 'tv' ? 1 : 0, date: today(), moodBefore: S.mood, moodAfter: '', occasion: '', where: 'Home', ratings: firstRatings(t.id) };
// Taking an entry off the list takes its quick-start rating with it, or that would come straight back.
const forget = e => Object.keys(e.ratings).forEach(p => { if (S.quick[p][e.title] != null && !S.diary.some(x => x.title === e.title && x.ratings[p])) S.quick[p] = { ...S.quick[p], [e.title]: null }; });

let sure = '', codeText = ''; // sure: the button waiting for its second tap
const twice = k => { if (sure === k) { sure = ''; return true; } sure = k; draw(); setTimeout(() => { if (sure === k) { sure = ''; if (S.route === 'settings') draw(); } }, 5000); return false; };
const ACT = {
  go: v => go(v), open: (v, b) => go('title', v, b), back, home: () => go('home'),
  viewer: v => { S.viewer = v; S.quickWho = ''; if (S.route === 'who') go('home'); else { save(); draw(); toast(v === 'both' ? 'Picking for both of you' : `Picking for ${NAMES[v]}`); } },
  mood: v => { S.mood = S.mood === v ? '' : v; save(); draw(); },
  type: v => { S.type = v; save(); draw(); },
  spot: v => { spotTo(v); },
  reroll: () => { S.seed = (S.seed * 31 + 17) % 99991; save(); if (THEMES[S.theme].reroll) THEMES[S.theme].reroll(root, api, () => draw('reroll')); else draw('reroll'); },
  say: v => { askAgain(); S.ask = S.asked = v; save(); draw('ask'); },
  clearask: () => { S.ask = S.asked = ''; save(); draw(); const i = $('[data-ask]'); if (i) i.focus(); },
  look: v => { S.look = { ...S.look, [who()]: v }; save(); draw(); },
  since: v => { S.since = +v; save(); draw(); },
  wl: v => { S.wl = { ...S.wl, [v]: !S.wl[v] }; save(); draw(); },
  service: v => { S.services = S.services.includes(v) ? S.services.filter(x => x !== v) : [...S.services, v]; Catalogue.mine = S.services; save(); draw(); },
  shops: () => { allShops = true; draw(); },
  spin: (v, b) => Motion.spin(b.closest('main,.w-win') || root, e => { const b = e.matches('[data-act^="open:"]') ? e : $('[data-act^="open:"]', e); go('title', b.dataset.act.slice(5), b); }),
  find: async () => { S.ask = S.asked = ''; await go('ask'); const i = $$('[data-ask]', root).find(e => e.offsetWidth && e.closest('main,.w-win')) || $$('[data-ask]', root).find(e => e.offsetWidth); if (i) i.focus(); },
  tvplay: (v, b) => Trailer.play(b), tvsound: (v, b) => Trailer.sound(b), tvfull: (v, b) => Trailer.full(b),
  save: (v, b) => { const has = S.saved.includes(v), at = S.saved.indexOf(v); S.saved = has ? S.saved.filter(x => x !== v) : [v, ...S.saved]; if (!has) Motion.fly(b && Motion.coverNear(b, root), THEMES[S.theme]); save(); draw(); toast(has ? 'Off your watchlist' : 'On your watchlist', () => { S.saved = S.saved.filter(x => x !== v); if (has) S.saved.splice(at, 0, v); }); },
  hide: v => { if (S.hidden.includes(v)) { S.hidden = S.hidden.filter(x => x !== v); save(); draw(); toast('It can be suggested again'); return; } S.hidden.push(v); save(); if (S.route === 'title') back(); else draw(); toast(`${get(v).title} won't be suggested`, () => { S.hidden = S.hidden.filter(x => x !== v); }); },
  log: v => { S.draft = newDraft(get(v)); go('log', v); },
  edit: v => { const e = watched().find(x => x.id === v); if (!e) return; S.draft = newDraft(null, e); go('log', e.title); },
  del: v => { const old = watched().find(x => x.id === v), was = { ...S.quick }; if (!old) return; S.diary = S.diary.filter(x => x.id !== v); forget(old); rebuild(); save(); if (S.route === 'log') { S.draft = null; go('diary'); } else draw(); toast('Removed from the diary', () => { if (!old.starter) S.diary = [old, ...S.diary].sort((a, b) => b.date.localeCompare(a.date)); Object.keys(old.ratings).forEach(p => { if (was[p][old.title] != null) S.quick[p] = { ...S.quick[p], [old.title]: was[p][old.title] }; }); rebuild(); }); },
  set: v => { const i = v.indexOf('='), k = v.slice(0, i), x = v.slice(i + 1); S.draft[k] = k === 'season' ? +x : (S.draft[k] === x && !['who'].includes(k) ? '' : x); save(); draw(); },
  done: () => {
    const d = S.draft, ps = d.who === 'both' ? ['p1', 'p2'] : [d.who]; d.ratings = Object.fromEntries(ps.map(p => [p, d.ratings[p] || { like: 60, fit: 60 }]));
    const edit = !!d.id; if (!edit || d.starter) d.id = 'd' + Date.now(); delete d.starter; // a quick-start rating becomes a full entry
    S.diary = [d, ...S.diary.filter(x => x.id !== d.id)].sort((a, b) => b.date.localeCompare(a.date)); S.saved = S.saved.filter(x => x !== d.title); S.draft = null; rebuild(); save(); justLogged = d.id; setTimeout(() => justLogged = '', 1600); go('diary'); toast(edit ? 'Changes saved' : 'Added to the diary');
  },
  quickwho: v => { S.quickWho = v; go('quick'); },
  rate: v => { const q = quick(); if (!q.next) return; const id = q.next.id, p = q.p; Motion.toss($('[data-hero] .cover', root), THEMES[S.theme], v === 'skip' ? null : +v); S.quick[p][id] = v === 'skip' ? null : +v; rebuild(); save(); draw('rate'); },
  unrate: () => { const q = quick(), ks = Object.keys(S.quick[q.p] || {}); if (ks.length) { delete S.quick[q.p][ks[ks.length - 1]]; rebuild(); save(); draw('rate'); } },
  theme: v => setTheme(v),
  sample: () => {
    const T = n => TITLES.find(t => t.title === n)?.id || TITLES[0].id, mk = (n, w, ago, mb, oc, wh, ma, a, b, season = 0) => { const d = new Date(); d.setDate(d.getDate() - ago); return { id: 's' + n, title: T(n), who: w, season, date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, moodBefore: mb, occasion: oc, where: wh, moodAfter: ma, ratings: w === 'both' ? { p1: { like: a[0], fit: a[1] }, p2: { like: b[0], fit: b[1] } } : { [w]: { like: a[0], fit: a[1] } } }; };
    S.diary = [mk('Game Night', 'both', 2, 'tired', 'Quiet night in', 'Home', 'happy', [84, 90], [78, 88]), mk('Parasite', 'both', 9, 'curious', 'Date night', 'Home', 'stressed', [92, 80], [81, 62]), mk('Derry Girls', 'p2', 12, 'stressed', 'On in the background', 'Home', 'happy', [88, 93], null, 1), mk('Ford v Ferrari', 'p1', 16, 'bored', 'Quiet night in', 'Home', 'happy', [90, 86]), mk('A Quiet Place', 'both', 24, 'tired', 'With friends', "Friend's place", 'stressed', [58, 30], [34, 18]), ...S.diary]; S.sample = true; rebuild(); save(); draw(); toast('Five made-up entries added');
  },
  signin: () => Sync.signIn(), signout: () => Sync.signOut(), addmine: () => { Sync.add(); toast('Added to your account'); }, leavemine: () => { Sync.leave(); toast('Left out'); },
  linkcode: () => Sync.makeCode(), copycode: () => navigator.clipboard.writeText(Sync.code).then(() => toast('Code copied'), () => toast('Copying is blocked here. Type it in instead')),
  usecode: async () => { if (await Sync.useCode(codeText)) { codeText = ''; draw(); } }, unlink: v => { if (twice('unlink' + v)) Sync.unlink(v); }, deleteme: () => { if (twice('delete')) { draw(); Sync.remove(); } },
  reset: () => {
    if (Sync.on && !twice('reset')) return; // it would clear both people's devices
    const o = S; S = Object.assign(blank(), { real: true, names: o.names, theme: o.theme, detail: o.detail, route: 'who' }); Catalogue.mine = []; rebuild(); save(); draw('route'); toast('Everything cleared', () => { S = o; Catalogue.mine = S.services; rebuild(); }); },
  undo: () => { if (undo) { undo(); undo = null; save(); draw(); $('#toast').className = ''; } },
};
// TMDB asks for this exact notice and its logo, and for JustWatch to be named beside where-to-watch listings.
// The links come from a second source, which asks for its full name and a link to it wherever they are shown.
const SOURCE = '<a href="https://www.movieofthenight.com/about/api" target="_blank" rel="noopener">Streaming Availability API by Movie of the Night</a>';
const credits = { tmdb: 'This product uses the TMDB API but is not endorsed or certified by TMDB.', logo: '<img class="tmdb" src="img/tmdb.svg" alt="TMDB" width="68" height="49">', get watch() { return `Where-to-watch listings come from JustWatch, for Australia.${Catalogue.meta.links ? ` Links and some listings are provided by ${SOURCE}.` : ''}`; }, get listing() { return `Listings for Australia, from JustWatch${Catalogue.meta.links ? ` and ${SOURCE}` : ''}.`; }, get size() { return `${(Catalogue.meta.count + (Catalogue.meta.olderCount || 0) + Catalogue.meta.search).toLocaleString('en-AU')} titles, updated ${niceDate(Catalogue.meta.built).replace(/^\w+, /, '')}`; } };
const isSaved = t => S.saved.includes(t.id);
const api = {
  spot, spotBack, spotReel, spotNow, find: search, get richText() { return S.detail < 8 ? 'One pick, and nothing else.' : S.detail <= 15 ? 'A few rows, with no extras.' : S.detail < 70 ? 'Rows, plus a quick look when you rest on a poster. Go further for a spotlight film across the top of Home.' : 'All of it, with a spotlight film across the top of Home.'; }, get rich() { return S.detail <= 15 ? 0 : S.detail < 70 ? 1 : 2; },
  // How far back suggestions go. Hidden until the catalogue that has the older titles ready is published.
  get years() { return Catalogue.meta.older ? { list: [[2000, '2000 on'], [1990, '1990 on'], [1980, '1980 on'], [1970, '1970 on'], [0, 'Any year']], note: 'Home, Shuffle and other suggestions stay within this. Ask always covers every year.' } : null; },
  isSaved, watchlist, services, watchNow, look, has: n => S.services.includes(n), get readyText() { return S.services.length ? 'On your services' : 'Streaming now'; },
  // The same options as one list, so a shop that rents and sells it appears once.
  shopsFor: t => { const rows = []; (t.ways || []).forEach(([k, l]) => (l.length ? l : [{ name: 'Available', link: '' }]).forEach(o => { const r = rows.find(r => r.name === o.name && r.link === o.link); if (r) r.kinds.push(k.toLowerCase()); else rows.push({ ...o, kinds: [k] }); })); return rows.map(r => ({ ...r, kind: r.kinds.length > 2 ? `${r.kinds.slice(0, -1).join(', ')} or ${r.kinds.at(-1)}` : r.kinds.join(' or ') })); },
  // One way to watch, as a link to the title's own page when there is one.
  option: (o, inside = '') => o.link ? `<a href="${esc(o.link)}" target="_blank" rel="noopener noreferrer">${esc(o.name)}${o.via ? ` <small>through ${esc(o.via)}</small>` : ''}${inside}</a>` : `<span>${esc(o.name)}</span>`,
  tmdbText: t => { const l = (t.ways || []).flatMap(w => w[1]), n = l.filter(o => o.link).length; return n && n === l.length ? 'See the listing on TMDB' : n ? 'Find the others on TMDB' : 'See the options on TMDB'; },
  trailer: (t, words) => Trailer.html(t, words), get justLogged() { return justLogged; }, get origin() { return origin; },
  // The one-tap watchlist button that sits on a poster.
  add: (t, on = 'check', off = 'plus') => `<button class="add" data-act="save:${t.id}" data-fk="ad${t.id}" aria-pressed="${isSaved(t)}" aria-label="${isSaved(t) ? 'Take' : 'Put'} ${esc(t.title)} ${isSaved(t) ? 'off' : 'on'} your watchlist">${icon(isSaved(t) ? on : off, 2.4)}</button>`,
  // The watched list for whoever is watching, and the words for an entry that came from the quick start.
  get watched() { return theirs(); }, when: e => e.starter ? 'Earlier' : niceDate(e.date), starterNote: 'From the first 20 ratings',
  get S() { return S; }, esc, $, $$, get, home, ask, random, quick, similar, score, rank, reason, mins, kind, niceDate, credits, sync: Sync, get codeText() { return codeText; }, sure: (k, first, second) => sure === k ? second : first, get resetText() { return sure === 'reset' ? 'Tap again to clear it on every device' : 'Clear everything'; }, NAMES, initial, who, seen, go, draw, save, toast, calm, topTones, day, THEMES, themeGroups,
  pct: x => Math.round(x * 100), model: () => model,
  list: { mood: Object.entries(MOODS).map(([k, m]) => [k, m.label]), occasion: OCCASIONS.map(x => [x, x]), where: PLACES.map(x => [x, x]) },
};
window.App = {
  theme(t) { Object.assign(THEMES[t.id], t); },
  async start() {
    root = $('#app'); setNames(); if (!THEMES[S.theme]) S.theme = 'apple'; document.documentElement.dataset.platform = S.theme; listen(); Feel.start(api, root);
    const boot = $('#boot'), theme = need(S.theme).catch(() => { S.theme = 'apple'; document.documentElement.dataset.platform = 'apple'; return need('apple'); }); let slow; theme.then(() => { slow = setTimeout(() => { boot.className = `boot-${S.theme} on`; boot.innerHTML = THEMES[S.theme].boot || ''; }, 250); }, () => {});
    try { await Promise.all([Catalogue.load(), theme]); } catch { clearTimeout(slow); boot.className = ''; root.innerHTML = '<main class="no-load"><h1>The catalogue didn\'t load</h1><p>Check your connection, then try again.</p><button onclick="location.reload()">Try again</button></main>'; return; }
    S = fromSample(S); Catalogue.mine = S.services; const used = [S.title, S.draft?.title, ...S.saved, ...S.diary.map(e => e.title), ...Object.keys(S.quick.p1), ...Object.keys(S.quick.p2)];
    const extra = Catalogue.extra; if (used.some(id => id && !Catalogue.get(id))) await extra(); else setTimeout(extra, 1500);
    if ((S.route === 'log' && !S.draft) || (S.route === 'title' && get(S.title)?.gone !== undefined)) S.route = 'home';
    save(); rebuild(); Catalogue.onchange(() => draw()); if (S.route === 'title') await ready(get(S.title));
    clearTimeout(slow); draw(); Taste.warm();
    Sync.start({
      read: () => ({ names: S.names, quick: S.quick, diary: S.diary, saved: S.saved, hidden: S.hidden, services: S.services }), toast,
      write(x) { Object.assign(S, x, { sample: x.diary.some(e => e.id[0] === 's') }); Catalogue.mine = S.services; setNames(); rebuild(); save(); Taste.warm(); if ([...S.saved, ...S.diary.map(e => e.title), ...Object.keys(S.quick.p1), ...Object.keys(S.quick.p2)].some(id => !Catalogue.get(id))) extra().then(() => { rebuild(); Sync.redraw(); }); },
      draw(changed) { if (S.route !== 'log' && (changed || S.route === 'settings' || S.route === 'who')) draw(); },
      offer() { if (S.route === 'who') go('settings'); else if (S.route === 'settings') { scrollTo(0, 0); $$('[data-keep]', root).forEach(e => e.scrollTop = 0); } }, // the offer is at the top
    });
    if (S.route === 'who' || S.route === 'settings') Sync.prepare(); if (boot.className) { boot.classList.add('off'); setTimeout(() => boot.className = '', calm() ? 0 : 500); }
  },
};
function listen() {
    // The browser ignores the whole page during a fade, so a tap then ends the fade and goes to whatever is under it.
    let early = null;
    document.addEventListener('pointerdown', () => { early = fading; if (fading) fading.skipTransition(); }, true);
    document.addEventListener('click', async e => { let at = e.target; if (early && at === document.documentElement) { const v = early; early = null; await v.updateCallbackDone.catch(() => {}); at = document.elementFromPoint(e.clientX, e.clientY) || at; } const b = at.closest('[data-act]'); if (!b || b.disabled) return; const s = b.dataset.act, i = s.indexOf(':'); const k = i < 0 ? s : s.slice(0, i), v = i < 0 ? '' : s.slice(i + 1); if (ACT[k]) ACT[k](v, b, e); else if (THEMES[S.theme].act) THEMES[S.theme].act(k, v, b, e, api); });
    document.addEventListener('focusin', e => { if (e.target.dataset && e.target.dataset.ask != null) Ask.load(); }); // ready by the time they've finished typing
    document.addEventListener('submit', e => { e.preventDefault(); if (e.target.matches('[data-codeform]')) ACT.usecode(); if (e.target.matches('[data-askform]')) { askAgain(); S.asked = S.ask; save(); S.route === 'ask' ? draw('ask') : go('ask'); } });
    document.addEventListener('input', e => {
      const t = e.target; if (t.type === 'range') paintRange(t);
      if (t.dataset.ask != null) { S.ask = t.value; save(); }
      else if (t.dataset.detail != null) { S.detail = +t.value; save(); clearTimeout(last); last = setTimeout(() => draw(), 60); }
      else if (t.dataset.rate) { const [p, k] = t.dataset.rate.split('.'); (S.draft.ratings[p] ||= { like: 60, fit: 60 })[k] = +t.value; const o = $(`[data-out="${p}.${k}"]`, root); if (o) o.textContent = t.value; save(); }
      else if (t.dataset.code != null) codeText = t.value;
      else if (t.dataset.name) { setNames({ [t.dataset.name]: t.value.slice(0, 20) }); save(); }
      else if (t.dataset.date != null && t.value) { S.draft.date = t.value; save(); }
    });
    document.addEventListener('change', e => { if (e.target.dataset.name) draw(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && ['title', 'log', 'quick', 'themes'].includes(S.route) && !THEMES[S.theme].ownScroll) back(); });
}
}
