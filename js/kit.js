// Parts that must work the same in every theme: accounts, the log form, sliders, where to watch. They come unstyled (k- classes, laid out in css/kit.css),
// and each theme arranges, words and draws them its own way. Glass, Desktop and Video shop were built before this and have their own.
window.Kit = (A, words = {}) => {
const W = { save: 'Add to watchlist', saved: 'On your watchlist', log: 'Log as watched', hide: 'Never show', unhide: 'Allow again', reroll: 'Deal again', any: 'Anything', movies: 'Movies', shows: 'Shows',
  short: 'Under 100 minutes', askLabel: 'How do you feel?', askHint: 'Something light, we’re exhausted', askGo: 'Ask', askClear: 'Start again', askWait: 'Finding matches', askNone: 'Say how you feel, like “long day, nothing heavy”, or describe a story.', askLimits: 'Nothing fits all of that. Try dropping one of the limits.',
  listNone: 'Nothing here yet. Tap the plus on any poster to keep it for later.', listFit: 'Nothing fits that. Turn a filter off to see more.', diaryNone: 'Nothing logged yet. Open a title and log it once you’ve watched it. Each entry teaches it what suits you.', find: 'Log something you watched', sample: 'Fill with made-up entries',
  done: 'Save to diary', cancel: 'Cancel', del: 'Delete', edit: 'Edit entry', add: 'Log', like: 'Liked it', fit: 'Suited the mood', unseen: 'Haven’t seen it', unrate: 'Undo last', enough: 'That’s enough to start', home: 'Home',
  rates: ['Hated it', 'Not for me', 'Liked it', 'Loved it'], min: 'Minimal', max: 'Everything', light: 'Light', dark: 'Dark', auto: 'Auto',
  watching: 'Who’s watching', services: 'Your streaming services', look: 'Light and dark', detail: 'How much to show', years: 'How far back to go', theme: 'Theme', taste: 'Teach it your taste', account: 'Account', data: 'Your data', credits: 'Credits', names: 'Names', ...words };
const e = A.esc, S = () => A.S;
const btn = (act, label, cls = '', more = '') => `<button class="k-btn ${cls}" data-act="${e(act)}" data-fk="b-${e(act)}" ${more}>${label}</button>`;
const link = (act, label) => btn(act, label, 'plain');
const pick = (opts, cur, act, label = '') => `<div class="k-pick" role="group" ${label ? `aria-label="${label}"` : ''}>${opts.map(([k, l], i) => `<button data-act="${act}${e(k)}" data-fk="${act}${e(k)}" style="--i:${i}" aria-pressed="${Array.isArray(cur) ? cur.includes(k) : String(cur) === String(k)}">${e(l)}</button>`).join('')}</div>`;
const range = (label, attrs, v, out = v, more = '') => { const id = 'k' + attrs.replace(/\W+/g, ''); return `<div class="k-range"><label for="${id}">${label}</label><output ${more}>${out}</output><input type="range" id="${id}" min="0" max="100" value="${v}" ${attrs} data-fk="${id}"></div>`; };
const dl = rows => `<dl class="k-dl">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const you = () => A.who() === 'both' ? 'you two' : e(A.NAMES[A.who()]);
const colours = t => { const p = palette(t); return `--g:${p[0]};--a:${p[1]};--b:${p[2]};--ink:${p[3]}`; };

const nav = (items, cls = '') => { const r = S().route, on = { title: 'home', log: 'diary', quick: 'settings' }[r] || r, n = S().saved.length;
  return `<nav class="k-nav ${cls}" aria-label="Main">${items.map(([k, l, i]) => `<button ${k === 'watchlist' ? 'data-wl' : ''} data-act="go:${k}" data-fk="n-${k}" ${on === k ? 'aria-current="page"' : ''}>${i ? `<i>${i.startsWith('<') ? i : icon(i, 2)}</i>` : ''}<span>${l}</span>${k === 'watchlist' && n ? `<em>${n}</em>` : ''}</button>`).join('')}</nav>`; };
const post = (t, { cls = '', attr = '', under = '', on = '', add = true, art } = {}) => `<div class="k-post ${cls}" data-key="p${t.id}" ${attr.includes('style=') ? attr.replace('style="', `style="${colours(t)};`) : `${attr} style="${colours(t)}"`}><button class="k-open" data-act="open:${t.id}" data-fk="o-${t.id}" aria-label="${e(t.title)}">${art || cover(t)}${on}</button>${add ? A.add(t) : ''}${under}</div>`;
const wide = t => t.wide ? `https://image.tmdb.org/t/p/w780/${t.wide}.jpg` : '';
const still = (t, cls = '') => `<span class="k-still ${cls}" style="${colours(t)}">${wide(t) ? `<img src="${wide(t)}" alt="" decoding="async">` : coverArt(t)}</span>`;
const tile = t => !wide(t) ? cover(t, 'k-tile') : `<span class="cover k-tile"><img src="${wide(t).replace('w780', 'w300')}" srcset="${wide(t).replace('w780', 'w300')} 300w, ${wide(t)} 780w" sizes="auto, (min-width:800px) 300px, 60vw" alt="" loading="lazy" decoding="async" data-title="${e(t.title)}"></span>`;
const wild = (h, r, t) => r.id === 'top' && t === h.wild ? '<span class="k-wild">Wild card</span>' : '';
const back = label => `<button class="k-back" data-act="back">${icon('back', 2.4)}<span>${label || 'Back'}</span></button>`;
// Whole screens that only differ in dressing: q-art wraps the poster, h the headings
const quickPage = (cls, wrap = x => x, h = (x, big) => `<h1 class="${big ? 'k-big' : ''}">${x}</h1>`) => { const q = quick(); return `<main class="k-quick ${cls}">${back('Stop here')}${q.mode === 'who' ? `${h('Who’s rating?', 1)}<div class="k-acts">${['p1', 'p2'].map(p => btn('quickwho:' + p, A.esc(A.NAMES[p]))).join('')}</div>` : q.mode === 'done' ? `${h(W.enough || 'That’s enough to start', 1)}<p>Picks for ${q.name} now use these ratings.</p><div class="k-acts">${btn('go:home', W.home)}</div>` : `${wrap(`<div class="k-art" data-hero>${cover(q.t)}</div>`)}${h(A.esc(q.t.title))}<p>${q.name}, ${q.left} to go</p>${q.rates}${q.acts}`}</main>`; };
const logBody = (l, who = 'Who watched') => `${field([who, l.who])}<div class="k-rate2">${l.rates.map(r => `<div class="k-rate"><h2>${r.name}</h2>${r.html}</div>`).join('')}</div>${l.fields.map(field).join('')}${l.acts}`;
const panels = cls => `<div class="k-cols">${settings().map(s => `<section class="${cls} s-${s.id}"><h2>${s.title}</h2>${s.html}</section>`).join('')}</div>`;
const saveBtn = (t, cls = '') => btn(`save:${t.id}`, A.isSaved(t) ? W.saved : W.save, cls);

// Title page
const ways = t => (t.ways || []).length ? t.ways.map(([k, l]) => [k, `<span class="k-ways">${l.map(o => A.option(o)).join('') || 'Available'}</span>`]) : [['Watch on', e(t.where)]];
const match = t => A.model().n ? A.pct(A.score(t).like) : null; // how likely they are to enjoy it, or nothing until there are ratings
const fits = t => { if (S().detail <= 15) return []; const s = A.score(t); return [['Likely to enjoy', A.model().n ? `${A.pct(s.like)}%` : 'Needs a few ratings'], ...(S().mood ? [[`Suits ${MOODS[S().mood].label.toLowerCase()}`, `${A.pct(s.fit)}%`]] : []), ['Why', e(A.reason(t))], ...(S().detail > 60 ? [['Confidence', s.sd > .22 ? 'Still learning' : s.sd > .15 ? 'Fair' : 'Good']] : [])]; };
const facts = t => S().detail <= 40 ? [] : [['Language', e(t.lang)], ['Feels', A.topTones(t, 3).join(', ')], ...(t.by.length ? [[t.type === 'tv' ? 'Created by' : 'Directed by', e(t.by.join(', '))]] : []), ...(t.cast.length ? [['With', e(t.cast.slice(0, 4).join(', '))]] : [])];
const source = t => `<p class="k-src">${A.credits.listing} <a href="${t.page}" target="_blank" rel="noopener">${A.tmdbText(t)}</a></p>`;
const watch = t => { const o = A.watchNow(t); return o ? `<a class="k-btn alt" href="${e(o.link)}" target="_blank" rel="noopener noreferrer">Watch on ${e(o.name)}</a>` : ''; };
const acts = t => `<div class="k-acts">${btn(`log:${t.id}`, W.log)}${watch(t)}${saveBtn(t, 'alt')}${link(`hide:${t.id}`, S().hidden.includes(t.id) ? W.unhide : W.hide)}</div>`;

// Shuffle and the watchlist
const kinds = () => pick([['all', W.any], ['movie', W.movies], ['tv', W.shows]], S().type, 'type:', 'What to deal');
const spin = label => btn('spin', label || `Choose for ${A.who() === 'both' ? 'us' : 'me'}`);
const list = () => { const { all, items } = A.watchlist(), f = S().wl; return { all, items, none: !all.length ? W.listNone : !items.length ? W.listFit : '', filters: all.length ? `<div class="k-pick" role="group" aria-label="Show only">${[['stream', A.readyText], ['short', W.short]].map(([k, l], i) => `<button style="--i:${i}" data-act="wl:${k}" data-fk="wl${k}" aria-pressed="${f[k]}">${l}</button>`).join('')}</div>` : '', spin: items.length > 1 ? spin() : '' }; };

// Ask
const SAY = ['A chef starting again with a food truck', 'A Korean show that will make me cry', 'Tense but not scary', 'A cosy cartoon for a rainy night'];
const ask = () => {
  const r = A.ask(), items = r ? [...r.byName.slice(0, 5).map(t => ({ t, why: `${A.kind(t)}, ${t.year}` })), ...r.picks] : [];
  return { asked: !!r, items, tags: r ? r.tags : [], waiting: !!(r && r.waiting), none: r && !items.length && !r.waiting ? r.known ? W.askLimits : W.askNone : '', say: SAY,
    form: `<form class="k-ask" data-askform><label for="kAsk">${W.askLabel}</label><input id="kAsk" data-ask data-fk="kask" value="${e(S().ask)}" placeholder="${W.askHint}" autocomplete="off" enterkeyhint="search"><button class="k-btn">${W.askGo}</button>${S().asked ? `<button type="button" class="k-btn plain" data-act="clearask">${W.askClear}</button>` : ''}</form>` };
};

// Diary
const diary = () => S().diary.filter(d => A.who() === 'both' || d.who === 'both' || d.who === A.who()).map(d => { const t = A.get(d.title), rs = Object.entries(d.ratings), mood = d.moodBefore ? `${MOODS[d.moodBefore].label}${d.moodAfter ? ` to ${MOODS[d.moodAfter].label.toLowerCase()}` : ''}` : '';
  return { d, t, act: `data-act="edit:${d.id}" data-fk="e-${d.id}"`, fresh: A.justLogged === d.id, title: e(t.title) + (d.season ? `, season ${d.season}` : ''), when: A.niceDate(d.date).replace(/^\w+, /, ''), day: A.niceDate(d.date), who: e(A.NAMES[d.who]), mood, more: S().detail > 45 ? [d.occasion, d.where !== 'Home' && d.where, mood].filter(Boolean).map(e).join(', ') : '', like: Math.round(rs.reduce((a, [, r]) => a + r.like, 0) / rs.length), scores: rs.map(([p, r]) => ({ name: e(A.NAMES[p]), like: r.like, fit: r.fit })) }; });
const diaryNone = () => `<div class="k-none"><p>${W.diaryNone}</p>${btn('find', W.find)}${A.sync.on ? '' : link('sample', W.sample)}</div>`;

// The log form, in pieces: { t, title, who, rates, fields: [[label, control]], acts }
const log = () => { const d = S().draft, t = A.get(d.title), ps = d.who === 'both' ? ['p1', 'p2'] : [d.who], v = (p, k) => (d.ratings[p] || { like: 60, fit: 60 })[k], out = (p, k) => range(k === 'like' ? W.like : W.fit, `data-rate="${p}.${k}"`, v(p, k), v(p, k), `data-out="${p}.${k}"`);
  return { t, d, title: d.id ? W.edit : W.add, who: pick(['p1', 'p2', 'both'].map(w => [w, A.NAMES[w]]), d.who, 'set:who=', 'Who watched'), rates: ps.map(p => ({ p, name: e(A.NAMES[p]), html: out(p, 'like') + out(p, 'fit') })),
    fields: [...(t.seasons > 1 ? [['Season', pick(Array.from({ length: t.seasons }, (_, i) => [i + 1, i + 1]), d.season, 'set:season=', 'Season')]] : []), ['Mood before', pick(A.list.mood, d.moodBefore, 'set:moodBefore=', 'Mood before')], ['Mood after', pick(A.list.mood, d.moodAfter, 'set:moodAfter=', 'Mood after')], ['Occasion', pick(A.list.occasion, d.occasion, 'set:occasion=', 'Occasion')], ['Where', pick(A.list.where, d.where, 'set:where=', 'Where')], ['Date', `<input type="date" class="k-date" aria-label="Date watched" data-date data-fk="kdate" value="${e(d.date)}">`]],
    acts: `<div class="k-acts">${btn('done', W.done)}${link('back', W.cancel)}${d.id ? link(`del:${d.id}`, W.del) : ''}</div>` }; };
const field = ([l, c]) => `<fieldset class="k-field"><legend>${l}</legend>${c}</fieldset>`;

// Quick start: { mode: who | rate | done, ... }
const quick = () => { const q = A.quick(); return !q.p ? { mode: 'who' } : q.next ? { mode: 'rate', t: q.next, name: e(A.NAMES[q.p]), left: q.left, rates: `<div class="k-rates">${['0.05', '0.35', '0.7', '1'].map((v, i) => `<button data-act="rate:${v}" data-fk="r${v}" style="--i:${i}">${W.rates[i]}</button>`).join('')}</div>`, acts: `<div class="k-acts">${btn('rate:skip', W.unseen, 'alt')}${link('unrate', W.unrate)}</div>` } : { mode: 'done', name: e(A.NAMES[q.p]) }; };

// Settings, as a list of { id, title, html } in a sensible order
const account = () => { const y = A.sync, out = y.state === 'out' || y.state === 'again';
  return `<p>${e(y.problem) || (out ? 'Sign in on each device to share ratings, diary and watchlist between them.' : `${e(y.email) || 'Your account'}. ${y.status}.`)}</p><div class="k-acts">${out ? btn('signin', 'Sign in with Google') : y.state === 'in' ? link('signout', 'Sign out') : ''}</div>
${['p1', 'p2'].map((p, i) => `<label class="k-text"><span>Name ${i + 1}</span><input data-name="${p}" data-fk="nm${p}" value="${e(S().names[p])}" maxlength="20" autocomplete="off"></label>`).join('')}
${y.state !== 'in' ? '' : `<p>${y.code ? 'Sign in with the other account on its own device, open Settings and enter this code. It works once, for 15 minutes.' : 'Linked Google accounts share this profile.'}</p>${y.linked.map(m => `<p class="k-line"><span>${e(m.email)}</span>${m.can ? link(`unlink:${m.id}`, A.sure('unlink' + m.id, 'Unlink', 'Tap again')) : ''}</p>`).join('')}${y.code ? `<p class="k-line"><strong class="k-code">${y.code}</strong>${link('copycode', 'Copy')}</p>` : `<div class="k-acts">${btn('linkcode', 'Link another account', 'alt')}${y.guest ? link(`unlink:${y.id}`, A.sure('unlink' + y.id, 'Unlink this account', 'Tap again to unlink')) : ''}</div>`}${y.linked.length ? '' : `<form data-codeform><label class="k-text"><span>Have a code?</span><input data-code data-fk="code" value="${e(A.codeText)}" placeholder="8 characters" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>${link('usecode', 'Link with this code').replace('<button', '<button type="button"')}</form>`}`}`; };
const settings = () => { const y = A.sync, s = A.services(), forWho = A.who() === 'both' ? 'For when you watch together' : `For ${e(A.NAMES[A.who()])}`;
  return [
    ...(y.offer ? [{ id: 'offer', title: 'Add what’s missing from this profile?', html: `<p>It doesn’t have ${e(y.offer)} from before.</p><div class="k-acts">${btn('addmine', 'Add to account')}${link('leavemine', 'Leave it out')}</div>` }] : []),
    { id: 'watching', title: W.watching, html: pick(['p1', 'p2', 'both'].map(w => [w, A.NAMES[w]]), A.who(), 'viewer:', W.watching) },
    { id: 'services', title: W.services, html: pick(s.list.map(n => [n, n]), S().services, 'service:', W.services) + (s.more ? link('shops', `Show ${s.more} more`) : '') + `<p>Your watchlist can show only what’s on these or free. ${y.on ? 'Shared by every device signed in to this profile.' : 'Saved in this browser.'}</p>` },
    { id: 'look', title: W.look, html: pick([['light', W.light], ['dark', W.dark], ['auto', W.auto]], A.look(), 'look:', W.look) + `<p>${forWho}, on this device. Auto follows the device.</p>` },
    { id: 'detail', title: W.detail, html: `<div class="k-range ends"><span>${W.min}</span><span>${W.max}</span><input type="range" min="0" max="100" value="${S().detail}" data-detail data-fk="kdetail" aria-label="How much to show"></div><p>${A.richText}</p>` },
    ...(A.years ? [{ id: 'years', title: W.years, html: pick(A.years.list, S().since, 'since:', W.years) + `<p>${A.years.note}</p>` }] : []),
    { id: 'theme', title: W.theme, html: A.themeGroups.map(([g, l]) => `<h3>${g}</h3><div class="k-themes">${l.map(t => `<button data-act="theme:${t.id}" data-fk="th-${t.id}" aria-pressed="${S().theme === t.id}">${t.swatch}<span><b>${t.name}</b><small>${t.line}</small></span></button>`).join('')}</div>`).join('') },
    { id: 'taste', title: W.taste, html: ['p1', 'p2'].map(p => `<p class="k-line"><span>${e(A.NAMES[p])}, ${Object.values(S().quick[p]).filter(v => v != null).length} of 20 rated</span>${link(`quickwho:${p}`, 'Rate titles')}</p>`).join('') },
    { id: 'account', title: W.account, html: account() },
    { id: 'data', title: W.data, html: `<p>${y.on ? 'Shared by every device signed in to this profile.' : 'Until you sign in, everything is saved in this browser only.'}</p><div class="k-acts">${S().sample || y.on ? '' : btn('sample', 'Add made-up entries', 'alt')}${link('reset', A.resetText)}${y.state === 'in' ? link('deleteme', A.sure('delete', 'Delete my account', 'Tap again, then confirm with Google')) : ''}</div>` },
    { id: 'credits', title: W.credits, html: `${A.credits.logo}<p>${A.credits.tmdb}</p><p>${A.credits.watch}</p><p>${A.credits.size}.</p>` },
  ]; };
const signin = () => A.sync.on ? '' : `<div class="k-signin">${link('signin', 'Sign in with Google')}<small>${e(A.sync.problem) || 'One account for both your phones and laptops'}</small></div>`;
// Tonight's rows as sets to step through, with the main pick at the head of the first. `stamp` changes when the picks themselves do.
const sets = () => { const h = A.home(); return h.rows.length ? h.rows.map((r, i) => ({ r, title: r.title, l: i ? r.items : [h.hero, ...r.items] })) : [{ r: { id: 'one' }, title: 'Tonight', l: [h.hero] }]; };
const stamp = () => [A.S.mood, A.S.viewer, A.S.seed, A.S.since].join('|');
// Bring the chosen one into the middle of its own list, without moving the page
// The posters of the sets on either side, fetched at the size this page is showing, so a step never waits for them
let soon = 0, kept = []; const ahead = (L, i) => { clearTimeout(soon); if (L.length < 2 || navigator.connection?.saveData) return; soon = setTimeout(() => {
  const w = x => (x.currentSrc.match(/\/w(\d+)\//) || [])[1], on = [...document.querySelectorAll('#app main img[data-title]')].map(w).filter(Boolean), n = {}; on.forEach(x => n[x] = (n[x] || 0) + 1); const most = Object.keys(n).sort((a, b) => n[b] - n[a])[0], big = Math.max(...on), st = document.querySelector('#app main .k-still img'); if (!most) return;
  const get = (url, size) => { if (!url) return; url = url.replace(/\/w\d+\//, `/w${size}/`); if (kept.some(x => x.src === url)) return; const g = new Image(); g.fetchPriority = 'low'; g.src = url; g.decode?.().catch(() => {}); kept.push(g); };
  for (const k of [i + 1, i - 1]) L[(k + L.length) % L.length].l.slice(0, 15).forEach((t, j) => { const u = (cover(t).match(/src="([^"]+)"/) || [])[1]; get(u, most); if (!j) { if (big > most) get(u, big); if (st) get(wide(t), w(st) || 780); } }); kept = kept.slice(-90); }, 260); };
const centre = sel => document.querySelectorAll(sel).forEach(b => { const o = b.querySelector('.on'); if (!o) return; const r = o.getBoundingClientRect(), q = b.getBoundingClientRect(); b.scrollTo({ left: b.scrollLeft + r.left - q.left - (q.width - r.width) / 2, top: b.scrollTop + r.top - q.top - (q.height - r.height) / 2, behavior: A.calm() ? 'auto' : 'smooth' }); });
return { W, e, sets, stamp, centre, ahead, btn, link, pick, range, dl, you, colours, nav, post, tile, quickPage, logBody, panels, wide, still, wild, back, saveBtn, ways, match, fits, facts, source, watch, acts, kinds, spin, list, ask, diary, diaryNone, log, field, quick, settings, signin };
};
// For a Home that moves a step at a time. The wheel, the arrow keys and a swipe call x(±1) and y(±1). A page tall enough to scroll keeps the wheel and the up and down keys for scrolling.
Kit.steps = (id, sel, { x, y, rest = 460 }) => {
  const at = e => { const w = document.documentElement.dataset.platform === id && document.querySelector(sel); return w && (!e || w.contains(e.target)) ? w : null; }, tall = () => document.documentElement.scrollHeight > innerHeight + 4;
  const slides = (e, w) => { for (let p = e; p && p !== w; p = p.parentElement) if (p.scrollWidth > p.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(p).overflowX)) return p; return null; }; // inside something that scrolls sideways by itself
  const rolls = (e, w) => { for (let p = e; p && p !== w; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return true; return false; }; // or up and down
  let sum = 0, last = 0, until = 0, fresh = true, from = null; const pull = () => A0() ? [] : [...document.querySelectorAll(`${sel} [data-pull]`)], A0 = () => matchMedia('(prefers-reduced-motion:reduce)').matches; // what a sideways swipe carries along with the finger
  document.addEventListener('wheel', e => {
    if (!at(e) || e.ctrlKey || tall()) return; const side = Math.abs(e.deltaX) > Math.abs(e.deltaY), now = performance.now(); if (side ? slides(e.target, at()) : rolls(e.target, at())) return; e.preventDefault();
    if (now - last > 160) { sum = 0; fresh = true; } last = now; if (now < until) return; sum += (side ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1); if (Math.abs(sum) < (fresh ? 40 : 240)) return; // the tail of a trackpad flick shouldn't count as another step
    const n = Math.sign(sum); sum = 0; fresh = false; until = now + rest; (side ? x || y : y || x)(n, 'wheel');
  }, { passive: false });
  document.addEventListener('keydown', e => {
    if (!at() || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.matches('input,textarea,select')) return; const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.key], up = /Up|Down/.test(e.key), go = up ? y : x; if (!n || !go || (up && tall())) return; e.preventDefault(); go(n);
  });
  document.addEventListener('touchstart', e => { from = at(e) && e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY, slides(e.target, at())] : null; if (from) { from[3] = from[2]?.scrollLeft; from[4] = rolls(e.target, at()); } }, { passive: true });
  document.addEventListener('touchmove', e => { if (!from || !x || from[2] || !at(e)) return; const dx = e.touches[0].clientX - from[0], dy = e.touches[0].clientY - from[1]; if (!from[5] && (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2)) return; from[5] = true; pull().forEach(p => p.style.translate = `${(dx * .45).toFixed(1)}px`); }, { passive: true });
  const ease = () => pull().forEach(p => { const was = p.style.translate; if (!was) return; p.style.translate = ''; p.animate([{ translate: was }, { translate: '0px' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); }); document.addEventListener('touchcancel', () => { from = null; ease(); });
  document.addEventListener('touchend', e => { if (from?.[5]) setTimeout(ease); if (!from || !at(e)) return; const t = e.changedTouches[0], dx = t.clientX - from[0], dy = t.clientY - from[1], s = from[2], list = from[4], keep = s && (Math.abs(s.scrollLeft - from[3]) > 2 || (dx < 0 ? s.scrollLeft < s.scrollWidth - s.clientWidth - 2 : s.scrollLeft > 2)); from = null; // a shelf already at its end lets the swipe through
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 48) return; if (Math.abs(dx) > Math.abs(dy) * 1.4) { if (!keep) (x || y)(dx < 0 ? 1 : -1); } else if (y && !list && !tall() && Math.abs(dy) > Math.abs(dx) * 1.4) y(dy < 0 ? 1 : -1); }, { passive: true });
};
