// Desktop: a small windowing system that follows Microsoft's published Fluent values
// (8px windows, 4px controls, 14/20 body text). Wallpaper and icons are original.
{
let A, W, sel = '', start = false, opening = '', drag = null;
const I = icon, phone = () => innerWidth < 800;
const APPS = { home: ['Movies', 'folder'], ask: ['Ask', 'search'], random: ['Shuffle', 'grid'], diary: ['Diary', 'cal'], settings: ['Settings', 'gear'] };
const SIZE = { home: [1010, 640, .5, .3], title: [560, 610, .93, .55], ask: [820, 560, .45, .45], random: [860, 590, .55, .4], diary: [980, 560, .4, .5], settings: [820, 600, .5, .4], log: [500, 660, .8, .3], quick: [440, 620, .5, .4] };
const glyph = { // app icons, drawn for this theme
  home: '<rect x="3" y="7" width="26" height="20" rx="3" fill="#F2B632"/><path d="M3 10a3 3 0 0 1 3-3h7l3 3H3z" fill="#D89514"/><rect x="3" y="12" width="26" height="15" rx="2.500" fill="#FFD25E"/><path d="M13 16l7 4-7 4z" fill="#8A5A00"/>',
  ask: '<circle cx="14" cy="14" r="9" fill="#CFE8FF"/><circle cx="14" cy="14" r="9" fill="none" stroke="#1067B7" stroke-width="3.500"/><path d="M21 21l7 7" stroke="#1067B7" stroke-width="4" stroke-linecap="round"/>',
  random: '<rect x="4" y="6" width="15" height="21" rx="2.500" fill="#fff" stroke="#9AA4AE" transform="rotate(-10 11 16)"/><rect x="13" y="5" width="15" height="21" rx="2.500" fill="#0E7A4B" transform="rotate(8 20 16)"/><circle cx="20.500" cy="15.500" r="4" fill="#fff"/>',
  diary: '<rect x="4" y="5" width="24" height="23" rx="3" fill="#fff" stroke="#B9C1C9"/><path d="M4 8a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v4H4z" fill="#C93A3A"/><path d="M9 17h3M15 17h3M21 17h3M9 22h3M15 22h3" stroke="#46505A" stroke-width="2.500"/>',
  settings: '<circle cx="16" cy="16" r="12" fill="#5B6B7B"/><path d="M8 13h16M8 19h16" stroke="#fff" stroke-width="2.200"/><circle cx="19.500" cy="13" r="3" fill="#fff"/><circle cx="12.500" cy="19" r="3" fill="#fff"/>',
};
const gl = (k, n = 32) => `<svg viewBox="0 0 32 32" width="${n}" height="${n}" aria-hidden="true">${glyph[k] || glyph.home}</svg>`;
const appOf = r => r === 'title' || r === 'log' || r === 'quick' ? 'home' : r;
const av = (w, c = '') => `<span class="w-av ${c}">${w === 'both' ? `<i>${A.initial('p1')}</i><i>${A.initial('p2')}</i>` : `<i>${A.initial(w)}</i>`}</span>`;
function sync() {
  W = A.S.win ||= { list: [], z: 1, view: 'grid', folder: 'all', sort: 'fit' };
  const r = A.S.route; if (r === 'who') return;
  if (!A.S.draft) W.list = W.list.filter(w => w.id !== 'log');
  if (r !== 'desktop') {
    let w = W.list.find(x => x.id === r);
    if (!w) { const [ww, hh, fx, fy] = SIZE[r] || SIZE.home, H = innerHeight - 48, wd = Math.min(ww, innerWidth - 40), ht = Math.min(hh, H - 24); w = { id: r, w: wd, h: ht, x: Math.round((innerWidth - wd) * fx), y: Math.round((H - ht) * fy) }; W.list.push(w); opening = r; }
    w.min = false; w.z = ++W.z;
  }
}
const top = () => W.list.filter(w => !w.min).sort((a, b) => b.z - a.z)[0];
const refocus = () => { const t = top(); A.S.route = t ? t.id : 'desktop'; A.save(); A.draw(); };
const seg = (o, cur, act) => `<div class="w-seg">${o.map(([k, l]) => `<button data-act="${act}${k}" data-fk="${act}${k}" aria-pressed="${String(cur) === String(k)}">${l}</button>`).join('')}</div>`;
const chips = (o, cur, act) => `<div class="w-chips">${o.map(([k, l]) => `<button class="w-btn" data-act="${act}${k}" data-fk="${act}${k}" aria-pressed="${String(cur) === String(k)}">${l}</button>`).join('')}</div>`;
const pane = () => !phone() && A.S.detail > 60;
const tile = (t, wild) => `<button class="w-tile ${sel === t.id && pane() ? 'on' : ''}" data-act="${pane() ? 'pick' : 'open'}:${t.id}" data-dbl="${t.id}" data-fk="t${t.id}">${cover(t)}<span>${A.esc(t.title)}</span>${wild ? '<em>Wildcard</em>' : A.S.detail > 45 ? `<small>${t.year}, ${A.mins(t)}</small>` : ''}</button>`;
const B = {
  home: () => {
    const h = A.home(), S = A.S, f = h.rows.find(r => r.id === W.folder), rows = f ? [f] : h.rows;
    const every = [...new Map([h.hero, ...rows.flatMap(r => r.items)].filter(Boolean).map(t => [t.id, t])).values()];
    const fits = new Map(every.map(t => [t.id, A.score(t)]));
    const by = { name: (a, b) => a.title.localeCompare(b.title), year: (a, b) => b.year - a.year, len: (a, b) => a.mins - b.mins, lang: (a, b) => a.lang.localeCompare(b.lang), fit: (a, b) => fits.get(b.id).total - fits.get(a.id).total };
    const th = (k, l) => `<th aria-sort="${W.sort === k ? 'descending' : 'none'}"><button data-act="sort:${k}" data-fk="so${k}">${l}</button></th>`;
    const main = W.view === 'list' ? `<table class="w-table"><thead><tr>${th('name', 'Name')}${th('year', 'Year')}${th('len', 'Length')}<th class="w-lg">Type</th><th class="w-lg">${''}<button data-act="sort:lang">Language</button></th>${th('fit', 'Fit')}</tr></thead><tbody>${every.sort(by[W.sort]).map(t => `<tr class="${sel === t.id && pane() ? 'on' : ''}" data-dbl="${t.id}"><td><button data-act="${pane() ? 'pick' : 'open'}:${t.id}" data-fk="l${t.id}">${cover(t, 'w-th')}<span>${A.esc(t.title)}</span></button></td><td>${t.year}</td><td>${t.mins} min</td><td class="w-lg">${t.type === 'tv' ? 'Show' : 'Movie'}</td><td class="w-lg">${t.lang}</td><td>${A.pct(fits.get(t.id).total)}</td></tr>`).join('')}</tbody></table>`
      : `${!f && h.hero ? `<div class="w-hero">${cover(h.hero)}<div><h2>${A.esc(h.hero.title)}</h2><p class="w-sec">${h.hero.year}, ${A.mins(h.hero)}, ${h.hero.genres.slice(0, 2).join(' and ').toLowerCase()}</p><p>${A.esc(h.hero.blurb)}</p>${S.detail > 25 ? `<p class="w-sec">${A.esc(A.reason(h.hero))}</p>` : ''}<div class="w-acts"><button class="w-btn acc" data-act="open:${h.hero.id}">Open</button><button class="w-btn" data-act="save:${h.hero.id}">${S.saved.includes(h.hero.id) ? 'Saved' : 'Save for later'}</button></div></div></div>` : ''}${rows.map(r => `<details class="w-group" open><summary>${A.esc(r.title)}<small>${r.items.length}</small></summary><div class="w-tiles">${r.items.map(t => tile(t, r.id === 'top' && t === h.wild)).join('')}</div></details>`).join('')}`;
    const p = pane() && A.get(sel || h.hero.id);
    return `<div class="w-cmd"><button class="w-btn ghost" data-act="folder:all" aria-label="Up to all">${I('back')}</button><div class="w-addr">${gl('home', 16)}<span>Movies</span>${I('right')}<span>${f ? A.esc(f.title) : `For ${A.who() === 'both' ? 'both of you' : A.NAMES[A.who()]}`}</span></div>${seg([['all', 'All'], ['movie', 'Movies'], ['tv', 'Shows']], S.type, 'type:')}${seg([['grid', I('grid') + '<span class="sr">Grid</span>'], ['list', I('rows') + '<span class="sr">Details</span>']], W.view, 'wview:')}</div>
<div class="w-split"><nav class="w-nav" data-keep="wnav" data-sticky="1"><button data-act="folder:all" aria-current="${W.folder === 'all' || !f}">${I('home')}All picks</button>${h.rows.map(r => `<button data-act="folder:${r.id}" data-fk="f${r.id}" aria-current="${W.folder === r.id}">${gl('home', 18)}${A.esc(r.title)}</button>`).join('')}<h3>Mood</h3>${A.list.mood.map(([k, l]) => `<button data-act="mood:${k}" data-fk="mo${k}" aria-pressed="${S.mood === k}"><i class="w-box">${S.mood === k ? I('check', 2.6) : ''}</i>${l}</button>`).join('')}</nav>
<div class="w-main" data-keep="wmain${W.folder}" data-sticky="1">${main}</div>
${p ? `<aside class="w-pane">${cover(p)}<h2>${A.esc(p.title)}</h2><p>${A.esc(p.blurb)}</p><dl><dt>Year</dt><dd>${p.year}</dd><dt>Length</dt><dd>${A.mins(p)}</dd><dt>Language</dt><dd>${p.lang}</dd><dt>Watch on</dt><dd>${A.esc(p.where)}</dd><dt>Why</dt><dd>${A.esc(A.reason(p))}</dd></dl><button class="w-btn acc" data-act="open:${p.id}">Open</button></aside>` : ''}</div>
<div class="w-status"><span>${every.length} items</span>${S.mood ? `<span>Mood: ${MOODS[S.mood].label}</span>` : ''}</div>`;
  },
  title: () => {
    const t = A.get(A.S.title), s = A.score(t), S = A.S, bar = (l, v, ok = true) => `<div class="w-meter"><span>${l}</span><b>${ok ? v + '%' : 'Needs a few ratings'}</b><i><u style="width:${ok ? v : 0}%"></u></i></div>`;
    return `<div class="w-pad" data-keep="wt${t.id}" data-sticky="1"><div class="w-thead">${cover(t)}<div><h2>${A.esc(t.title)}</h2><p class="w-sec">${t.year}, ${A.kind(t).toLowerCase()}, ${A.mins(t)}</p><p class="w-sec">${t.genres.join(', ')}</p><p>${A.esc(t.blurb)}</p><div class="w-acts"><button class="w-btn acc" data-act="log:${t.id}">Log as watched</button><button class="w-btn" data-act="save:${t.id}" data-fk="ws">${S.saved.includes(t.id) ? 'Saved' : 'Save for later'}</button><button class="w-btn" data-act="hide:${t.id}">${S.hidden.includes(t.id) ? 'Allow again' : 'Never show'}</button></div></div></div>
${S.detail > 15 && t.year >= 2000 ? `<section class="w-card"><h3>For ${A.who() === 'both' ? 'you two' : A.NAMES[A.who()]}</h3>${bar('Likely to enjoy', A.pct(s.like), A.model().n > 0)}${S.mood ? bar(`Suits ${MOODS[S.mood].label.toLowerCase()}`, A.pct(s.fit)) : ''}<p class="w-sec">${A.esc(A.reason(t))}</p></section>` : ''}
${t.about !== t.blurb ? `<section class="w-card"><h3>Story</h3><p>${A.esc(t.about)}</p></section>` : ''}
<section class="w-card"><h3>Where to watch</h3><p>${A.esc(t.where)}, Australia</p><p class="w-sec">Listings from JustWatch.</p></section>
${S.detail > 40 && (t.by.length || t.cast.length) ? `<section class="w-card"><h3>People</h3>${t.by.length ? `<p>${t.type === 'tv' ? 'Created by' : 'Directed by'} ${A.esc(t.by.join(', '))}</p>` : ''}${t.cast.length ? `<p>With ${A.esc(t.cast.join(', '))}</p>` : ''}</section>` : ''}
${S.detail > 40 ? `<section class="w-card"><h3>Similar</h3><div class="w-tiles sm">${A.similar(t).slice(0, 8).map(x => `<button class="w-tile" data-act="open:${x.id}">${cover(x)}<span>${A.esc(x.title)}</span></button>`).join('')}</div></section>` : ''}</div>`;
  },
  ask: () => {
    const r = A.ask(), q = `<form class="w-find" data-askform>${I('search')}<label class="sr" for="wAsk">How do you feel?</label><input id="wAsk" data-ask data-fk="wask" placeholder="Describe your mood, or type a title" value="${A.esc(A.S.ask)}" autocomplete="off"><button class="w-btn acc">Search</button></form>`;
    if (!r) return `<div class="w-pad">${q}<h3 class="w-h">Suggested</h3><div class="w-sugs">${["Something light, we're both exhausted", 'Funny but clever, under 2 hours', 'A Korean show that will make me cry', 'Tense but not scary', 'A cosy cartoon for a rainy night'].map(x => `<button data-act="say:${A.esc(x)}">${I('clock')}${A.esc(x)}</button>`).join('')}</div></div>`;
    const list = [...r.byName.slice(0, 5).map(t => ({ t, why: `${A.kind(t)}, ${t.year}`, n: 1 })), ...r.picks], cur = list.find(x => x.t.id === sel) || list[0];
    if (!list.length) return `<div class="w-pad">${q}<div class="w-empty"><h2>No matches</h2><p class="w-sec">${r.known ? 'Try dropping one of the limits.' : 'Describe the mood, like “light and funny” or “something tense”.'}</p></div></div>`;
    const li = x => `<button data-act="${phone() ? 'open' : 'pick'}:${x.t.id}" data-dbl="${x.t.id}" aria-current="${!phone() && cur.t === x.t}" data-fk="as${x.t.id}">${cover(x.t, 'w-th')}<span><b>${A.esc(x.t.title)}</b><small>${A.esc(x.why)}</small></span></button>`;
    return `<div class="w-pad ask">${q}${r.tags.length ? `<p class="w-sec w-heard">Looking for ${A.esc(r.tags.join(', '))}</p>` : ''}<div class="w-res"><div class="w-rl" data-keep="wres" data-sticky="1"><h3>Best match</h3>${li(list[0])}${list.length > 1 ? `<h3>Also good</h3>${list.slice(1).map(li).join('')}` : ''}</div>
<div class="w-prev">${cover(cur.t)}<h2>${A.esc(cur.t.title)}</h2><p class="w-sec">${cur.t.year}, ${A.mins(cur.t)}</p><p>${A.esc(cur.t.blurb)}</p><div class="w-list"><button data-act="open:${cur.t.id}">${I('folder')}Open</button><button data-act="save:${cur.t.id}">${I('star')}${A.S.saved.includes(cur.t.id) ? 'Saved' : 'Save for later'}</button><button data-act="log:${cur.t.id}">${I('check')}Log as watched</button></div></div></div></div>`;
  },
  random: () => `<div class="w-cmd">${seg([['all', 'All'], ['movie', 'Movies'], ['tv', 'Shows']], A.S.type, 'type:')}<button class="w-btn" data-act="reroll" data-fk="wdeal">Deal again</button></div><div class="w-felt" data-keep="wfelt"><button class="w-deck" data-act="reroll" aria-label="Deal again"><i></i><i></i><i></i></button>${A.random().map((t, i) => `<button class="w-playing" style="--i:${i}" data-act="open:${t.id}" aria-label="${A.esc(t.title)}">${cover(t)}</button>`).join('')}</div>`,
  diary: () => {
    const D = A.S.diary.filter(e => A.who() === 'both' || e.who === 'both' || e.who === A.who());
    if (!D.length) return `<div class="w-pad"><div class="w-empty">${gl('diary', 56)}<h2>Nothing logged yet</h2><p class="w-sec">Open a title and choose Log as watched. Each entry teaches it what suits you.</p><button class="w-btn acc" data-act="sample">Fill with made-up entries</button></div></div>`;
    const now = new Date(), y = now.getFullYear(), m = now.getMonth(), off = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), hit = d => D.find(e => e.date === `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    return `<div class="w-split diary">${A.S.detail > 35 ? `<aside class="w-cal"><h3>${now.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })}</h3><div>${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => `<b>${d}</b>`).join('')}${'<span></span>'.repeat(off)}${Array.from({ length: n }, (_, i) => { const e = hit(i + 1); return e ? `<button data-act="edit:${e.id}" title="${A.esc(A.get(e.title).title)}">${i + 1}</button>` : `<span class="${i + 1 === now.getDate() ? 'now' : ''}">${i + 1}</span>`; }).join('')}</div></aside>` : ''}
<div class="w-main" data-keep="wdiary" data-sticky="1"><table class="w-table d"><thead><tr><th>Title</th><th>Date</th><th class="w-lg">Mood</th><th class="w-lg">Occasion</th><th>Liked</th><th>Suited</th></tr></thead><tbody>${D.map(e => { const t = A.get(e.title), rs = Object.entries(e.ratings), num = k => rs.map(([p, r]) => rs.length > 1 ? `<span class="w-duo">${A.initial(p)} ${r[k]}</span>` : r[k]).join(' '); return `<tr><td><button data-act="edit:${e.id}">${cover(t, 'w-th')}<span>${A.esc(t.title)}${e.season ? `, season ${e.season}` : ''}<small>${A.NAMES[e.who]}</small></span></button></td><td>${A.niceDate(e.date)}</td><td class="w-lg">${e.moodBefore ? MOODS[e.moodBefore].label : ''}${e.moodAfter ? ` to ${MOODS[e.moodAfter].label.toLowerCase()}` : ''}</td><td class="w-lg">${A.esc(e.occasion)}</td><td>${num('like')}</td><td>${num('fit')}</td></tr>`; }).join('')}</tbody></table></div></div>`;
  },
  log: () => {
    const d = A.S.draft, t = A.get(d.title), ps = d.who === 'both' ? ['p1', 'p2'] : [d.who], v = (p, k) => (d.ratings[p] || { like: 60, fit: 60 })[k];
    const sl = (p, k, l) => `<label class="w-sl" for="wr${p}${k}"><span>${l}</span><input type="range" id="wr${p}${k}" min="0" max="100" value="${v(p, k)}" data-rate="${p}.${k}" data-fk="wr${p}${k}"><output data-out="${p}.${k}">${v(p, k)}</output></label>`;
    const f = (l, c) => `<section class="w-field"><h3>${l}</h3>${c}</section>`;
    return `<div class="w-pad" data-keep="wlog" data-sticky="1"><div class="w-logt">${cover(t, 'w-th')}<h2>${A.esc(t.title)}</h2></div>${f('Who watched', seg(['p1', 'p2', 'both'].map(w => [w, A.NAMES[w]]), d.who, 'set:who='))}
${ps.map(p => `<section class="w-card"><h3>${ps.length > 1 ? A.NAMES[p] : 'Your rating'}</h3>${sl(p, 'like', 'Liked it')}${sl(p, 'fit', 'Suited the mood')}</section>`).join('')}
${t.seasons > 1 ? f('Season', chips(Array.from({ length: t.seasons }, (_, i) => [i + 1, i + 1]), d.season, 'set:season=')) : ''}${f('Mood before', chips(A.list.mood, d.moodBefore, 'set:moodBefore='))}${f('Mood after', chips(A.list.mood, d.moodAfter, 'set:moodAfter='))}${f('Occasion', chips(A.list.occasion, d.occasion, 'set:occasion='))}${f('Where', chips(A.list.where, d.where, 'set:where='))}${f('Date', `<input class="w-date" type="date" id="wDate" aria-label="Date watched" data-date value="${d.date}">`)}</div>
<div class="w-foot"><button class="w-btn acc" data-act="done">Save to diary</button>${d.id ? `<button class="w-btn" data-act="del:${d.id}">Delete</button>` : ''}<button class="w-btn" data-act="wclose:log">Cancel</button></div>`;
  },
  settings: () => {
    const S = A.S, card = (h, s, c) => `<div class="w-set"><div><b>${h}</b>${s ? `<small>${s}</small>` : ''}</div>${c}</div>`;
    return `<div class="w-pad" data-keep="wset" data-sticky="1"><h1 class="w-big">Settings</h1><h3 class="w-h">Accounts</h3>${card("Who's watching", 'Changes every pick in the app', seg(['p1', 'p2', 'both'].map(w => [w, A.NAMES[w]]), A.who(), 'viewer:'))}${['p1', 'p2'].map(p => card(`${A.NAMES[p]}'s starting ratings`, `${Object.values(S.quick[p]).filter(v => v != null).length} of 20 titles rated`, `<button class="w-btn" data-act="quickwho:${p}">Rate titles</button>`)).join('')}
<h3 class="w-h">Personalisation</h3>${card('How much to show', 'Minimal shows one pick, Everything adds the details pane', `<div class="w-det"><input type="range" min="0" max="100" value="${S.detail}" data-detail data-fk="wdet" aria-label="How much to show"><div><small>Minimal</small><small>Everything</small></div></div>`)}
<div class="w-themes">${Object.values(A.THEMES).map(t => `<button data-act="theme:${t.id}" aria-pressed="${S.theme === t.id}"><span>${t.swatch}</span><b>${t.name}</b><small>${t.line}</small></button>`).join('')}</div>
<h3 class="w-h">Data</h3>${S.sample ? '' : card('Made-up diary entries', 'Five examples, to see the diary filled in', '<button class="w-btn" data-act="sample">Add them</button>')}${card('Clear everything', 'Ratings, diary and saved titles in this browser', '<button class="w-btn" data-act="reset">Clear</button>')}<p class="w-sec">Everything is saved in this browser only, for now.</p>
<h3 class="w-h">About</h3><div class="w-set w-credit">${A.credits.logo}<div><b>${A.credits.size}</b><small>${A.credits.tmdb}</small><small>${A.credits.watch}</small></div></div></div>`;
  },
  quick: () => {
    const q = A.quick(); if (!q.p) return `<div class="w-pad"><h2>Who's rating?</h2><div class="w-chips">${['p1', 'p2'].map(p => `<button class="w-btn" data-act="quickwho:${p}">${A.NAMES[p]}</button>`).join('')}</div></div>`;
    if (!q.next) return `<div class="w-pad"><div class="w-empty"><h2>That's enough to start</h2><p class="w-sec">Picks for ${A.NAMES[q.p]} now use these ratings.</p><button class="w-btn acc" data-act="wclose:quick">Finish</button></div></div>`;
    return `<div class="w-pad w-wiz"><p class="w-sec">${A.NAMES[q.p]}, ${q.left} to go</p><i class="w-prog"><u style="width:${q.rated * 5}%"></u></i>${cover(q.next)}<h2>${A.esc(q.next.title)}</h2><div class="w-rate">${[['0.05', 'Hated it'], ['0.35', 'Not for me'], ['0.7', 'Liked it'], ['1', 'Loved it']].map(([v, l]) => `<button class="w-btn" data-act="rate:${v}" data-fk="wq${v}">${l}</button>`).join('')}</div></div><div class="w-foot"><button class="w-btn" data-act="unrate">Back</button><button class="w-btn" data-act="rate:skip" data-fk="wqs">Haven't seen it</button></div>`;
  },
};
const NAME = w => w.id === 'title' ? A.get(A.S.title)?.title : w.id === 'log' ? (A.S.draft?.id ? 'Edit entry' : 'Log as watched') : w.id === 'quick' ? 'Rate titles' : (APPS[w.id] || ['Movies'])[0];
const win = w => { const t = top() === w; return `<section class="w-win ${t ? 'top' : ''} ${w.max || phone() ? 'max' : ''} ${opening === w.id ? 'opening' : ''}" data-win="${w.id}" style="left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px;z-index:${w.z}" aria-label="${A.esc(NAME(w))}"><header class="w-bar" data-grip>${gl(appOf(w.id), 16)}<span>${A.esc(NAME(w))}</span><button data-act="wmin:${w.id}" aria-label="Minimise">${I('min', 1.3)}</button><button class="w-mx" data-act="wmax:${w.id}" aria-label="${w.max ? 'Restore' : 'Maximise'}">${I('max', 1.3)}</button><button class="w-x" data-act="wclose:${w.id}" aria-label="Close">${I('x', 1.3)}</button></header><div class="w-in">${B[w.id]()}</div><i class="w-grip" data-size></i></section>`; };
const clock = () => { const d = new Date(); return [d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }), d.toLocaleDateString('en-AU')]; };
const wall = `<svg class="w-wall" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="1600" height="1000" fill="var(--s1)"/><rect y="250" width="1600" height="180" fill="var(--s2)"/><rect y="380" width="1600" height="140" fill="var(--s3)"/><circle cx="1130" cy="420" r="92" fill="var(--sun)"/><path d="M0 560L170 430 300 520 520 340 700 520 830 440 1010 560 1240 410 1420 530 1600 450V1000H0z" fill="var(--m1)"/><path d="M0 660L240 540 420 640 640 520 860 650 1100 560 1330 660 1600 570V1000H0z" fill="var(--m2)"/><rect y="690" width="1600" height="310" fill="var(--lake)"/><path d="M960 720h340M1000 752h260M1040 784h180M1064 816h132" stroke="var(--sun)" stroke-width="9" stroke-linecap="round" opacity=".75"/><path d="M0 800c260-60 420 20 640 60s500 40 960-30v170H0z" fill="var(--g1)"/><path d="M0 880c300-50 600 50 900 40s500-40 700-20v100H0z" fill="var(--g2)"/>${[90, 150, 205, 285, 1390, 1450, 1530].map((x, i) => `<path d="M${x} ${890 - i % 3 * 14}l-28-0 28-74 28 74zM${x} ${846 - i % 3 * 14}l-22 0 22-62 22 62z" fill="var(--tree)"/>`).join('')}</svg>`;
App.theme({
  id: 'windows', name: 'Desktop', line: 'Draggable windows, taskbar, start menu', ownScroll: true,
  swatch: '<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="#2F7FB8"/><rect y="24" width="40" height="16" fill="#1D4F63"/><rect x="7" y="7" width="26" height="18" rx="2" fill="#F3F3F3"/><path d="M7 9a2 2 0 0 1 2-2h22a2 2 0 0 1 2 2v2H7z" fill="#fff"/><rect y="34" width="40" height="6" fill="#EAF1F6"/></svg>',
  boot: '<div class="w-spin"><i></i><i></i><i></i><i></i><i></i></div>',
  view(api) {
    A = api; sync(); const c = clock();
    if (A.S.route === 'who') return `<div class="w-desk lock">${wall}<div class="w-login"><p class="w-time">${c[0].replace(/\s?[ap]m/i, '')}</p><p>${new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' })}</p><div>${['p1', 'p2', 'both'].map(w => `<button data-act="viewer:${w}">${av(w, 'xl')}<b>${A.NAMES[w]}</b></button>`).join('')}</div></div></div>`;
    const html = `<div class="w-desk">${wall}<div class="w-icons">${Object.keys(APPS).map(k => `<button data-act="go:${k}">${gl(k, 44)}<span>${APPS[k][0]}</span></button>`).join('')}</div>${W.list.filter(w => !w.min && B[w.id]).map(win).join('')}
${start ? `<div class="w-start" role="menu"><form class="w-find" data-askform>${I('search')}<label class="sr" for="wS">How do you feel?</label><input id="wS" data-ask data-fk="wstart" placeholder="How do you feel?" value="${A.esc(A.S.ask)}" autocomplete="off"></form><h3>Apps</h3><div class="w-pins">${Object.keys(APPS).map(k => `<button data-act="go:${k}">${gl(k, 32)}<span>${APPS[k][0]}</span></button>`).join('')}</div><h3>Recommended</h3><div class="w-recs">${A.rank(A.home().rows[0]?.items || [A.home().hero]).slice(0, 6).map(x => `<button data-act="open:${x.t.id}">${cover(x.t, 'w-th')}<span><b>${A.esc(x.t.title)}</b><small>${A.esc(A.reason(x.t))}</small></span></button>`).join('')}</div><footer><button data-act="go:settings">${av(A.who())}${A.NAMES[A.who()]}</button><button data-act="go:who">Switch</button></footer></div>` : ''}
<div class="w-task"><div class="w-tcen"><button data-act="wstart" aria-label="Start" aria-expanded="${start}"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="var(--acc)"/><path d="M9.500 7.500l7 4.500-7 4.500z" fill="var(--onacc)"/></svg></button><button class="w-tsearch" data-act="go:ask">${I('search')}<span>How do you feel?</span></button>${Object.keys(APPS).filter(k => !(k === 'ask' && !phone() && !W.list.some(w => w.id === 'ask'))).map(k => { const o = W.list.filter(w => appOf(w.id) === k), on = o.some(w => w === top()); return `<button class="${o.length ? 'run' : ''} ${on ? 'on' : ''}" data-act="wtask:${k}" aria-label="${APPS[k][0]}">${gl(k, 26)}</button>`; }).join('')}</div><button class="w-tray" data-act="go:settings"><span>${av(A.who(), 'sm')}</span><span class="w-clk">${c[0]}<br>${c[1]}</span></button></div></div>`;
    return html;
  },
  after(root, api, ch) { opening = ''; if (ch === 'reroll') api.$('.w-felt', root)?.classList.add('deal'); if (start) api.$('#wS', root)?.focus({ preventScroll: true }); },
  leave() { start = false; },
  act(k, v) {
    if (k !== 'wstart') start = false; const w = W.list.find(x => x.id === v);
    if (k === 'wstart') { start = !start; A.draw(); }
    else if (k === 'wmin') { w.min = true; refocus(); }
    else if (k === 'wmax') { w.max = !w.max; w.z = ++W.z; A.S.route = v; A.save(); A.draw(); }
    else if (k === 'wclose') { W.list = W.list.filter(x => x !== w); if (v === 'log') A.S.draft = null; refocus(); }
    else if (k === 'wtask') { const o = W.list.filter(x => appOf(x.id) === v), t = top(); if (!o.length) A.go(v); else if (o.includes(t)) { o.forEach(x => x.min = true); refocus(); } else { const n = o.sort((a, b) => b.z - a.z)[0]; A.go(n.id); } }
    else if (k === 'folder') { W.folder = v; A.save(); A.draw(); }
    else if (k === 'wview') { W.view = v; A.save(); A.draw(); }
    else if (k === 'sort') { W.sort = v; A.save(); A.draw(); }
    else if (k === 'pick') { sel = v; A.draw(); }
  },
});
const mine = () => document.documentElement.dataset.platform === 'windows' && W;
document.addEventListener('click', e => { if (!mine()) return; if (start && (!e.target.closest('.w-start,[data-act=wstart]') || e.target.closest('.w-start [data-act]'))) { start = false; if (!e.target.closest('[data-act]')) A.draw(); } }, true);
document.addEventListener('submit', e => { if (mine() && e.target.closest('.w-start')) { start = false; A.S.route = 'ask'; } }, true);
document.addEventListener('dblclick', e => { if (!mine()) return; const t = e.target.closest('[data-dbl]'), g = e.target.closest('[data-grip]'); if (t) A.go('title', t.dataset.dbl); else if (g && !e.target.closest('button')) { const w = W.list.find(x => x.id === g.parentNode.dataset.win); w.max = !w.max; A.save(); A.draw(); } });
document.addEventListener('pointerdown', e => {
  if (!mine()) return; const el = e.target.closest('.w-win'); if (!el) return; const w = W.list.find(x => x.id === el.dataset.win);
  if (w !== top()) { w.z = ++W.z; el.style.zIndex = w.z; document.querySelectorAll('.w-win').forEach(x => x.classList.toggle('top', x === el)); A.S.route = w.id; A.save(); }
  if (phone() || w.max || e.target.closest('button')) return; const g = e.target.closest('[data-grip]'), s = e.target.closest('[data-size]'); if (!g && !s) return;
  drag = { w, el, s: !!s, x: e.clientX, y: e.clientY, o: { ...w } }; el.setPointerCapture(e.pointerId); e.preventDefault();
});
document.addEventListener('pointermove', e => { if (!drag) return; const { w, el, o } = drag, dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (drag.s) { w.w = Math.max(380, o.w + dx); w.h = Math.max(300, o.h + dy); el.style.width = w.w + 'px'; el.style.height = w.h + 'px'; } else { w.x = Math.min(innerWidth - 80, Math.max(80 - w.w, o.x + dx)); w.y = Math.min(innerHeight - 90, Math.max(0, o.y + dy)); el.style.left = w.x + 'px'; el.style.top = w.y + 'px'; } });
document.addEventListener('pointerup', () => { if (drag) { drag = null; A.save(); } });
setInterval(() => { const c = mine() && document.querySelector('.w-clk'); if (c) { const t = clock(); c.innerHTML = `${t[0]}<br>${t[1]}`; } }, 20000);
}
