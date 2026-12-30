// Shared movement: updating the page in place, posters that fly, and the roulette spin. Each theme sets its own style.
window.Motion = (() => {
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const key = e => e.nodeType === 1 ? e.id || e.dataset.key || e.dataset.win || e.dataset.fk || e.dataset.act || e.dataset.keep || '' : '';

// Changes only what's different, so a playing trailer, a slider being dragged or a loaded poster stays put.
function sync(a, b) {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  if (a instanceof SVGElement && a.isEqualNode(b)) return; // a drawing that hasn't changed needn't be gone through
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && !(a.tagName === 'DETAILS' && name === 'open')) a.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value && !(a.tagName === 'DETAILS' && name === 'open')) a.setAttribute(name, value);
  if (a.tagName === 'INPUT') { if (a.value !== b.value) a.value = b.value; return; }
  if (!('live' in b.dataset)) children(a, b); // a live part, like the trailer, looks after its own insides
}
function children(a, b) {
  const byKey = new Map(), plain = []; [...a.childNodes].forEach(n => { const k = key(n); if (!k) plain.push(n); else byKey.has(k) ? byKey.get(k).push(n) : byKey.set(k, [n]); });
  const want = [...b.childNodes].map(n => {
    const k = key(n); let o; if (k) { const l = byKey.get(k); if (l && l[0] && l[0].nodeName === n.nodeName) o = l.shift(); } else { const i = plain.findIndex(x => x.nodeName === n.nodeName); if (i >= 0) o = plain.splice(i, 1)[0]; }
    if (o && o.nodeName === 'IMG' && o.getAttribute('src') !== n.getAttribute('src')) { plain.push(o); o = null; }
    return [o, n];
  });
  const stay = new Set(want.map(x => x[0]).filter(Boolean)); [...a.childNodes].forEach(n => stay.has(n) || n.remove());
  let at = a.firstChild; want.forEach(([o, n]) => { if (!o) a.insertBefore(n, at); else { if (o === at) at = at.nextSibling; else a.insertBefore(o, at); sync(o, n); } });
}
const update = (root, html) => { const t = document.createElement('template'); t.innerHTML = html; children(root, t.content); };

// The poster that belongs to a button: inside it, or beside it on the same card.
const coverNear = (e, root) => { for (let p = e; p && p !== root; p = p.parentElement) { const c = p.matches('.cover') ? p : p.querySelector('.cover'); if (c) return c; } return null; };
const onScreen = e => { if (!e) return false; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return r.width > 0 && x > 0 && x < innerWidth && y > 0 && y < innerHeight; };

// A copy of a poster that floats above everything, for flights and throws.
function ghost(c) {
  const r = c.getBoundingClientRect(), g = c.cloneNode(true), s = getComputedStyle(c); g.className = c.className + ' flying';
  Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: s.borderRadius, viewTransitionName: 'none' }); g.setAttribute('aria-hidden', 'true'); document.body.append(g); return [g, r];
}
const run = (e, frames, opts) => { const a = e.animate(frames, opts); return a.finished.then(() => {}, () => {}); };
async function fly(c, th) {
  const to = [...document.querySelectorAll('[data-wl]')].find(onScreen); if (!c || !to || calm() || !onScreen(c) || !th.fly) return;
  const [g, r] = ghost(c), t = to.getBoundingClientRect(), x = t.left + t.width / 2 - r.left - r.width / 2, y = t.top + t.height / 2 - r.top - r.height / 2, f = th.fly(x, y, Math.min(1, 26 / r.width));
  await run(g, f.frames, f.opts); g.remove(); if (th.land && to.isConnected) run(to, th.land, { duration: 360, easing: 'ease-out' });
}
const toss = (c, th, v) => { if (!c || calm() || !th.toss) return; const [g] = ghost(c), f = th.toss(v); run(g, f.frames, f.opts).then(() => g.remove()); };

// Roulette: the light runs over the posters, slows down and stops on one. Any tap stops it.
let spinning = 0;
async function spin(root, land) {
  const all = [...root.querySelectorAll('[data-spin]')]; if (!all.length) return; const mine = ++spinning, win = all[Math.floor(Math.random() * all.length)];
  if (calm() || all.length < 2) return land(win);
  const seen = all.filter(onScreen), ring = seen.length > 1 ? seen : all.slice(0, 12), end = ring.includes(win) ? ring.indexOf(win) : 0, laps = Math.max(1, Math.round(16 / ring.length)), steps = laps * ring.length + end;
  const stop = () => { spinning++; clear(); }, clear = () => { removeEventListener('pointerdown', stop, true); removeEventListener('keydown', stop, true); root.classList.remove('spinning'); all.forEach(e => e.classList.remove('lit', 'won')); };
  root.classList.add('spinning'); setTimeout(() => { if (mine === spinning) { addEventListener('pointerdown', stop, true); addEventListener('keydown', stop, true); } }, 60);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i <= steps; i++) { ring.forEach((e, k) => e.classList.toggle('lit', k === i % ring.length)); const left = steps - i; await wait(left > 9 ? 55 : 55 + (10 - left) ** 2 * 3.1); if (mine !== spinning) return; }
  ring.forEach(e => e.classList.remove('lit')); if (!onScreen(win)) { win.scrollIntoView({ block: 'center', behavior: 'smooth' }); await wait(420); if (mine !== spinning) return; }
  win.classList.add('won'); await wait(850); if (mine !== spinning) return; clear(); land(win);
}
return { calm, update, coverNear, onScreen, fly, toss, spin, run, cancel: () => { spinning++; } };
})();
