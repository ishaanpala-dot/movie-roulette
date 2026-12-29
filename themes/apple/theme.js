// Apple-style: follows Apple's published interface guidelines (system colours, type sizes, floating glass bars).
// No Apple logos, SF Symbols or app artwork.
{
let A;
const I = icon;
const post = (t, extra = '') => `<button class="a-post" data-act="open:${t.id}" aria-label="${A.esc(t.title)}">${cover(t)}${extra}${A.S.detail > 30 ? `<span class="a-cap">${A.esc(t.title)}</span>` : ''}${A.S.detail > 70 ? `<span class="a-sub">${t.year}, ${A.mins(t)}</span>` : ''}</button>`;
const shelf = (r, wild) => `<section class="a-shelf"><h2>${A.esc(r.title)}</h2><div class="a-row" data-keep="${r.id}">${r.items.map(t => post(t, wild && t === wild && r.id === 'top' ? '<span class="a-badge">Wildcard</span>' : '')).join('')}</div></section>`;
const face = w => w === 'both' ? `<span class="a-face two"><i>${A.initial('p1')}</i><i>${A.initial('p2')}</i></span>` : `<span class="a-face"><i>${A.initial(w)}</i></span>`;
const tabs = [['home', 'home', 'Home'], ['random', 'shuffle', 'Shuffle'], ['diary', 'book', 'Diary']];
const active = () => ({ title: 'home', settings: '', quick: '', themes: '' }[A.S.route] ?? A.S.route);
const bar = () => A.S.route === 'ask'
  ? `<nav class="a-tabs asking" aria-label="Main"><button class="a-glass a-round" data-act="go:home" aria-label="Home">${I('home')}</button><form class="a-glass a-field" data-askform><label class="sr" for="aAsk">How do you feel?</label>${I('search', 2)}<input id="aAsk" data-ask data-fk="ask" placeholder="How do you feel?" value="${A.esc(A.S.ask)}" autocomplete="off" enterkeyhint="search">${A.S.ask ? `<button type="button" data-act="clearask" class="a-clear" aria-label="Clear">${I('x', 2.6)}</button>` : ''}</form></nav>`
  : `<nav class="a-tabs" aria-label="Main"><div class="a-glass a-bar">${tabs.map(([r, i, l]) => `<button data-act="go:${r}" data-fk="tab${r}" ${active() === r ? 'aria-current="page"' : ''}>${I(i, 2)}<span>${l}</span></button>`).join('')}</div><button class="a-glass a-round" data-act="go:ask" aria-label="Ask">${I('search', 2.1)}</button></nav>`;
const side = () => `<aside class="a-side a-glass"><form class="a-sfield" data-askform><label class="sr" for="aAskS">How do you feel?</label>${I('search', 2)}<input id="aAskS" data-ask data-fk="askside" placeholder="How do you feel?" value="${A.esc(A.S.ask)}" autocomplete="off"></form>
<nav aria-label="Main">${[...tabs, ['ask', 'search', 'Ask']].map(([r, i, l]) => `<button data-act="go:${r}" data-fk="s${r}" ${active() === r ? 'aria-current="page"' : ''}>${I(i, 1.9)}${l}</button>`).join('')}</nav>
<h3>Mood</h3><div class="a-smood">${A.list.mood.map(([k, l]) => `<button data-act="mood:${k}" data-fk="sm${k}" aria-pressed="${A.S.mood === k}">${l}${A.S.mood === k ? I('check', 2.4) : ''}</button>`).join('')}</div>
<button class="a-me" data-act="go:settings" data-fk="sme">${face(A.who())}<span>${A.NAMES[A.who()]}</span></button></aside>`;
const head = (title, right = '') => `<header class="a-nav"><span class="a-inline" aria-hidden="true">${title}</span>${right || `<button class="a-avatar" data-act="go:settings" aria-label="Viewer and settings">${face(A.who())}</button>`}</header><h1 class="a-large">${title}</h1>`;
const seg = (opts, cur, act) => `<div class="a-seg" role="group">${opts.map(([k, l]) => `<button data-act="${act}${k}" data-fk="${act}${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</div>`;
const chips = (opts, cur, act) => `<div class="a-chips">${opts.map(([k, l]) => `<button data-act="${act}${k}" data-fk="${act}${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</div>`;
const listRow = (t, sub, right = '') => `<button class="a-lrow" data-act="open:${t.id}">${cover(t, 'mini')}<span class="a-lt"><b>${A.esc(t.title)}</b><small>${A.esc(sub)}</small></span>${right}<i class="a-chev">${I('right', 2.4)}</i></button>`;
const linked = () => { const y = A.sync, c = y.code; return y.state !== 'in' ? '' : `<h2 class="a-gh">Linked accounts</h2><div class="a-group">${y.linked.map(m => `<div class="a-kv"><span>${A.esc(m.email)}</span>${m.can ? `<button class="a-plain" data-act="unlink:${A.esc(m.id)}">${A.sure('unlink' + m.id, 'Unlink', 'Tap again')}</button>` : '<b>Linked</b>'}</div>`).join('')}${c ? `<div class="a-kv"><strong class="a-code">${c}</strong><button class="a-plain" data-act="copycode">Copy</button></div>` : '<button class="a-cell blue" data-act="linkcode">Link another Google account</button>'}${y.guest ? `<button class="a-cell red" data-act="unlink:${y.id}">${A.sure('unlink' + y.id, 'Unlink this account', 'Tap again to unlink')}</button>` : ''}</div><p class="a-foot">${c ? 'Sign in with the other account on its own device, open Settings and enter this code. It works once, for 15 minutes.' : 'Linked accounts open the same profile.'}</p>${y.linked.length ? '' : `<form class="a-group gap" data-codeform><label class="a-kv"><span>Have a code?</span><input class="a-name" data-code data-fk="code" value="${A.esc(A.codeText)}" placeholder="8 characters" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><button class="a-cell blue" data-act="usecode" type="button">Link with this code</button></form>`}`; };
const account = () => { const y = A.sync, offer = y.offer; return `${offer ? `<h2 class="a-gh">Not in this profile yet</h2><div class="a-group"><p class="a-say">This profile doesn't have ${A.esc(offer)} from before. Add to it?</p><button class="a-cell blue" data-act="addmine">Add to account</button><button class="a-cell blue" data-act="leavemine">Leave it out</button></div>` : ''}
<h2 class="a-gh">Account</h2><div class="a-group">${y.state === 'out' || y.state === 'again' ? '<button class="a-cell blue" data-act="signin">Sign in with Google</button>' : `<div class="a-kv"><span>${A.esc(y.email) || 'Your account'}</span><b>${y.status}</b></div>${y.state === 'in' ? '<button class="a-cell blue" data-act="signout">Sign out</button>' : ''}`}</div><p class="a-foot">${A.esc(y.problem) || (y.on ? 'Ratings, diary, saved titles and names are shared by every device signed in here.' : 'Sign in on each device to share ratings, diary and saved titles between them.')}</p>${linked()}
<h2 class="a-gh">Names</h2><div class="a-group">${['p1', 'p2'].map((p, i) => `<label class="a-kv"><span>Person ${i + 1}</span><input class="a-name" data-name="${p}" data-fk="nm${p}" value="${A.esc(A.S.names[p])}" placeholder="Add a name" maxlength="20" autocomplete="off"></label>`).join('')}</div>`; };
const V = {
  who: () => `<main class="a-who"><h1>Who's watching?</h1><div>${['p1', 'p2', 'both'].map(w => `<button data-act="viewer:${w}">${face(w)}<b>${A.NAMES[w]}</b></button>`).join('')}</div>${A.sync.on ? '' : `<p class="a-whosync"><button class="a-plain" data-act="signin">Sign in with Google</button><small>${A.esc(A.sync.problem) || 'Keeps both your phones and laptops in step'}</small></p>`}</main>`,
  home: () => {
    const h = A.home(), t = h.hero, p = palette(t);
    return `<main class="a-home"><div class="a-hero" style="--g:${p[0]}"><div class="a-hart">${coverArt(t)}</div><button class="a-avatar over" data-act="go:settings" aria-label="Viewer and settings">${face(A.who())}</button>
<div class="a-hin">${cover(t)}<div class="a-htext"><h1>${A.esc(t.title)}</h1><p class="a-meta">${t.genres.slice(0, 2).join(', ')}, ${t.year}, ${A.mins(t)}</p>${A.S.detail > 20 ? `<p class="a-blurb">${A.esc(t.blurb)}</p>` : ''}
<div class="a-hbtn"><button class="a-prom" data-act="open:${t.id}">View</button><button class="a-round a-glass" data-act="save:${t.id}" aria-label="${A.S.saved.includes(t.id) ? 'Remove from Saved' : 'Save for later'}">${I(A.S.saved.includes(t.id) ? 'check' : 'plus', 2.2)}</button></div></div></div></div>
<div class="a-moods" data-keep="moods">${A.list.mood.map(([k, l]) => `<button data-act="mood:${k}" data-fk="m${k}" aria-pressed="${A.S.mood === k}">${l}</button>`).join('')}</div>
${h.rows.map(r => shelf(r, h.wild)).join('')}</main>`;
  },
  random: () => `<main>${head('Shuffle')}<div class="a-pad">${seg([['all', 'All'], ['movie', 'Movies'], ['tv', 'Shows']], A.S.type, 'type:')}</div><div class="a-grid" id="aGrid">${A.random().map((t, i) => post(t).replace('class="a-post"', `class="a-post" style="--i:${i}"`)).join('')}</div>
<button class="a-glass a-acc" data-act="reroll" data-fk="reroll">${I('shuffle', 2)}<span>Shuffle again</span></button></main>`,
  ask: () => {
    const r = A.ask(); let body;
    if (!r) body = `<h2 class="a-gh">Try one of these</h2><div class="a-group">${["Something light, we're both exhausted", 'Funny but clever, under 2 hours', 'A Korean show that will make me cry', 'Tense but not scary', 'A cosy cartoon for a rainy night'].map(x => `<button class="a-cell" data-act="say:${A.esc(x)}">${I('search', 2)}<span>${A.esc(x)}</span></button>`).join('')}</div><p class="a-foot">You can also type a title, including ones from before 2000.</p>`;
    else body = `${r.byName.length ? `<h2 class="a-gh">Titles</h2><div class="a-group">${r.byName.slice(0, 5).map(t => listRow(t, `${A.kind(t)}, ${t.year}`)).join('')}</div>` : ''}${r.tags.length ? `<p class="a-heard">Looking for ${A.esc(r.tags.join(', '))}</p>` : ''}
${r.picks.length ? `<button class="a-first" data-act="open:${r.picks[0].t.id}">${cover(r.picks[0].t)}<span><b>${A.esc(r.picks[0].t.title)}</b><small>${r.picks[0].t.year}, ${A.mins(r.picks[0].t)}</small><span>${A.esc(r.picks[0].t.blurb)}</span>${A.S.detail > 25 ? `<em>${A.esc(r.picks[0].why)}</em>` : ''}</span></button>` : ''}
${r.picks.length > 1 ? `<div class="a-group">${r.picks.slice(1).map(x => listRow(x.t, x.why)).join('')}</div>` : ''}${!r.picks.length && !r.byName.length ? `<div class="a-none"><h2>No matches for “${A.esc(A.S.asked)}”</h2><p>${r.known ? 'Try dropping one of the limits.' : 'Describe the mood, like “light and funny” or “something tense”.'}</p></div>` : ''}`;
    return `<main class="a-grouped">${head('Ask')}${body}</main>`;
  },
  title: () => {
    const t = A.get(A.S.title), s = A.score(t), d = A.S.detail, saved = A.S.saved.includes(t.id), hid = A.S.hidden.includes(t.id), old = t.year < 2000;
    return `<main class="a-title a-grouped"><div class="a-tart">${coverArt(t)}</div><header class="a-nav solid"><button class="a-round a-glass" data-act="back" aria-label="Back">${I('back', 2.3)}</button></header>
<div class="a-tcol"><div class="a-tcover">${cover(t)}</div><div class="a-tmain"><h1>${A.esc(t.title)}</h1><p class="a-meta">${t.genres.join(', ')}</p><p class="a-meta">${t.year}, ${A.kind(t)}, ${A.mins(t)}</p>
<button class="a-prom wide" data-act="log:${t.id}">Log as watched</button>
<div class="a-acts"><button data-act="save:${t.id}" data-fk="tsave"><i>${I(saved ? 'check' : 'plus', 2.1)}</i>${saved ? 'Saved' : 'Save'}</button><button data-act="hide:${t.id}" data-fk="thide"><i>${I('hide', 2)}</i>${hid ? 'Allow again' : 'Never show'}</button></div>
<p class="a-desc">${A.esc(t.about)}</p></div></div>
${d > 15 && !old ? `<h2 class="a-gh">For ${A.who() === 'both' ? 'you two' : A.NAMES[A.who()]}</h2><div class="a-group"><div class="a-kv"><span>Likely to enjoy</span><b>${A.model().n ? A.pct(s.like) + '%' : 'Needs a few ratings'}</b></div>${A.S.mood ? `<div class="a-kv"><span>Suits ${MOODS[A.S.mood].label.toLowerCase()}</span><b>${A.pct(s.fit)}%</b></div>` : ''}<div class="a-kv"><span>Why</span><b>${A.esc(A.reason(t))}</b></div>${d > 60 ? `<div class="a-kv"><span>Confidence</span><b>${s.sd > .22 ? 'Still learning' : s.sd > .15 ? 'Fair' : 'Good'}</b></div>` : ''}</div>` : ''}
<h2 class="a-gh">Where to watch</h2><div class="a-group"><div class="a-kv"><span>${A.esc(t.where)}</span><b>Australia</b></div></div><p class="a-foot">Listings from JustWatch.</p>
${d > 40 ? `<h2 class="a-gh">Details</h2><div class="a-group"><div class="a-kv"><span>Language</span><b>${t.lang}</b></div><div class="a-kv"><span>Feels</span><b>${A.topTones(t, 3).join(', ')}</b></div>${t.by.length ? `<div class="a-kv"><span>${t.type === 'tv' ? 'Created by' : 'Directed by'}</span><b>${A.esc(t.by.join(', '))}</b></div>` : ''}${t.cast.length ? `<div class="a-kv"><span>With</span><b>${A.esc(t.cast.slice(0, 4).join(', '))}</b></div>` : ''}</div>` : ''}
${shelf({ id: 'sim', title: 'More like this', items: A.similar(t) })}</main>`;
  },
  log: () => {
    const d = A.S.draft, t = A.get(d.title), ps = d.who === 'both' ? ['p1', 'p2'] : [d.who];
    const sl = (p, k, l) => `<div class="a-sl"><label for="r${p}${k}">${l}<output data-out="${p}.${k}">${(d.ratings[p] || { like: 60, fit: 60 })[k]}</output></label><input type="range" id="r${p}${k}" min="0" max="100" value="${(d.ratings[p] || { like: 60, fit: 60 })[k]}" data-rate="${p}.${k}" data-fk="r${p}${k}"></div>`;
    return `<div class="a-scrim"></div><main class="a-sheet a-grouped"><header class="a-shead"><button class="a-round a-glass" data-act="back" aria-label="Cancel">${I('x', 2.2)}</button><h1>${d.id ? 'Edit entry' : 'Log as watched'}</h1><button class="a-round a-go" data-act="done" aria-label="Save to diary">${I('check', 2.4)}</button></header>
<div class="a-logt">${cover(t, 'mini')}<b>${A.esc(t.title)}</b></div>
<h2 class="a-gh">Who watched</h2><div class="a-pad">${seg(['p1', 'p2', 'both'].map(w => [w, A.NAMES[w]]), d.who, 'set:who=')}</div>
${ps.map(p => `<h2 class="a-gh">${ps.length > 1 ? A.NAMES[p] : 'Your rating'}</h2><div class="a-group">${sl(p, 'like', 'Liked it')}${sl(p, 'fit', 'Suited the mood')}</div>`).join('')}
${t.seasons > 1 ? `<h2 class="a-gh">Season</h2>${chips(Array.from({ length: t.seasons }, (_, i) => [i + 1, i + 1]), d.season, 'set:season=')}` : ''}
<h2 class="a-gh">Mood before</h2>${chips(A.list.mood, d.moodBefore, 'set:moodBefore=')}<h2 class="a-gh">Mood after</h2>${chips(A.list.mood, d.moodAfter, 'set:moodAfter=')}
<h2 class="a-gh">Occasion</h2>${chips(A.list.occasion, d.occasion, 'set:occasion=')}<h2 class="a-gh">Where</h2>${chips(A.list.where, d.where, 'set:where=')}
<h2 class="a-gh">Date</h2><div class="a-group"><label class="a-kv"><span>Watched on</span><input type="date" id="logDate" data-date value="${d.date}"></label></div>
${d.id ? `<div class="a-group"><button class="a-cell red" data-act="del:${d.id}">Delete entry</button></div>` : ''}</main>`;
  },
  diary: () => {
    const D = A.S.diary.filter(e => A.who() === 'both' || e.who === 'both' || e.who === A.who()); const months = {};
    D.forEach(e => { const [y, m] = e.date.split('-'), k = new Date(y, m - 1).toLocaleDateString('en-AU', { month: 'long', year: 'numeric' }); (months[k] ||= []).push(e); });
    const nums = e => Object.entries(e.ratings).map(([p, r]) => `<span class="a-num"><b>${r.like}</b><small>${Object.keys(e.ratings).length > 1 ? A.initial(p) : 'liked'}</small></span>`).join('');
    return `<main class="a-grouped">${head('Diary')}${D.length ? Object.entries(months).map(([m, es]) => `<h2 class="a-gh">${m}</h2><div class="a-group">${es.map(e => { const t = A.get(e.title); return `<button class="a-lrow" data-act="edit:${e.id}">${cover(t, 'mini')}<span class="a-lt"><b>${A.esc(t.title)}${e.season ? `, season ${e.season}` : ''}</b><small>${A.niceDate(e.date)}, ${A.NAMES[e.who]}</small>${A.S.detail > 45 && (e.occasion || e.moodBefore) ? `<small>${[e.occasion, e.moodBefore && `${MOODS[e.moodBefore].label}${e.moodAfter ? ` to ${MOODS[e.moodAfter].label.toLowerCase()}` : ''}`].filter(Boolean).join(', ')}</small>` : ''}</span>${nums(e)}</button>`; }).join('')}</div>`).join('') : `<div class="a-none">${I('book', 1.4)}<h2>Nothing logged yet</h2><p>Open a title and choose Log as watched. Each entry teaches it what suits you.</p>${A.sync.on ? '' : '<button class="a-tint" data-act="sample">Fill with made-up entries</button>'}</div>`}</main>`;
  },
  settings: () => `<main class="a-grouped">${head('Settings', `<button class="a-round a-glass" data-act="back" aria-label="Back">${I('back', 2.3)}</button>`).replace('a-nav"', 'a-nav left"')}
${A.sync.offer ? account() : ''}<h2 class="a-gh">Who's watching</h2><div class="a-group">${['p1', 'p2', 'both'].map(w => `<button class="a-lrow slim" data-act="viewer:${w}" data-fk="v${w}">${face(w)}<span class="a-lt"><b>${A.NAMES[w]}</b></span>${A.who() === w ? `<i class="a-tick">${I('check', 2.4)}</i>` : ''}</button>`).join('')}</div>
<h2 class="a-gh">How much to show</h2><div class="a-group"><div class="a-sl det"><div class="a-ends"><span>Minimal</span><span>Everything</span></div><input type="range" aria-label="How much to show" min="0" max="100" value="${A.S.detail}" data-detail data-fk="detail"></div></div><p class="a-foot">At Minimal, Home shows a single pick.</p>
<h2 class="a-gh">Theme</h2><div class="a-group">${Object.values(A.THEMES).map(t => `<button class="a-lrow slim" data-act="theme:${t.id}"><span class="a-sw">${t.swatch}</span><span class="a-lt"><b>${t.name}</b><small>${t.line}</small></span>${A.S.theme === t.id ? `<i class="a-tick">${I('check', 2.4)}</i>` : ''}</button>`).join('')}</div>
<h2 class="a-gh">Your taste</h2><div class="a-group">${['p1', 'p2'].map(p => `<button class="a-cell" data-act="quickwho:${p}"><span>Rate titles as ${A.NAMES[p]}</span><b>${Object.values(A.S.quick[p]).filter(v => v != null).length} of 20</b><i class="a-chev">${I('right', 2.4)}</i></button>`).join('')}</div>
${A.sync.offer ? '' : account()}
<div class="a-group gap">${A.S.sample || A.sync.on ? '' : '<button class="a-cell blue" data-act="sample">Fill diary with made-up entries</button>'}<button class="a-cell red" data-act="reset">${A.resetText}</button>${A.sync.state === 'in' ? `<button class="a-cell red" data-act="deleteme">${A.sure('delete', 'Delete my account', 'Tap again, then confirm with Google')}</button>` : ''}</div>${A.sync.on ? '' : '<p class="a-foot">Until you sign in, everything is saved in this browser only.</p>'}
<h2 class="a-gh">Credits</h2><div class="a-group"><div class="a-credit">${A.credits.logo}<p>${A.credits.tmdb}</p></div></div><p class="a-foot">${A.credits.watch} ${A.credits.size}.</p></main>`,
  quick: () => {
    const q = A.quick();
    return `<main class="a-quick a-grouped"><header class="a-nav solid"><button class="a-round a-glass" data-act="back" aria-label="Close">${I('x', 2.2)}</button><span class="a-prog"><i style="width:${(q.rated || 0) * 5}%"></i></span><button class="a-round a-glass" data-act="unrate" aria-label="Undo last">${I('undo', 2)}</button></header>
${!q.p ? `<h1>Who's rating?</h1><div class="a-group">${['p1', 'p2'].map(p => `<button class="a-cell" data-act="quickwho:${p}"><span>${A.NAMES[p]}</span></button>`).join('')}</div>` : q.next ? `<div class="a-qc">${cover(q.next)}</div><h1>${A.esc(q.next.title)}</h1><p class="a-meta">${A.NAMES[q.p]}, ${q.left} to go</p><div class="a-qb">${[['0.05', 'Hated it'], ['0.35', 'Not for me'], ['0.7', 'Liked it'], ['1', 'Loved it']].map(([v, l]) => `<button data-act="rate:${v}" data-fk="q${v}">${l}</button>`).join('')}</div><button class="a-plain" data-act="rate:skip" data-fk="qskip">Haven't seen it</button>` : `<div class="a-none">${I('check', 1.6)}<h2>That's enough to start</h2><p>Picks for ${A.NAMES[q.p]} now use these ratings.</p><button class="a-tint" data-act="go:home">See your picks</button></div>`}</main>`;
  },
};
App.theme({
  id: 'apple', name: 'Glass', line: 'Apple-style, light and dark', transitions: true,
  swatch: '<svg viewBox="0 0 40 40"><rect width="40" height="40" rx="10" fill="#0088FF"/><rect x="6" y="24" width="20" height="9" rx="4.500" fill="#fff" opacity=".9"/><circle cx="31" cy="28.500" r="4.500" fill="#fff" opacity=".9"/></svg>',
  view(api) { A = api; const r = A.S.route, bare = ['who', 'quick', 'log'].includes(r); return `${bare ? '' : side()}<div class="a-body ${bare ? 'bare' : ''}">${r === 'log' ? '' : ''}${(V[r] || V.home)()}</div>${bare ? '' : bar()}`; },
  after(root, api, change) {
    const h = api.$('.a-large', root), n = api.$('.a-nav', root);
    if (this.io) this.io.disconnect(); if (h && n) { this.io = new IntersectionObserver(e => n.classList.toggle('stuck', !e[0].isIntersecting), { rootMargin: '-52px 0px 0px 0px' }); this.io.observe(h); }
    if (change === 'reroll') api.$('#aGrid', root)?.classList.add('deal');
    if (change === 'route' && api.S.route === 'ask' && matchMedia('(max-width:899px)').matches && !api.S.asked) api.$('#aAsk', root)?.focus({ preventScroll: true });
  },
});
}
