// App state and shared logic. Themes ask this for data and draw everything themselves.
{
const KEY = 'picker.v1';
const blank = () => ({ names: {}, viewer: '', theme: 'apple', detail: 55, mood: '', quick: { p1: {}, p2: {} }, diary: [], saved: [], hidden: [], ask: '', asked: '', type: 'all', seed: 7, route: 'who', title: '', draft: null, quickWho: '', sample: false });
// The first draft used other ids for the two people. Anything saved under those moves to p1 and p2, in the same order.
const convert = o => {
  const old = Object.keys(o.quick || {}).filter(k => k !== 'p1' && k !== 'p2'); if (old.length !== 2) return o;
  const id = w => ['p1', 'p2'][old.indexOf(w)] || w, keys = m => Object.fromEntries(Object.entries(m || {}).map(([k, v]) => [id(k), v]));
  const entry = e => e && ({ ...e, who: id(e.who), ratings: keys(e.ratings) }), label = w => w[0].toUpperCase() + w.slice(1);
  return { ...o, names: { p1: label(old[0]), p2: label(old[1]) }, viewer: id(o.viewer), quickWho: id(o.quickWho), quick: keys(o.quick), diary: (o.diary || []).map(entry), draft: entry(o.draft) };
};
let S = blank();
try { S = Object.assign(blank(), convert(JSON.parse(localStorage.getItem(KEY) || '{}'))); } catch {}
const THEMES = {}; let root, model, last = '', past = [], pageScroll = {}, toastTimer;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Real names never go in the code: they are saved data, and will come from Firestore after sign-in through App.names().
const NAMES = { both: 'Both' };
const setNames = n => { S.names = { ...S.names, ...n }; ['p1', 'p2'].forEach((p, i) => NAMES[p] = String(S.names[p] || '').replace(/[<>&"]/g, '').trim() || `Person ${i + 1}`); };
const initial = p => NAMES.p1[0].toUpperCase() === NAMES.p2[0].toUpperCase() ? p[1] : NAMES[p][0].toUpperCase();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const get = id => TITLES.find(t => t.id === id);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const niceDate = s => { const [y, m, d] = s.split('-'); return new Date(+y, m - 1, +d).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }); };
const mins = t => t.type === 'tv' ? `${t.mins} min episodes` : `${Math.floor(t.mins / 60)}h ${String(t.mins % 60).padStart(2, '0')}m`;
const kind = t => t.type === 'tv' ? (t.seasons === 1 ? '1 season' : `${t.seasons} seasons`) : 'Movie';
const rebuild = () => { model = Taste.build(S.quick, S.diary); };
const who = () => S.viewer || 'both';
const seen = t => S.diary.some(e => e.title === t.id && (e.who === who() || e.who === 'both' || who() === 'both'));
const pool = () => TITLES.filter(t => t.year >= 2000 && !S.hidden.includes(t.id));
const fresh = byType => { const l = pool().filter(t => !seen(t) && (!byType || S.type === 'all' || t.type === S.type)); return l.length ? l : TITLES.filter(t => t.year >= 2000); };
const moodV = () => S.mood ? MOODS[S.mood].v : null;
const score = (t, v = moodV()) => model.score(t, who(), v);
const festive = t => t.genres.includes('Christmas') && new Date().getMonth() !== 11 ? .25 : 0; // Christmas titles wait for December
const rank = (list, v = moodV()) => list.map(t => { const s = score(t, v); s.total -= festive(t); return { t, s }; }).sort((a, b) => b.s.total - a.s.total || b.t.year - a.t.year);
const TONE = ['light', 'funny', 'cosy', 'romantic', 'sad', 'tense', 'action-packed', 'clever', 'full of wonder', 'odd', 'scary'];
const topTones = (t, n = 2) => t.tone.map((v, i) => [v, TONE[i]]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
const reason = (t, s = score(t), v = moodV()) => {
  if (s.because) return `Because you liked ${s.because.title}`;
  if (v) { const hit = v.map((m, i) => [m * (t.tone[i] - .3), i]).sort((a, b) => b[0] - a[0]).filter(x => x[0] > .1 && v[x[1]] > 0 && t.tone[x[1]] > .5).slice(0, 2).map(x => TONE[x[1]]); if (hit.length) { const h = hit.join(' and '); return h[0].toUpperCase() + h.slice(1); } }
  const h = topTones(t).join(' and '); return h[0].toUpperCase() + h.slice(1);
};
const day = () => new Date().toLocaleDateString('en-AU', { weekday: 'long' });
// One wildcard: decent on average, but a title the model is unsure about.
const wildcard = (skip) => { const r = rank(fresh()).filter(x => !skip.includes(x.t.id)); const mid = r.slice(Math.floor(r.length * .25), Math.floor(r.length * .75)); return (mid.sort((a, b) => b.s.sd - a.s.sd || a.t.i - b.t.i)[S.seed % Math.min(5, mid.length || 1)] || {}).t; };

function home() {
  const all = rank(fresh(S.theme === 'windows')).map(x => x.t); const hero = all[0];
  const rest = all.slice(1), used = new Set([hero && hero.id]);
  const row = (id, title, list, n = 14, least = 3) => list.length >= least ? { id, title, items: list.slice(0, n) } : null;
  const wild = wildcard(all.slice(0, 9).map(t => t.id));
  const first = rest.slice(0, 11); if (wild) first.splice(3, 0, wild);
  const loved = S.diary.filter(e => Object.values(e.ratings).some(r => r && r.like >= 75)).map(e => get(e.title))[0];
  const near = loved ? all.filter(t => t.id !== loved.id).map(t => [t, Taste.cos(t.tone, loved.tone) + t.genres.filter(g => loved.genres.includes(g)).length * .15]).sort((a, b) => b[1] - a[1]).map(x => x[0]) : [];
  const cat = f => all.filter(f);
  let rows = [
    row('top', S.mood ? `When you're ${MOODS[S.mood].label.toLowerCase()}` : `Good for ${day()} night`, first),
    row('saved', 'Saved for later', S.saved.map(get).filter(t => t && !seen(t)), 14, 1),
    loved && row('near', `More like ${loved.title}`, near, 10),
    row('short', 'Under 100 minutes', cat(t => t.type === 'movie' && t.mins < 100)),
    row('ep', 'Half-hour shows', cat(t => t.type === 'tv' && t.mins <= 32)),
    row('laugh', 'Proper laughs', cat(t => t.tone[1] > .85)),
    row('anim', 'Animated', cat(t => t.genres.includes('Animation'))),
    row('edge', 'Keeps you on edge', cat(t => t.tone[5] > .7)),
    row('asia', 'Korean, Japanese and Cantonese', cat(t => /Korean|Japanese|Cantonese/.test(t.lang))),
    row('india', 'Hindi and Telugu', cat(t => /Hindi|Telugu/.test(t.lang))),
    row('love', 'Love stories', cat(t => t.genres.includes('Romance'))),
    row('sport', 'Sport and speed', cat(t => t.genres.includes('Sport'))),
    row('new', 'From the last few years', [...all].sort((a, b) => b.year - a.year)),
  ].filter(Boolean);
  const n = S.detail < 8 ? 0 : Math.max(1, Math.round(S.detail / 100 * rows.length));
  return { hero, rows: rows.slice(0, n), wild };
}
function ask() {
  const q = S.asked.trim(); if (!q) return null;
  const r = readMood(q), ql = q.toLowerCase();
  const byName = ql.length > 2 ? TITLES.filter(t => t.title.toLowerCase().includes(ql)) : [];
  let list = fresh();
  if (r.genres.length) list = list.filter(t => r.genres.some(g => t.genres.includes(g)));
  if (r.langs.length) list = list.filter(t => r.langs.includes(t.lang));
  if (r.max) list = list.filter(t => t.mins <= r.max);
  if (r.type) list = list.filter(t => t.type === r.type);
  const n = 1 + Math.round(S.detail / 100 * 11);
  const known = r.v || r.tags.length;
  return { byName, tags: r.tags, picks: known ? rank(list, r.v).slice(0, n).map(x => ({ t: x.t, why: reason(x.t, x.s, r.v) })) : [], known };
}
function random() {
  let list = fresh(true), s = S.seed * 7919 + 13, out = [...list];
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out.slice(0, 3 + Math.round(S.detail / 100 * 15));
}
const QUICK = ['Zootopia', 'Knives Out', 'Parasite', 'La La Land', 'Interstellar', 'The Good Place', 'Get Out', 'Crazy Rich Asians', 'Spirited Away', 'Top Gun: Maverick', '3 Idiots', 'Brooklyn Nine-Nine', 'How the Grinch Stole Christmas', 'Spider-Man: Into the Spider-Verse', 'Train to Busan', 'Ratatouille', 'Mad Max: Fury Road', 'Your Name', 'Fleabag', 'Dune: Part Two', 'Paddington 2', 'KPop Demon Hunters', 'Arrival', 'Crash Landing on You', 'Coco', 'The Grand Budapest Hotel', 'A Quiet Place', 'About Time', 'Avatar: The Last Airbender', 'Ford v Ferrari', 'RRR', 'Everything Everywhere All at Once', 'Elf', 'The Naked Gun', 'Arcane', 'Heartstopper'].map(n => TITLES.find(t => t.title === n));
const quick = () => {
  const p = S.quickWho || (who() === 'both' ? '' : who()); if (!p) return { p: '' };
  const done = S.quick[p], rated = Object.values(done).filter(v => v != null).length;
  return { p, rated, next: rated >= 20 ? null : QUICK.find(t => !(t.id in done)), left: Math.max(0, 20 - rated) };
};
const similar = t => fresh().filter(x => x.id !== t.id).map(x => [x, Taste.cos(x.tone, t.tone) + x.genres.filter(g => t.genres.includes(g)).length * .12]).sort((a, b) => b[1] - a[1]).slice(0, 10).map(x => x[0]);

// Drawing
let from = '';
function draw(kindOfChange = '') {
  const th = THEMES[S.theme], keep = {}, act = document.activeElement, fk = act && act.dataset ? act.dataset.fk : '', sel = fk && 'selectionStart' in act ? act.selectionStart : null;
  $$('[data-keep]', root).forEach(e => keep[e.dataset.keep] = [e.scrollLeft, e.scrollTop]);
  const sameRoute = kindOfChange !== 'route';
  const paint = () => {
    root.innerHTML = th.view(api); root.dataset.route = S.route;
    $$('[data-keep]', root).forEach(e => { const k = keep[e.dataset.keep]; if (k && (sameRoute || e.dataset.sticky)) { e.scrollLeft = k[0]; e.scrollTop = k[1]; } });
    if (th.after) th.after(root, api, kindOfChange);
    if (fk) { const f = $(`[data-fk="${CSS.escape(fk)}"]`, root); if (f && (sameRoute || f.matches('input'))) { f.focus({ preventScroll: true }); if (sel != null && f.setSelectionRange) try { f.setSelectionRange(sel, sel); } catch {} } }
    $$('input[type=range]', root).forEach(paintRange);
  };
  document.documentElement.dataset.nav = kindOfChange === 'route' ? from : '';
  if (kindOfChange === 'route' && th.transitions && document.startViewTransition && !calm()) { const v = document.startViewTransition(paint); v.ready.catch(() => {}); v.finished.catch(() => {}); } else paint();
}
const paintRange = e => e.style.setProperty('--v', ((e.value - e.min) / (e.max - e.min) * 100) + '%');
function go(route, title) {
  if (route !== S.route || (title && title !== S.title)) { past.push([S.route, S.title]); if (past.length > 30) past.shift(); }
  from = ['title', 'log', 'quick', 'themes'].includes(route) ? 'in' : 'tab'; S.route = route; if (title) S.title = title; save(); draw('route');
  if (!THEMES[S.theme].ownScroll) scrollTo(0, 0);
}
function back() { const p = past.pop() || ['home', '']; from = 'out'; S.route = p[0]; if (p[1]) S.title = p[1]; if (S.route === 'log' && !S.draft) S.route = 'home'; save(); draw('route'); if (!THEMES[S.theme].ownScroll) scrollTo(0, 0); }
let undo = null;
function toast(msg, undoFn) { undo = undoFn || null; let t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${undoFn ? '<button data-act="undo">Undo</button>' : ''}`; t.className = 'on'; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.className = '', 5000); }
async function setTheme(id) {
  if (id === S.theme) return; const b = $('#boot');
  if (THEMES[S.theme].leave) THEMES[S.theme].leave();
  b.className = 'boot-' + id + ' on'; b.innerHTML = THEMES[id].boot || '';
  await new Promise(r => setTimeout(r, calm() ? 0 : 380));
  S.theme = id; save(); document.documentElement.dataset.platform = id; if (S.route === 'who') S.route = 'home'; draw(); scrollTo(0, 0);
  setTimeout(() => b.classList.add('off'), calm() ? 0 : 650); setTimeout(() => b.className = '', calm() ? 10 : 1150);
}
const newDraft = (t, e) => e ? JSON.parse(JSON.stringify(e)) : { title: t.id, who: who(), season: t.type === 'tv' ? 1 : 0, date: today(), moodBefore: S.mood, moodAfter: '', occasion: '', where: 'Home', ratings: { p1: { like: 60, fit: 60 }, p2: { like: 60, fit: 60 } } };

const ACT = {
  go: v => go(v), open: v => go('title', v), back, home: () => go('home'),
  viewer: v => { S.viewer = v; S.quickWho = ''; if (S.route === 'who') go('home'); else { save(); draw(); toast(v === 'both' ? 'Picking for both of you' : `Picking for ${NAMES[v]}`); } },
  mood: v => { S.mood = S.mood === v ? '' : v; save(); draw(); },
  type: v => { S.type = v; save(); draw(); },
  reroll: () => { S.seed = (S.seed * 31 + 17) % 99991; save(); if (THEMES[S.theme].reroll) THEMES[S.theme].reroll(root, api, () => draw('reroll')); else draw('reroll'); },
  say: v => { S.ask = S.asked = v; save(); draw('ask'); },
  clearask: () => { S.ask = S.asked = ''; save(); draw(); const i = $('[data-ask]'); if (i) i.focus(); },
  save: v => { const has = S.saved.includes(v), old = [...S.saved]; S.saved = has ? S.saved.filter(x => x !== v) : [v, ...S.saved]; save(); draw(); toast(has ? 'Removed from Saved' : 'Saved for later', () => { S.saved = old; }); },
  hide: v => { const old = [...S.hidden]; if (S.hidden.includes(v)) { S.hidden = S.hidden.filter(x => x !== v); save(); draw(); toast('It can be suggested again'); return; } S.hidden.push(v); save(); if (S.route === 'title') back(); else draw(); toast(`${get(v).title} won't be suggested`, () => { S.hidden = old; }); },
  log: v => { S.draft = newDraft(get(v)); go('log', v); },
  edit: v => { const e = S.diary.find(x => x.id === v); S.draft = newDraft(null, e); go('log', e.title); },
  del: v => { const old = [...S.diary]; S.diary = S.diary.filter(x => x.id !== v); rebuild(); save(); if (S.route === 'log') { S.draft = null; go('diary'); } else draw(); toast('Removed from the diary', () => { S.diary = old; rebuild(); }); },
  set: v => { const i = v.indexOf('='), k = v.slice(0, i), x = v.slice(i + 1); S.draft[k] = k === 'season' ? +x : (S.draft[k] === x && !['who'].includes(k) ? '' : x); save(); draw(); },
  done: () => {
    const d = S.draft, ps = d.who === 'both' ? ['p1', 'p2'] : [d.who]; d.ratings = Object.fromEntries(ps.map(p => [p, d.ratings[p] || { like: 60, fit: 60 }]));
    const edit = !!d.id; if (!edit) d.id = 'd' + Date.now(); S.diary = [d, ...S.diary.filter(x => x.id !== d.id)].sort((a, b) => b.date.localeCompare(a.date)); S.saved = S.saved.filter(x => x !== d.title); S.draft = null; rebuild(); save(); go('diary'); toast(edit ? 'Changes saved' : 'Added to the diary');
  },
  quickwho: v => { S.quickWho = v; go('quick'); },
  rate: v => { const q = quick(); if (!q.next) return; const id = q.next.id, p = q.p; S.quick[p][id] = v === 'skip' ? null : +v; rebuild(); save(); draw('rate'); },
  unrate: () => { const q = quick(), ks = Object.keys(S.quick[q.p] || {}); if (ks.length) { delete S.quick[q.p][ks[ks.length - 1]]; rebuild(); save(); draw('rate'); } },
  theme: v => setTheme(v),
  sample: () => {
    const T = n => TITLES.find(t => t.title === n).id, mk = (n, w, ago, mb, oc, wh, ma, a, b, season = 0) => { const d = new Date(); d.setDate(d.getDate() - ago); return { id: 's' + n, title: T(n), who: w, season, date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, moodBefore: mb, occasion: oc, where: wh, moodAfter: ma, ratings: w === 'both' ? { p1: { like: a[0], fit: a[1] }, p2: { like: b[0], fit: b[1] } } : { [w]: { like: a[0], fit: a[1] } } }; };
    S.diary = [mk('Game Night', 'both', 2, 'tired', 'Quiet night in', 'Home', 'happy', [84, 90], [78, 88]), mk('Parasite', 'both', 9, 'curious', 'Date night', 'Home', 'stressed', [92, 80], [81, 62]), mk('Derry Girls', 'p2', 12, 'stressed', 'On in the background', 'Home', 'happy', [88, 93], null, 1), mk('Ford v Ferrari', 'p1', 16, 'bored', 'Quiet night in', 'Home', 'happy', [90, 86]), mk('A Quiet Place', 'both', 24, 'tired', 'With friends', "Friend's place", 'stressed', [58, 30], [34, 18]), ...S.diary]; S.sample = true; rebuild(); save(); draw(); toast('Five made-up entries added');
  },
  reset: () => { const o = S; S = Object.assign(blank(), { names: o.names, theme: o.theme, detail: o.detail, route: 'who' }); rebuild(); save(); draw('route'); toast('Everything cleared', () => { S = o; rebuild(); }); },
  undo: () => { if (undo) { undo(); undo = null; save(); draw(); $('#toast').className = ''; } },
};
const api = {
  get S() { return S; }, esc, $, $$, get, home, ask, random, quick, similar, score, rank, reason, mins, kind, niceDate, NAMES, initial, who, seen, go, draw, save, toast, calm, topTones, day, THEMES,
  pct: x => Math.round(x * 100), model: () => model,
  list: { mood: Object.entries(MOODS).map(([k, m]) => [k, m.label]), occasion: OCCASIONS.map(x => [x, x]), where: PLACES.map(x => [x, x]) },
};
window.App = {
  theme(t) { THEMES[t.id] = t; },
  names(n) { setNames(n); save(); draw(); },
  start() {
    root = $('#app'); setNames(); save(); rebuild(); if (!THEMES[S.theme]) S.theme = 'apple'; document.documentElement.dataset.platform = S.theme; if (S.route === 'log' && !S.draft) S.route = 'home'; draw();
    document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const s = b.dataset.act, i = s.indexOf(':'); const k = i < 0 ? s : s.slice(0, i), v = i < 0 ? '' : s.slice(i + 1); if (ACT[k]) ACT[k](v, b, e); else if (THEMES[S.theme].act) THEMES[S.theme].act(k, v, b, e, api); });
    document.addEventListener('submit', e => { e.preventDefault(); if (e.target.matches('[data-askform]')) { S.asked = S.ask; save(); draw('ask'); } });
    document.addEventListener('input', e => {
      const t = e.target; if (t.type === 'range') paintRange(t);
      if (t.dataset.ask != null) { S.ask = t.value; save(); }
      else if (t.dataset.detail != null) { S.detail = +t.value; save(); clearTimeout(last); last = setTimeout(() => draw(), 60); }
      else if (t.dataset.rate) { const [p, k] = t.dataset.rate.split('.'); (S.draft.ratings[p] ||= { like: 60, fit: 60 })[k] = +t.value; const o = $(`[data-out="${p}.${k}"]`, root); if (o) o.textContent = t.value; save(); }
      else if (t.dataset.date != null && t.value) { S.draft.date = t.value; save(); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && ['title', 'log', 'quick', 'themes'].includes(S.route) && !THEMES[S.theme].ownScroll) back(); });
  },
};
}
