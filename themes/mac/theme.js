// Mac: a menu bar, real windows, a Dock that swells under the mouse, and quick search over everything (Ctrl or Command and K).
// Pages stay open as windows, so ownScroll is on and A.S.mac remembers where each one sits.
{
let A, K, W, menu = '', opening = '', sel = '';
const WORDS = { reroll: 'Shuffle', askLabel: 'Search by feeling', askHint: 'Something light, we’re exhausted', askGo: 'Search', askClear: 'Clear', theme: 'Themes', look: 'Appearance', detail: 'Desktop and windows', home: 'Open Movies', find: 'New entry' };
const NAME = { home: 'Movies', random: 'Shuffle', watchlist: 'Watchlist', ask: 'Search', diary: 'Diary', settings: 'Settings', title: 'Movies', log: 'Diary', quick: 'Settings' };
const SIZE = { home: [1040, 600, .5, .3], title: [860, 560, .62, .5], random: [900, 590, .4, .4], watchlist: [760, 540, .7, .35], diary: [720, 560, .3, .4], settings: [800, 580, .5, .4], log: [580, 600, .5, .3], quick: [460, 600, .5, .4] };
const phone = () => innerWidth < 800, esc = x => A.esc(x), I = (n, w = 1.8) => icon(n, w);
// Dock icons, drawn for this project
const app = (bg, art) => `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="1" y="1" width="46" height="46" rx="11" fill="${bg}"/>${art}</svg>`;
const DOCK = {
  home: app('#F2F3F5', '<path d="M12 18h24l-3 21H15z" fill="#fff" stroke="#D43A2F" stroke-width="2"/><path d="M18 19l1.500 19M24 19v19M30 19l-1.500 19" stroke="#D43A2F" stroke-width="3"/><path d="M11 18c-2-5 3-7 5-5 0-5 7-6 8-2 2-4 9-2 8 2 3-2 7 1 5 5z" fill="#FFD968" stroke="#E0A526"/>'),
  random: app('#1F8A5B', '<g transform="rotate(-12 24 24)"><rect x="11" y="11" width="26" height="26" rx="6" fill="#fff"/><g fill="#1B2A24"><circle cx="18" cy="18" r="2.800"/><circle cx="30" cy="18" r="2.800"/><circle cx="24" cy="24" r="2.800"/><circle cx="18" cy="30" r="2.800"/><circle cx="30" cy="30" r="2.800"/></g></g>'),
  watchlist: app('#F5A524', '<path d="M15 9h18a2 2 0 0 1 2 2v28l-11-8-11 8V11a2 2 0 0 1 2-2z" fill="#fff"/><path d="M18.500 20l4 4 7-8" fill="none" stroke="#C97B08" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
  ask: app('#2D7FF0', '<circle cx="21.500" cy="21.500" r="9.500" fill="none" stroke="#fff" stroke-width="4"/><path d="M29 29l8 8" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'),
  diary: () => app('#fff', `<path d="M1 12A11 11 0 0 1 12 1h24a11 11 0 0 1 11 11v3H1z" fill="#E5463C"/><text x="24" y="39" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="23" font-weight="500" fill="#1D1D1F">${new Date().getDate()}</text>`),
  settings: app('#7C828B', '<g stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M11 16h26M11 24h26M11 32h26"/></g><g fill="#fff" stroke="#5F656D" stroke-width="1.500"><circle cx="18" cy="16" r="4.500"/><circle cx="31" cy="24" r="4.500"/><circle cx="20" cy="32" r="4.500"/></g>'),
};
const TAG = ['#FF5F57', '#FF9F0A', '#FFD60A', '#30D158', '#0A84FF', '#BF5AF2', '#8E8E93'];
const HILLS = '<svg class="mc-wall" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="a" d="M0 0h1600v1000H0z"/><circle class="s" cx="1130" cy="330" r="120"/><path class="b" d="M0 520C240 380 420 420 640 500s460 120 960-90v590H0z"/><path class="c" d="M0 660c260-120 520-60 800 10s540 40 800-60v390H0z"/><path class="d" d="M0 800c300-110 520-90 860-20s520 10 740-60v280H0z"/><path class="e" d="M0 910c360-70 640-30 900 0s460 10 700-30v120H0z"/></svg>';

function sync() {
  W = A.S.mac ||= { list: [], z: 1, view: 'gallery', row: '' }; const r = A.S.route; if (r === 'who') return;
  if (!A.S.draft) W.list = W.list.filter(w => w.id !== 'log'); if (r === 'desktop' || r === 'ask') return;
  let w = W.list.find(x => x.id === r);
  if (!w) { const [ww, hh, fx, fy] = SIZE[r] || SIZE.home, H = innerHeight - 30 - 84, wd = Math.min(ww, innerWidth - 40), ht = Math.min(hh, H - 10); w = { id: SIZE[r] ? r : 'home', w: wd, h: ht, x: Math.round((innerWidth - wd) * fx), y: Math.round(6 + (H - ht) * fy) }; W.list.push(w); opening = w.id; }
  w.min = false; w.z = ++W.z;
}
const top = () => W.list.filter(w => !w.min).sort((a, b) => b.z - a.z)[0];
const refocus = () => { const t = top(); A.S.route = t ? t.id : 'desktop'; A.save(); A.draw(); };
const post = (t, on = '', more = {}) => K.post(t, { on, ...more });
const bar = (left, title, right = '') => `<header class="mc-bar" data-grip>${left}<h1>${title}</h1><div class="mc-tools">${right}</div></header>`;
const seg = (o, cur, act) => `<div class="mc-seg" role="group">${o.map(([k, l, i]) => `<button data-act="${act}${k}" data-fk="${act}${k}" aria-pressed="${cur === k}" aria-label="${l}">${i ? I(i, 1.700) : l}</button>`).join('')}</div>`;

const BODY = {
  home: () => {
    const h = A.home(), r = h.rows.find(x => x.id === W.row) || h.rows[0], items = !r ? [h.hero] : r === h.rows[0] ? [h.hero, ...r.items] : r.items, t = items.find(x => x.id === sel) || items[0], d = A.S.detail, m = K.match(t);
    const side = `<nav class="mc-side" aria-label="Lists" data-keep="mside" data-sticky="1">${h.rows.length ? `<h2>Library</h2><div>${h.rows.map(x => `<button data-act="mrow:${x.id}" data-fk="mr-${x.id}" aria-pressed="${x === r}">${I(x.id === 'saved' ? 'list' : 'folder', 1.700)}<span>${esc(x.title)}</span></button>`).join('')}</div>` : ''}<h2>Moods</h2><div>${A.list.mood.map(([k, l], i) => `<button data-act="mood:${k}" data-fk="mm-${k}" aria-pressed="${A.S.mood === k}"><i style="--c:${TAG[i % 7]}"></i><span>${esc(l)}</span></button>`).join('')}</div></nav>`;
    const info = `<div class="mc-info"><h2>${esc(t.title)}</h2><p>${t.genres.slice(0, 2).join(', ')}, ${t.year}, ${A.mins(t)}</p><p>${esc(A.reason(t))}${m == null ? '' : `. ${m}% likely to enjoy it`}</p>${d > 25 ? `<p class="mc-dim">${esc(t.blurb)}</p>` : ''}<div class="k-acts">${K.btn(`open:${t.id}`, 'Open')}${K.saveBtn(t, 'alt')}</div></div>`;
    const wild = x => r ? K.wild(h, r, x) : '';
    const body = W.view === 'icons' && r ? `<div class="mc-icons" data-keep="mbody" data-sticky="1">${items.map(x => post(x, wild(x), { under: `<p>${esc(x.title)}</p>` })).join('')}</div>`
      : W.view === 'list' && r ? `<div class="mc-cols"><div class="mc-list no-peek" data-keep="mbody" data-sticky="1">${items.map(x => post(x, wild(x), { cls: x === t ? 'cur' : '', art: `${cover(x)}<span><b>${esc(x.title)}</b><small>${x.year}, ${A.mins(x)}</small></span>` })).join('')}</div><div class="mc-prev" data-key="pv${t.id}">${K.still(t)}${info}</div></div>`
      : `<div class="mc-gal"><div class="mc-stage" data-key="st${t.id}">${K.still(t)}${info}</div>${r ? `<div class="mc-strip no-peek" data-keep="mstrip${r.id}" data-sticky="1">${items.map(x => post(x, wild(x), { cls: x === t ? 'cur' : '' })).join('')}</div>` : ''}</div>`;
    return `${bar('', r ? esc(r.title) : 'Movies', `${r ? seg([['icons', 'Icons', 'grid'], ['list', 'Columns', 'book'], ['gallery', 'Gallery', 'folder']], W.view, 'mview:') : ''}<button class="mc-find" data-act="go:ask" data-fk="mfind">${I('search')}<span>Search by feeling</span></button>`)}<div class="mc-split">${side}<div class="mc-main">${body}</div></div>`;
  },
  title: () => { const t = A.get(A.S.title), facts = [...K.fits(t), ...K.facts(t)]; return `${bar(K.back(''), esc(t.title))}<div class="mc-in" data-keep="mt${t.id}" data-sticky="1"><div class="mc-top" style="${K.colours(t)}"><div class="mc-cover" data-hero>${cover(t)}</div><div><h2>${esc(t.title)}</h2><p class="mc-dim">${t.genres.join(', ')}. ${t.year}. ${A.kind(t)}, ${A.mins(t)}.</p><p>${esc(t.about)}</p>${K.acts(t)}</div></div>${t.trailer ? `<div class="mc-tv">${A.trailer(t, { play: 'Play trailer' })}</div>` : ''}<div class="mc-two"><section class="mc-card"><h2>Where to watch</h2>${K.dl(K.ways(t))}${K.source(t)}</section>${facts.length ? `<section class="mc-card"><h2>Information</h2>${K.dl(facts)}</section>` : ''}</div><h2 class="mc-h">Similar</h2><div class="mc-icons">${A.similar(t).map(x => post(x, '', { under: `<p>${esc(x.title)}</p>` })).join('')}</div></div>`; },
  random: () => `${bar('', 'Shuffle', `${K.kinds()}`)}<div class="mc-in"><div class="mc-deck">${A.random().map((t, i) => post(t, '', { attr: `data-spin style="--i:${i}"` })).join('')}</div></div><footer class="mc-foot">${K.btn('reroll', K.W.reroll, 'alt')}${K.btn('spin', 'Pick one')}</footer>`,
  watchlist: () => { const l = K.list(); return `${bar('', 'Watchlist', l.spin)}<div class="mc-in">${l.filters}${l.none ? `<div class="k-none"><p>${l.none}</p>${l.all.length ? '' : K.btn('go:home', K.W.home)}</div>` : `<div class="mc-table">${l.items.map(t => `<div data-spin data-key="w${t.id}">${post(t)}<button data-act="open:${t.id}" data-fk="w-${t.id}"><b>${esc(t.title)}</b><small>${t.year}, ${A.mins(t)}</small></button><small>${esc(t.where)}</small></div>`).join('')}</div>`}</div>`; },
  diary: () => { const D = K.diary(); return `${bar('', 'Diary', D.length ? K.btn('find', K.W.find) : '')}<div class="mc-in">${D.length ? `<div class="mc-notes">${D.map(x => `<button class="${x.fresh ? 'new' : ''}" ${x.act}>${cover(x.t, 'mini')}<span><b>${x.title}</b><small>${x.when}. ${x.who}${x.more ? `. ${x.more}` : ''}</small></span><span class="mc-sc">${x.scores.map(s => `<i style="--n:${s.like}%"><small>${s.name}</small> ${s.like}</i>`).join('')}</span></button>`).join('')}</div>` : K.diaryNone()}</div>`; },
  log: () => { const l = K.log(); return `${bar('', l.title)}<div class="mc-in mc-form"><div class="mc-lh">${cover(l.t, 'mini')}<h2>${esc(l.t.title)}</h2></div>${K.logBody(l, 'Who watched')}</div>`; },
  settings: () => { const l = K.settings(); return `${bar('', 'Settings')}<div class="mc-split k-set"><nav class="mc-side" aria-label="Settings" data-keep="msets" data-sticky="1"><div>${l.map((s, i) => `<button data-act="mpane:${s.id}" data-fk="mp-${s.id}"><i class="sq" style="--c:${TAG[(i + 4) % 7]}"></i><span>${s.title}</span></button>`).join('')}</div></nav><div class="mc-main mc-panes" data-keep="mpanes" data-sticky="1">${l.map(s => `<section class="s-${s.id}" data-pane="${s.id}"><h2>${s.title}</h2><div class="mc-card">${s.html}</div></section>`).join('')}</div></div>`; },
  quick: () => `${bar('', 'Rate titles')}<div class="mc-in">${K.quickPage('')}</div>`,
};
const win = w => { const on = w === top() && A.S.route !== 'ask'; return `<section class="mc-win w-${w.id} ${on ? 'on' : ''} ${w.max ? 'max' : ''} ${opening === w.id ? 'opening' : ''}" data-win="${w.id}" aria-label="${NAME[w.id]}" style="left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px;z-index:${w.z}"><div class="mc-lights"><button class="c" data-act="mclose:${w.id}" data-fk="mc-${w.id}" aria-label="Close"><i></i></button><button class="m" data-act="mmin:${w.id}" data-fk="mm-${w.id}" aria-label="Minimise"><i></i></button><span class="z"><button data-act="mmax:${w.id}" data-fk="mz-${w.id}" aria-label="${w.max ? 'Smaller' : 'Fill the screen'}"><i></i></button><span class="mc-snap">${[['l', 'Left half'], ['r', 'Right half'], ['f', 'Fill']].map(([k, l]) => `<button class="${k}" data-act="msnap:${k}${w.id}" data-fk="ms-${k}${w.id}" aria-label="${l}"><i></i></button>`).join('')}</span></span></div><main>${BODY[w.id]()}</main><span class="mc-size" data-size></span></section>`; };

const MENUS = () => { const t = top(), id = t?.id, row = (a, l, k = '', off = false) => `<button role="menuitem" data-act="${a}" data-fk="mi-${a}" ${off ? 'disabled' : ''}><span>${l}</span><kbd>${k}</kbd></button>`, line = '<hr>', L = A.look(), tick = c => c ? '✓' : '';
  return { File: row('find', 'New diary entry') + row('go:quick', 'Rate titles') + line + row(`mclose:${id}`, 'Close window', '', !id), View: [['icons', 'as Icons'], ['list', 'as Columns'], ['gallery', 'as Gallery']].map(([k, l]) => row(`mview:${k}`, l, tick(W.view === k))).join('') + line + [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']].map(([k, l]) => row(`look:${k}`, l, tick(L === k))).join(''), Go: ['home', 'random', 'watchlist', 'ask', 'diary', 'settings'].map(k => row(`go:${k}`, NAME[k], k === 'ask' ? 'Ctrl K' : '')).join(''), Window: row(`mmin:${id}`, 'Minimise', '', !id) + row(`mmax:${id}`, t?.max ? 'Restore' : 'Fill', '', !id) + row(`msnap:l${id}`, 'Left half', '', !id) + row(`msnap:r${id}`, 'Right half', '', !id) }; };
const clock = () => new Date().toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).replace(/,/g, '');
const drop = (k, label, inner, cls = '') => `<div class="mc-menu ${cls}"><button data-act="menu:${k}" data-fk="menu-${k}" aria-haspopup="menu" aria-expanded="${menu === k}">${label}</button>${menu === k ? `<div class="mc-drop" role="menu" data-key="drop${k}">${inner}</div>` : ''}</div>`;

App.theme({
  id: 'mac', transitions: false, ownScroll: true, boot: '<div class="mc-boot"><svg viewBox="0 0 24 24" width="76" height="76"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM9.500 7.500l7.500 4.500-7.500 4.500z"/></svg><i><b></b></i></div>',
  view(api) {
    A = api; K ||= Kit(api, WORDS); sync(); const r = A.S.route, film = A.rich > 1;
    if (r === 'who') return `<div class="mc-desk lock">${HILLS}<main class="mc-login"><p class="mc-time">${new Date().toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(/\s?[ap]m/i, '')}</p><h1>Who’s watching?</h1><div>${['p1', 'p2', 'both'].map(w => `<button data-act="viewer:${w}"><i>${w === 'both' ? A.initial('p1') + A.initial('p2') : A.initial(w)}</i><b>${esc(A.NAMES[w])}</b></button>`).join('')}</div>${K.signin()}</main></div>`;
    const open = W.list.filter(w => !w.min && BODY[w.id]), M = MENUS(), h = A.home(), t = A.spotNow();
    const dock = K.nav(Object.keys(DOCK).map(k => [k, NAME[k], typeof DOCK[k] === 'function' ? DOCK[k]() : DOCK[k]])).replace(/data-fk="n-(\w+)"/g, (m, k) => `${m} ${W.list.some(w => w.id === k) ? 'data-run' : ''}`);
    return `<div class="mc-desk ${film ? 'film' : ''} ${open.length || r === 'ask' ? '' : 'bare'}">${film ? `<div class="mc-film" data-key="spbg" style="${K.colours(t)}">${A.spotBack()}</div>` : HILLS}
${A.rich && !phone() ? `<aside class="mc-wid" aria-label="Widgets"><button data-act="open:${t.id}" data-fk="wtop" aria-label="${esc(t.title)}">${K.still(t)}<span><b>${esc(t.title)}</b><small>${esc(A.reason(t))}</small></span></button>${film ? A.spotReel() : ''}</aside>` : ''}
${open.map(win).join('')}
${r === 'ask' ? (() => { const q = K.ask(); return `<main class="mc-ask" data-key="mask"><div class="mc-q">${I('search', 2)}${q.form}</div>${q.waiting ? `<p class="mc-dim" role="status">${K.W.askWait}</p>` : ''}${!q.asked ? `<div class="mc-res"><h2>Try</h2>${q.say.map(x => `<button data-act="say:${esc(x)}">${I('search')}<span>${esc(x)}</span></button>`).join('')}</div>` : q.none ? `<p class="mc-dim">${q.none}</p>` : `<div class="mc-res" data-keep="mask" data-sticky="1"><h2>${q.tags.length ? esc(q.tags.join(', ')) : 'Titles'}</h2>${q.items.map(x => `<div class="mc-hit" data-key="a${x.t.id}">${post(x.t, '', { add: false })}<button data-act="open:${x.t.id}" data-fk="a-${x.t.id}"><b>${esc(x.t.title)}</b><small>${esc(x.why)}</small></button>${A.add(x.t)}</div>`).join('')}</div>`}</main>`; })() : ''}
<div class="mc-top-bar"><button class="mc-mark" data-act="go:settings" aria-label="Movie Roulette settings"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM9.500 7.500l7.500 4.500-7.500 4.500z"/></svg></button><b>${NAME[r === 'ask' ? 'ask' : top()?.id] || 'Desktop'}</b>${Object.keys(M).map(k => drop(k, k, M[k], 'wide')).join('')}<span></span>${drop('who', esc(A.NAMES[A.who()]), ['p1', 'p2', 'both'].map(w => `<button role="menuitem" data-act="viewer:${w}" data-fk="mv-${w}"><span>${esc(A.NAMES[w])}</span><kbd>${A.who() === w ? '✓' : ''}</kbd></button>`).join(''), 'end')}<button data-act="go:ask" data-fk="mq" aria-label="Search">${I('search', 2)}</button><time class="mc-clk">${clock()}</time></div>
<div class="mc-dock">${dock}</div></div>`;
  },
  fly: (x, y, k) => ({ frames: [{ transform: 'none', opacity: 1, clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)' }, { transform: `translate(${x * .35}px,${y * .3}px) scale(.8)`, clipPath: 'polygon(0 0,100% 0,70% 100%,30% 100%)', offset: .4 }, { transform: `translate(${x}px,${y}px) scale(${k})`, opacity: .5, clipPath: 'polygon(20% 0,80% 0,60% 100%,40% 100%)' }], opts: { duration: 460, easing: 'cubic-bezier(.5,0,.75,.4)' } }),
  land: [{ transform: 'none' }, { transform: 'translateY(-22px)' }, { transform: 'none' }, { transform: 'translateY(-9px)' }, { transform: 'none' }],
  toss: v => ({ frames: [{ transform: 'none', opacity: 1 }, { transform: v == null ? 'scale(.9)' : `translateX(${v > .5 ? 150 : -150}px) rotate(${v > .5 ? 8 : -8}deg)`, opacity: 0 }], opts: { duration: 300, easing: 'cubic-bezier(.3,0,.7,1)' } }),
  reroll(root, api, done) { const l = api.$$('.mc-deck .k-post', root); if (!l.length || api.calm()) return done(); l.forEach((e, i) => e.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.6)', opacity: 0 }], { duration: 180, delay: i * 14, fill: 'forwards', easing: 'ease-in' })); setTimeout(done, 340); },
  after(root, api, ch) {
    const el = opening ? api.$(`[data-win="${opening}"]`, root) : null, from = api.origin?.isConnected && !el?.contains(api.origin) && (Motion.coverNear(api.origin, root)?.offsetWidth ? Motion.coverNear(api.origin, root) : null) || el && api.$(`.mc-dock [data-act="go:${opening}"]`, root);
    if (el && from && !api.calm() && !phone()) { const a = from.getBoundingClientRect(), b = el.getBoundingClientRect(); el.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`, transformOrigin: '0 0', opacity: .1 }, { transform: 'none', transformOrigin: '0 0', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.9,.3,1)' }); }
    opening = ''; if (ch === 'reroll' && !api.calm()) api.$$('.mc-deck .k-post', root).forEach((e, i) => { e.getAnimations().forEach(a => a.cancel()); e.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.040)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 340, delay: i * 28, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' }); });
    if (ch === 'route' && api.S.route === 'ask') api.$('.mc-ask [data-ask]', root)?.focus({ preventScroll: true }); if (menu) api.$('.mc-drop [role=menuitem]', root)?.closest('.mc-menu').contains(document.activeElement) || api.$(`[data-act="menu:${menu}"]`, root)?.focus();
  },
  leave() { menu = ''; },
  act(k, v) {
    const was = menu; if (k !== 'menu') menu = ''; const w = W.list.find(x => x.id === v);
    if (k === 'menu') { menu = was === v ? '' : v; A.draw(); }
    else if (k === 'mrow') { W.row = v; sel = ''; A.save(); A.draw(); }
    else if (k === 'mview') { W.view = v; A.S.route = 'home'; A.save(); A.draw(); }
    else if (k === 'mpane') { A.draw(); document.querySelector(`[data-pane="${v}"]`)?.scrollIntoView({ behavior: A.calm() ? 'auto' : 'smooth', block: 'start' }); }
    else if (k === 'mclose' && w) { const go = () => { W.list = W.list.filter(x => x !== w); if (v === 'log') A.S.draft = null; refocus(); }, el = document.querySelector(`[data-win="${v}"]`); if (!el || A.calm()) go(); else Motion.run(el, [{ transform: 'none', opacity: 1 }, { transform: 'scale(.94)', opacity: 0 }], { duration: 130, easing: 'ease-in' }).then(go); }
    else if (k === 'mmin' && w) { // drawn down into its Dock icon, narrowing as it goes
      const el = document.querySelector(`[data-win="${v}"]`), to = document.querySelector(`.mc-dock [data-act="go:${({ title: 'home', log: 'diary', quick: 'settings' })[v] || v}"]`), done = () => { w.min = true; refocus(); }; if (!el || !to || A.calm()) return done();
      const a = el.getBoundingClientRect(), b = to.getBoundingClientRect(), x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top - a.top, p = Math.max(8, Math.min(92, 50 + x / a.width * 100));
      Motion.run(el, [{ transform: 'none', clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)', transformOrigin: '50% 0' }, { transform: `translate(${x * .12}px,40px)`, clipPath: `polygon(0 0,100% 0,${p + 7}% 100%,${p - 7}% 100%)`, transformOrigin: '50% 0', offset: .45 }, { transform: `translate(${x}px,${y}px) scale(.08,.05)`, clipPath: 'polygon(0 0,100% 0,60% 100%,40% 100%)', transformOrigin: '50% 0', opacity: .4 }], { duration: 430, easing: 'cubic-bezier(.5,0,.6,1)' }).then(done);
    }
    else if (k === 'mmax' && w) { w.max = !w.max; w.z = ++W.z; A.S.route = v; A.save(); A.draw(); }
    else if (k === 'msnap') { const x = W.list.find(q => q.id === v.slice(1)), H = innerHeight - 30 - 88, half = v[0] !== 'f'; if (!x) return; Object.assign(x, { max: false, x: v[0] === 'r' ? innerWidth / 2 + 4 : 8, y: 4, w: half ? innerWidth / 2 - 12 : innerWidth - 16, h: H, z: ++W.z }); A.S.route = x.id; A.save(); A.draw(); }
  },
});
const mine = () => document.documentElement.dataset.platform === 'mac' && W;
let mv = null;
document.addEventListener('pointerdown', e => {
  if (!mine()) return; if (menu && !e.target.closest('.mc-menu')) { menu = ''; A.draw(); }
  if (A.S.route === 'ask' && !e.target.closest('.mc-ask,.mc-dock,.mc-top-bar,#peek,#toast')) { refocus(); return; }
  const el = e.target.closest('.mc-win'); if (!el || phone()) return; const w = W.list.find(x => x.id === el.dataset.win); if (!w) return;
  if (w !== top()) { w.z = ++W.z; A.S.route = w.id; document.querySelectorAll('.mc-win').forEach(x => x.classList.toggle('on', x === el)); el.style.zIndex = w.z; A.save(); }
  if (w.max || e.button || e.target.closest('button,input,a')) return; const size = e.target.closest('[data-size]'); if (size || e.target.closest('[data-grip]')) { mv = { w, el, size, x: e.clientX, y: e.clientY, s: { ...w } }; e.target.setPointerCapture?.(e.pointerId); }
});
document.addEventListener('pointermove', e => {
  if (!mine()) return;
  if (mv) { const { w, el, s, size } = mv, dx = e.clientX - mv.x, dy = e.clientY - mv.y; if (size) { w.w = Math.max(420, s.w + dx); w.h = Math.max(320, s.h + dy); el.style.width = w.w + 'px'; el.style.height = w.h + 'px'; } else { w.x = Math.max(90 - w.w, Math.min(innerWidth - 90, s.x + dx)); w.y = Math.max(0, Math.min(innerHeight - 160, s.y + dy)); el.style.left = w.x + 'px'; el.style.top = w.y + 'px'; } return; }
  const dock = document.querySelector('.mc-dock'); if (!dock || e.pointerType !== 'mouse' || A.calm() || !A.rich) return; const r = dock.getBoundingClientRect(), near = e.clientY > r.top - 6 && e.clientX > r.left - 30 && e.clientX < r.right + 30;
  if (!near && !dock.dataset.big) return; near ? dock.dataset.big = '1' : delete dock.dataset.big;
  dock.querySelectorAll('.k-nav button').forEach(b => { const q = b.getBoundingClientRect(), d = e.clientX - q.left - q.width / 2; b.style.setProperty('--s', near ? (1 + .75 * Math.exp(-(d * d) / 5200)).toFixed(3) : 1); });
});
addEventListener('pointerup', () => { if (mv) { mv = null; A.save(); } });
document.addEventListener('dblclick', e => { const g = mine() && !phone() && e.target.closest('[data-grip]'); if (g && !e.target.closest('button,input')) { const w = W.list.find(x => x.id === g.closest('.mc-win').dataset.win); w.max = !w.max; A.draw(); } });
const rest = e => { const b = mine() && e.target.closest?.('.mc-strip .k-open,.mc-list .k-open'); if (!b) return; const id = b.dataset.act.slice(5); if (id !== sel) { sel = id; A.draw(); } };
document.addEventListener('pointerover', e => { if (!mine()) return; if (e.pointerType === 'mouse') rest(e); const m = menu && e.target.closest?.('[data-act^="menu:"]'); if (m && m.dataset.act !== 'menu:' + menu) { menu = m.dataset.act.slice(5); A.draw(); } });
document.addEventListener('focusin', rest);
document.addEventListener('keydown', e => {
  if (!mine() || A.S.route === 'who') return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); menu = ''; A.go('ask'); }
  else if (e.key === 'Escape') { if (menu) { const m = menu; menu = ''; A.draw(); document.querySelector(`[data-act="menu:${m}"]`)?.focus(); } else if (A.S.route === 'ask') refocus(); }
  else if (menu && ['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); const l = [...document.querySelectorAll('.mc-drop button:not(:disabled)')], i = l.indexOf(document.activeElement); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length]?.focus(); }
  else if (['ArrowLeft', 'ArrowRight'].includes(e.key) && document.activeElement.closest?.('.mc-strip')) { e.preventDefault(); const l = [...document.querySelectorAll('.mc-strip .k-open')], i = l.indexOf(document.activeElement); l[i + (e.key === 'ArrowRight' ? 1 : -1)]?.focus(); }
});
setInterval(() => { const c = mine() && document.querySelector('.mc-clk'); if (c) c.textContent = clock(); }, 20000);
}
