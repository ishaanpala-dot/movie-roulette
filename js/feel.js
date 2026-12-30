// The finer touches every theme shares: a look inside a title when the mouse rests on a poster (or a finger holds it), light that follows the mouse,
// a mouse cursor for each theme, and a small burst when something is saved. How much of it shows depends on the Minimal to Everything slider.
window.Feel = (() => {
const mouse = matchMedia('(hover:hover) and (pointer:fine)'), doc = document.documentElement; let A, root;
const rich = () => +doc.dataset.rich;

// Cursors: [drawing, x, y] for the usual one and for things you can press. The point that clicks is x, y.
const s = (fill, line, w = 2) => `fill="${fill}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const arrow = (f, l, w) => [`<path d="M5 3l19 11.500-8.500 1.800L11 24z" ${s(f, l, w)}/>`, 5, 3];
const hand = (f, l, more = '') => [`<path d="M12 2.500c1.700 0 2.600 1.200 2.600 2.800V14l1.200-.2c.2-1.300 3.200-1.400 3.600.2.900-1 3.300-.6 3.500.9 1.200-.7 3.100 0 3.100 1.800V22c0 4-2.600 7-7 7h-2.400c-2.800 0-4.500-1.200-6-3.500L6 19.500c-1-1.700.8-3.400 2.500-2.200l.9.700V5.300c0-1.600.9-2.800 2.600-2.800z" ${s(f, l, 1.800)}/>${more}`, 12, 3];
const ring = (r, f, l, w = 2, more = '') => [`<circle cx="16" cy="16" r="${r}" ${s(f, l, w)}/>${more}`, 16, 16];
const cross = (l, h, more = '') => [`<path d="M16 3v10M16 19v10M3 16h10M19 16h10" fill="none" stroke="${h}" stroke-width="4"/><path d="M16 3v10M16 19v10M3 16h10M19 16h10" fill="none" stroke="${l}" stroke-width="1.500"/>${more}`, 16, 16];
const pix = (rows, a, b, x = 0) => [`<g shape-rendering="crispEdges">${rows.map((r, y) => [...r].map((c, i) => c === '.' ? '' : `<path d="M${i * 2} ${y * 2}h2v2h-2z" fill="${c === 'x' ? a : b}"/>`).join('')).join('')}</g>`, x, 0];
const PA = ['x', 'xx', 'xox', 'xoox', 'xooox', 'xoooox', 'xooooox', 'xoooooox', 'xoooxxxx', 'xoxoox', 'xx.xoox', 'x...xoox', '.....xx'], PH = ['....xx', '...xoox', '...xoox', '...xoox', '...xooxxx', '...xooxooxx', 'xx.xooxooxox', 'xooxooooooox', '.xoooooooooox', '..xooooooooox', '..xoooooooox', '...xooooooox', '...xxxxxxxxx'];
const lens = (l, g, h) => [`<path d="M20 20l8 8" stroke="${h}" stroke-width="7" stroke-linecap="round"/><path d="M20 20l8 8" stroke="${l}" stroke-width="4" stroke-linecap="round"/><circle cx="13" cy="13" r="9" fill="${g}" stroke="${h}" stroke-width="5"/><circle cx="13" cy="13" r="9" fill="none" stroke="${l}" stroke-width="2.500"/>`, 13, 13];
const CURSOR = {
  apple: [ring(8, 'rgb(120 120 128/.5)', 'rgb(255 255 255/.7)', 1), ring(13, 'rgb(120 120 128/.28)', 'rgb(255 255 255/.85)', 1.500)],
  mac: [arrow('#000', '#fff', 1.800), hand('#fff', '#000')],
  videoshop: [arrow('#FFD22E', '#1B1B1B', 2.500), [`<path d="M4 4l5 14L19 28l8-8L17 10z" ${s('#FFF7C9', '#1B1B1B', 2)}/><path d="M4 4l5.500 5.500" stroke="#1B1B1B" stroke-width="2.500"/><path d="M13 17l7 7M17 13l7 7" stroke="#D8232A" stroke-width="2"/>`, 4, 4]],
  guide: [arrow('#FFD541', '#0A1A3C', 2.200), hand('#FFD541', '#0A1A3C')],
  streamer: [ring(5, '#fff', '#16191D', 2), ring(11, 'rgb(255 255 255/.25)', '#fff', 3, '<circle cx="16" cy="16" r="13" fill="none" stroke="#16191D" stroke-width="1"/>')],
  magazine: [cross('#1430B8', '#fff'), lens('#1430B8', 'rgb(255 255 255/.35)', '#fff')],
  gallery: [ring(4, '#D3221C', '#fff', 2), ring(11, 'rgb(255 255 255/.12)', '#fff', 3.500, '<circle cx="16" cy="16" r="11" fill="none" stroke="#111" stroke-width="1.500"/><circle cx="16" cy="16" r="3" fill="#D3221C"/>')],
  retro: [pix(PA, '#fff', '#000'), pix(PH, '#000', '#fff', 8)],
  fort: [[`<g transform="rotate(-45 16 16)"><path d="M10 2h12l-2 8h-8z" ${s('#FFE27A', '#3B2A1E')}/><path d="M12 10h8v18a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z" ${s('#E2574C', '#3B2A1E')}/><path d="M16 16v4" stroke="#FFF" stroke-width="3" stroke-linecap="round"/></g>`, 6, 6], hand('#F4B942', '#3B2A1E')],
  pastel: [arrow('#F6C6D3', '#7C2B46'), [`<circle cx="9" cy="9" r="6" ${s('#F2C94C', '#7C2B46')}/><circle cx="9" cy="9" r="2" fill="#7C2B46"/><path d="M13.500 13.500L27 27M22 22l4-3M18 18l3-3" fill="none" stroke="#7C2B46" stroke-width="5" stroke-linecap="round"/><path d="M13.500 13.500L27 27M22 22l4-3M18 18l3-3" fill="none" stroke="#F2C94C" stroke-width="2.500" stroke-linecap="round"/>`, 9, 9]],
  noir: [arrow('#111', '#fff'), lens('#111', 'rgb(255 255 255/.25)', '#fff')],
  drivein: [arrow('#FBF3DC', '#B3261C', 2.200), hand('#FBF3DC', '#B3261C')],
  palace: [arrow('#E2B04A', '#3A1206'), hand('#FFFDF6', '#6B4A12', '<path d="M12 29.500h11" stroke="#E2B04A" stroke-width="3.500"/>')],
  bar: [arrow('#FFFDF5', '#5E331C'), [`<path d="M4 4L25 25" stroke="#5E331C" stroke-width="5" stroke-linecap="round"/><path d="M4 4L25 25" stroke="#D3A046" stroke-width="2.500" stroke-linecap="round"/><circle cx="15" cy="15" r="6.500" ${s('#8DA83F', '#2B1A12')}/><circle cx="17.500" cy="17.500" r="2.200" fill="#D0402A"/>`, 4, 4]],
  tokyo: [arrow('#D8322A', '#fff'), [`<path d="M8 30V15c0-6 4-10 9-10s9 4 9 10v15z" ${s('#fff', '#2A2A2A')}/><path d="M13 6v6M17 5v7M21 6v6" stroke="#2A2A2A" stroke-width="1.800"/><ellipse cx="17" cy="19" rx="4.500" ry="3.500" fill="#F08A9B"/><path d="M8 26h18" stroke="#D8322A" stroke-width="4"/>`, 17, 5]],
  supercar: [arrow('#FFD400', '#111'), [`<circle cx="16" cy="16" r="12" fill="none" stroke="#fff" stroke-width="6"/><circle cx="16" cy="16" r="12" fill="none" stroke="#111" stroke-width="3.500"/><path d="M4.500 15h23M16 17v10" stroke="#111" stroke-width="3"/><circle cx="16" cy="16" r="4" ${s('#FFD400', '#111', 1.500)}/>`, 16, 16]],
  precision: [cross('#1D2226', '#fff'), cross('#C8400A', '#fff', '<circle cx="16" cy="16" r="7" fill="none" stroke="#fff" stroke-width="4"/><circle cx="16" cy="16" r="7" fill="none" stroke="#C8400A" stroke-width="1.800"/>')],
  street: [arrow('#1C2226', '#FF4B33'), hand('#1C2226', '#FF4B33')],
  squash: [[`<circle cx="12" cy="12" r="7" ${s('#1E2326', '#fff', 1.500)}/><circle cx="10" cy="10" r="1.700" fill="#FFD400"/><circle cx="14" cy="11" r="1.700" fill="#FFD400"/>`, 12, 12], [`<path d="M19 19l9 9" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M19 19l9 9" stroke="#111" stroke-width="4.500" stroke-linecap="round"/><ellipse cx="12.500" cy="12.500" rx="10" ry="8" transform="rotate(45 12.500 12.500)" fill="rgb(255 255 255/.4)" stroke="#D2232A" stroke-width="2.500"/><path d="M7 9l9 9M10 6l9 9M6 15l9-9M9 18l9-9" stroke="#fff" stroke-width="1"/>`, 12, 12]],
  scoreboard: [arrow('#FFD23F', '#0C3A28'), hand('#FFD23F', '#0C3A28', '<path d="M17 20v5" stroke="#0C3A28" stroke-width="2.500"/>')],
  arcade: [pix(PA, '#000', '#FFD93B'), pix(PH, '#000', '#fff', 8)],
  quest: [[`<g ${s('#E9EDF2', '#1D1A16', 1.500)}><path d="M3 3l4 1 14 14-3 3L4 7z"/><path d="M14 23l9-9 2 2-9 9z" fill="#D3A021"/><path d="M21 21l6 6" stroke-width="5"/></g><circle cx="28" cy="28" r="2.500" fill="#A3201D"/>`, 3, 3], [`<path d="M3 3c0 0 0 0 0 0" /><g ${s('#FFF3C4', '#8A5A00', 1.500)}><path d="M3 3l4 1 14 14-3 3L4 7z"/><path d="M14 23l9-9 2 2-9 9z" fill="#D3A021"/><path d="M21 21l6 6" stroke-width="5"/></g><path d="M12 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM3 14l.800 2 2 .800-2 .800-.800 2-.800-2-2-.800 2-.800z" fill="#FFD23F" stroke="#8A5A00" stroke-width=".7"/>`, 3, 3]],
  christmas: [arrow('#C3252B', '#fff'), [`<path d="M8 22V10c0-4 3-7 7-7s7 3 7 7v3c3-2 6 0 5 3-1 4-3 5-5 7z" ${s('#C3252B', '#fff')}/><path d="M6 22h18v6H6z" ${s('#fff', '#8E1519', 1.500)}/>`, 14, 3]],
  halloween: [arrow('#17130F', '#F08A1D'), hand('#FFF3C9', '#17130F', '<path d="M12 9v0M12 13v0M17 18v0M21 19v0" stroke="#17130F" stroke-width="2"/>')],
  diwali: [[`<path d="M11 11l16 17" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M11 11l16 17" stroke="#7A2AA0" stroke-width="2.500" stroke-linecap="round"/><path d="M8 1l1.500 5L14 4l-2 4.500L17 10l-5 1.500L14 16l-4.500-2L8 19l-1.500-5L2 16l2-4.500L-1 10l5-1.500L2 4l4.500 2z" ${s('#FFC93C', '#B8480A', 1)}/>`, 8, 10], [`<path d="M16 2c5 7 7 11 7 15a7 7 0 0 1-14 0c0-4 2-8 7-15z" ${s('#FF9A1F', '#8E1450', 1.500)}/><path d="M16 10c3 4 3.500 6 3.500 8a3.500 3.500 0 0 1-7 0c0-2 .500-4 3.500-8z" fill="#FFF1A8"/><path d="M5 24c7 3 15 3 22 0-1 5-5 7-11 7S6 29 5 24z" ${s('#B4531F', '#fff', 1)}/>`, 16, 3]],
  lunar: [[`<path d="M3 3c5 1 9 4 10 8l-3 3C6 12 4 8 3 3z" ${s('#241714', '#fff', 1.200)}/><path d="M10 14l3-3 3 3-3 3z" ${s('#F3C64B', '#fff', 1)}/><path d="M14.500 15.500L27 28" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M14.500 15.500L27 28" stroke="#B90F17" stroke-width="3.500" stroke-linecap="round"/>`, 3, 3], [`<path d="M9 8h14l3 5v9l-3 4H9l-3-4v-9z" ${s('#D3222A', '#F3C64B', 1.800)}/><path d="M12 8v18M16 8v18M20 8v18" stroke="#F3C64B" stroke-width="1"/><path d="M11 5h10v3H11zM11 26h10v2H11z" fill="#F3C64B"/><path d="M16 2v3M16 28v4" stroke="#F3C64B" stroke-width="2"/>`, 16, 3]],
};
const url = ([art, x, y], back) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${art}</svg>`)}") ${x} ${y},${back}`;
let worn = ''; const sheet = document.head.appendChild(document.createElement('style'));
const wear = id => { if (worn === id) return; worn = id; const c = CURSOR[id]; sheet.textContent = !c ? '' : `@media (hover:hover) and (pointer:fine){html:not([data-rich="0"]) body{cursor:${url(c[0], 'auto')}}html:not([data-rich="0"]) :is(button:not(:disabled),a[href],summary,label,input[type=range],input[type=date]){cursor:${url(c[1], 'pointer')}}html:not([data-rich="0"]) [data-grip]{cursor:inherit}}`; };

// Bursts: [shape in a 12 by 12 box, colours, which way they go]
const star = '<path d="M6 0l1.500 4.500L12 6 7.500 7.500 6 12 4.500 7.500 0 6l4.500-1.500z"/>', dot = '<circle cx="6" cy="6" r="4"/>', sq = '<path d="M1 1h10v10H1z"/>', flake = '<path d="M6 0v12M0 6h12M2 2l8 8M10 2l-8 8" fill="none" stroke-width="1.500"/>', bar = '<path d="M4 0h4v12H4z"/>', petal = '<path d="M6 0c4 4 4 8 0 12C2 8 2 4 6 0z"/>', bat = '<path d="M0 4c2-1 3 0 4 1 0-1 1-2 2-2s2 1 2 2c1-1 2-2 4-1-1 1-1 3-2 4-1-1-2 0-2 1L6 8 4 9c0-1-1-2-2-1-1-1-1-3-2-4z"/>';
const BURST = { apple: [dot, ['#0088FF', '#FF9500', '#34C759'], 'out'], mac: [dot, ['#FF5F57', '#FEBC2E', '#28C840'], 'out'], guide: [sq, ['#E33B3B', '#2FA652', '#F2C21A', '#3B78F0'], 'out'], windows: [sq, ['#005FB8', '#60CDFF'], 'out'], videoshop: [star, ['#FFD22E', '#D8232A'], 'out'], streamer: [bar, ['#fff', '#8FA3AE'], 'out'], magazine: [sq, ['#1430B8', '#E8452C'], 'fall'], gallery: [dot, ['#D3221C'], 'out'], retro: [sq, ['#000', '#fff'], 'step'], fort: [star, ['#FFE27A', '#F4B942'], 'up'], pastel: [petal, ['#E48BA3', '#F2C94C', '#fff'], 'fall'], noir: [bar, ['#fff', '#999'], 'out'], drivein: [star, ['#FFC65A', '#fff'], 'up'], palace: [star, ['#E2B04A', '#FFF1C9'], 'fall'], tokyo: [petal, ['#F7B6C2', '#fff'], 'fall'], supercar: [bar, ['#FFD400', '#C4111C'], 'out'], precision: [bar, ['#C8400A', '#59636B'], 'out'], street: [bar, ['#FF4B33', '#FFB020'], 'out'], squash: [dot, ['#1E2326', '#FFD400'], 'fall'], scoreboard: [dot, ['#FFD23F', '#FFF3C4'], 'up'], arcade: [sq, ['#FFD93B', '#FF6B6B', '#4DD8FF'], 'step'], quest: [star, ['#D3A021', '#FFF3C4'], 'up'], christmas: [flake, ['#fff', '#9CC4D6'], 'fall'], halloween: [bat, ['#17130F', '#6B3FA0'], 'up'], diwali: [petal, ['#D81E6B', '#F39A12', '#0F8A8E', '#5D8A1E'], 'out'], lunar: [sq, ['#D3222A', '#F3C64B'], 'fall'], bar: [dot, ['#F0793A', '#FFE9C9', '#fff'], 'up'] };
function burst(x, y) {
  const b = BURST[A.S.theme]; if (!b || A.calm() || !rich()) return; const [shape, col, way] = b, n = 10;
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'), a = i / n * 6.283 + Math.random() * .5, d = 34 + Math.random() * 34, c = col[i % col.length], dx = Math.cos(a) * d, dy = Math.sin(a) * d + (way === 'up' ? -46 : way === 'fall' ? -18 : 0);
    e.className = 'feel-bit'; e.style.cssText = `left:${x - 6}px;top:${y - 6}px`; e.innerHTML = `<svg viewBox="0 0 12 12" fill="${c}" stroke="${shape === flake ? c : 'none'}">${shape}</svg>`; document.body.append(e);
    e.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(${way === 'out' ? a * 57 + 90 : dx * 3}deg)`, opacity: 1, offset: way === 'fall' ? .4 : .65 }, { transform: `translate(${dx * 1.200}px,${dy + (way === 'fall' ? 90 : way === 'up' ? -30 : 8)}px) rotate(${dx * 6}deg) scale(.5)`, opacity: 0 }], { duration: way === 'fall' ? 950 : 560, easing: way === 'step' ? 'steps(6)' : 'cubic-bezier(.1,.7,.3,1)' }).finished.then(() => e.remove(), () => e.remove());
  }
}

// A look inside: rest the mouse on a poster, or hold a finger on it.
const box = document.createElement('div'); box.id = 'peek'; box.setAttribute('aria-hidden', 'true'); document.body.append(box); // everything here is also on the title's own page, so it's kept from screen readers and the Tab key
let on = null, wait = 0, leave = 0, held = false, still = true; // still: the page changed under a mouse that hasn't moved since
const poster = e => { const b = e.target.closest?.('#app [data-act^="open:"]'); if (!b || b.closest('[data-hero],.spot,.no-peek')) return null; const c = b.querySelector('.cover'); return c && c.offsetWidth > 60 && c.offsetWidth < 300 ? b : null; };
const fill = t => { const e = A.esc, n = A.model().n ? A.pct(A.score(t).like) : null, k = (a, l, i, p) => `<button tabindex="-1" data-act="${a}" ${p == null ? '' : `aria-pressed="${p}"`}>${icon(i, 2.200)}<span>${l}</span></button>`, p = palette(t);
  box.style.setProperty('--g', p[0]); box.dataset.id = t.id;
  Motion.update(box, `<button tabindex="-1" class="pk-pic" data-peekopen>${t.wide ? `<img src="https://image.tmdb.org/t/p/w780/${t.wide}.jpg" alt="">` : coverArt(t)}</button><div class="pk-in"><b>${e(t.title)}</b><p class="pk-meta">${t.year}, ${A.mins(t)}, ${e(t.lang)}</p><p>${e(A.reason(t))}${n == null ? '' : `. ${n}% likely to enjoy it`}</p><p class="pk-meta">${e(t.where)}</p><div class="pk-acts">${k(`save:${t.id}`, A.isSaved(t) ? 'Saved' : 'Save', A.isSaved(t) ? 'check' : 'plus', A.isSaved(t))}${k(`log:${t.id}`, 'Log', 'pencil')}${k(`hide:${t.id}`, 'Never show', 'hide')}</div></div>`); };
const hide = () => { clearTimeout(wait); clearTimeout(leave); if (on) { on.removeAttribute('data-peeked'); on = null; } box.className = ''; };
async function show(b, sheet) {
  const t = A.get(b.dataset.act.slice(5)); if (!t || t.gone || root.classList.contains('spinning')) return;
  if (!t.a) await Promise.race([Catalogue.more(t), new Promise(r => setTimeout(r, 500))]); if (!b.isConnected || (!sheet && !b.matches(':hover'))) return;
  hide(); on = b; b.dataset.peeked = ''; fill(t); box.className = sheet ? 'on sheet' : 'on'; if (sheet) { box.style.left = box.style.top = ''; return; }
  const r = (b.querySelector('.cover') || b).getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, right = r.right + 12 + w < innerWidth - 8, x = right ? r.right + 12 : Math.max(8, r.left - 12 - w), y = Math.max(8, Math.min(innerHeight - h - 8, r.top + r.height / 2 - h * .42));
  box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.setProperty('--from', right ? '0%' : '100%');
}
let raf = 0, last;
const track = e => { last = e; raf ||= requestAnimationFrame(() => { raf = 0; const { clientX: x, clientY: y, target } = last; doc.style.setProperty('--mx', x + 'px'); doc.style.setProperty('--my', y + 'px'); const b = target.closest?.('#app [data-act^="open:"]'); if (b) { const r = b.getBoundingClientRect(); b.style.setProperty('--px', ((x - r.left) / r.width * 2 - 1).toFixed(2)); b.style.setProperty('--py', ((y - r.top) / r.height * 2 - 1).toFixed(2)); } }); };

function start(api, el) {
  A = api; root = el;
  addEventListener('pointermove', e => { if (e.movementX || e.movementY) { const was = still; still = false; if (was && e.pointerType === 'mouse' && mouse.matches && rich()) { const b = poster(e); clearTimeout(wait); if (b) wait = setTimeout(() => show(b), 620); } } if (e.pointerType === 'mouse' && rich() && !A.calm()) track(e); }, { passive: true });
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse' || !mouse.matches || !rich()) return; if (box.contains(e.target)) { clearTimeout(leave); return; }
    const b = poster(e); if (b === on && b) { clearTimeout(leave); return; } clearTimeout(wait); if (b && !still) wait = setTimeout(() => show(b), on ? 260 : 620); if (on) { clearTimeout(leave); leave = setTimeout(hide, 240); }
    const f = e.target.closest?.('[data-act^="spot:"]'); if (f && f.getAttribute('aria-pressed') !== 'true') wait = setTimeout(() => f.isConnected && f.matches(':hover') && f.click(), 260);
  });
  document.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && !e.relatedTarget) { clearTimeout(wait); if (on) leave = setTimeout(hide, 240); } });
  // Holding a finger on a poster opens the same thing as a sheet
  let at = null; const drop = () => { clearTimeout(wait); at = null; };
  document.addEventListener('touchstart', e => { held = false; if (box.className && !box.contains(e.target)) { hide(); } const b = rich() && e.touches.length === 1 && poster(e); if (!b) return; at = [e.touches[0].clientX, e.touches[0].clientY]; wait = setTimeout(() => { held = true; navigator.vibrate?.(8); show(b, true); }, 460); }, { passive: true });
  document.addEventListener('touchmove', e => { if (at && Math.hypot(e.touches[0].clientX - at[0], e.touches[0].clientY - at[1]) > 9) drop(); }, { passive: true }); document.addEventListener('touchend', drop); document.addEventListener('touchcancel', drop);
  document.addEventListener('contextmenu', e => { if (held || (at && poster(e))) e.preventDefault(); });
  document.addEventListener('click', e => {
    if (held && !box.contains(e.target)) { held = false; e.preventDefault(); e.stopPropagation(); return; }
    if (e.target.closest('[data-peekopen]')) { const b = on, id = box.dataset.id; hide(); b?.isConnected ? b.click() : A.go('title', id); return; }
    const b = e.target.closest('[data-act^="save:"]'), id = b?.dataset.act.slice(5); if (b && !A.S.saved.includes(id)) { const r = b.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2); }
    if (box.contains(e.target)) { const act = e.target.closest('[data-act]')?.dataset.act || ''; if (act.startsWith('save:')) setTimeout(() => on && fill(A.get(id))); else if (act) hide(); } else if (!e.target.closest('.add')) hide();
  }, true);
  addEventListener('scroll', e => { if (on && !box.classList.contains('sheet')) hide(); }, { passive: true, capture: true }); addEventListener('keydown', e => { if (e.key === 'Escape' && on) { hide(); e.stopPropagation(); } }, true);
}
return { start, wear, hide: () => { hide(); still = true; }, burst };
})();
