// Sign-in, linked accounts, and keeping every device in step through one Firestore record per profile.
// Each Google account starts its own profile (homes/<its id>). A one-time code lets another account open the same one.
// The config below is meant to be public. firestore.rules is what keeps the data private.
// Shared: names, quick-start ratings, diary, saved and hidden titles, and the streaming services they have. Theme, detail and the rest stay on each device.
window.Sync = (() => {
const CONFIG = { apiKey: 'AIzaSyC8ExC0_i6jEUA6ikQBLjg-vOqdX4o3qXI', authDomain: 'movie-roulette-database.firebaseapp.com', projectId: 'movie-roulette-database', storageBucket: 'movie-roulette-database.firebasestorage.app', messagingSenderId: '30544853489', appId: '1:30544853489:web:93eb606965276663e76c50' };
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
const BASE = 'picker.base'; // the last version the server confirmed, so changes made offline can be told apart and sent later
const MINE = 'picker.mine'; // what this browser held before signing in, put back on signing out
const OFFER = 'picker.offer'; // things from before that the profile may not have, until they are added or left out
const keep = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const kept = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

let host, fb = null, loading = null, user = null, state = 'out', problem = '', leaving = false, timer;
let home = '', members = {}, stopAccount = null, stopHome = null, creating = false, code = null, codeTimer, busy = false;
let base = kept(BASE), view = null; // view: what this device last sent or received

// The shared data as one flat list of small values, so two devices changing different things never overwrite each other.
const flat = (s, was = {}) => {
  const o = {}, now = Date.now();
  ['p1', 'p2'].forEach(p => { if (s.names[p]) o[`names/${p}`] = s.names[p]; Object.entries(s.quick[p]).forEach(([id, v]) => o[`quick/${p}/${id}`] = v); });
  s.diary.forEach(e => o[`diary/${e.id}`] = JSON.stringify(e));
  s.saved.forEach((id, i) => o[`saved/${id}`] = was[`saved/${id}`] ?? now - i); // when it was saved, which keeps the order
  s.hidden.forEach(id => o[`hidden/${id}`] = was[`hidden/${id}`] ?? 1); (s.services || []).forEach(n => o[`services/${n}`] = 1);
  return o;
};
const unflat = (o, now) => {
  const s = { names: {}, quick: { p1: {}, p2: {} }, diary: [], saved: [], hidden: [], services: [] };
  ['p1', 'p2'].forEach(p => Object.keys(now.quick[p]).forEach(id => { const k = `quick/${p}/${id}`; if (k in o) s.quick[p][id] = o[k]; })); // keep the order rated in, for undo
  Object.entries(o).forEach(([k, v]) => { const [kind, a, b] = k.split('/'); if (kind === 'names') s.names[a] = v; else if (kind === 'quick') s.quick[a][b] = v; else if (kind === 'diary') { try { s.diary.push(JSON.parse(v)); } catch {} } else if (s[kind]) s[kind].push(a); });
  s.diary.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)); s.saved.sort((a, b) => o[`saved/${b}`] - o[`saved/${a}`]);
  return s;
};
// Linked accounts can write to the profile, so anything that isn't exactly what the app would have saved is ignored.
const TITLE = /^[mt]\d+$/, SHOP = /^[A-Za-z0-9][\w +'.!-]{0,39}$/, WHO = ['p1', 'p2', 'both'], num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
const entryOk = (id, v) => { try {
  const e = JSON.parse(v), keys = Object.keys(e.ratings);
  return /^d\d+$/.test(id) && e.id === id && TITLE.test(e.title) && WHO.includes(e.who) && /^\d{4}-\d\d-\d\d$/.test(e.date) && num(e.season || 0, 0, 999) && [e.moodBefore, e.moodAfter].every(m => !m || Object.hasOwn(MOODS, m))
    && [e.occasion, e.where].every(x => !x || typeof x === 'string') && keys.length && keys.every(p => (p === 'p1' || p === 'p2') && num(e.ratings[p].like, 0, 100) && num(e.ratings[p].fit, 0, 100)) && (e.who === 'both' ? keys.length === 2 : keys[0] === e.who) && !/[<>&]|\\"/.test(JSON.stringify(e));
} catch { return false; } };
const good = (path, v) => { const [kind, a, b, more] = path.split('/'); if (more !== undefined) return false;
  if (kind === 'names') return (a === 'p1' || a === 'p2') && b === undefined && typeof v === 'string' && v.length <= 40;
  if (kind === 'quick') return (a === 'p1' || a === 'p2') && TITLE.test(b) && (v === null || num(v, 0, 1));
  if (kind === 'services') return b === undefined && SHOP.test(a) && v === 1;
  return b === undefined && (kind === 'diary' ? entryOk(a, v) : TITLE.test(a) && typeof v === 'number');
};
const fromDoc = d => { const o = {}, walk = (x, path) => Object.entries(x).forEach(([k, v]) => { if (v && typeof v === 'object') walk(v, `${path}${k}/`); else if (good(path + k, v)) o[path + k] = v; }); ['names', 'quick', 'diary', 'saved', 'hidden', 'services'].forEach(k => d[k] && walk(d[k], k + '/')); return o; };
const GONE = Symbol('gone');
const diff = (a, b) => { const d = {}; for (const k in b) if (a[k] !== b[k]) d[k] = b[k]; for (const k in a) if (!(k in b)) d[k] = GONE; return d; };
const apply = (o, d) => { const r = { ...o }; Object.entries(d).forEach(([k, v]) => v === GONE ? delete r[k] : r[k] = v); return r; };
const some = d => { for (const k in d) return true; return false; };

const send = d => {
  const doc = {}; Object.entries(d).forEach(([k, v]) => { const path = k.split('/'), last = path.pop(); path.reduce((o, p) => o[p] ||= {}, doc)[last] = v === GONE ? fb.deleteField() : v; });
  fb.setDoc(ref(), doc, { merge: true }).catch(e => { console.warn('Not saved to the account', e.code); host.toast("That change didn't reach your account"); });
};
const ref = (id = home) => fb.doc(fb.db, 'homes', id), account = () => fb.doc(fb.db, 'accounts', user.uid), ticket = c => fb.doc(fb.db, 'codes', c);
const flush = () => { clearTimeout(timer); if (!view || state !== 'in') return false; const now = flat(host.read(), view), d = diff(view, now); if (!some(d)) return false; view = now; send(d); return true; };

function load() {
  return loading ||= Promise.all(['app', 'auth', 'firestore'].map(x => import(`${SDK}${x}.js`))).then(([a, b, c]) => {
    const app = a.initializeApp(CONFIG); fb = { ...b, ...c, auth: b.getAuth(app), db: c.getFirestore(app) };
    fb.onAuthStateChanged(fb.auth, u => u ? attach(u) : detach());
  }).catch(e => { loading = null; throw e; });
}
const CLOSED = "Couldn't open that account. New sign-ups may be closed right now.";
const lost = e => { closeAll(); if (e.code === 'permission-denied') { problem = CLOSED; fb.signOut(fb.auth); } else { state = 'again'; problem = 'Syncing stopped. Sign in again to carry on.'; } host.draw(); };
const closeHome = () => { if (stopHome) stopHome(); stopHome = null; view = null; home = ''; members = {}; creating = false; dropCode(); };
const closeAll = () => { closeHome(); if (stopAccount) stopAccount(); stopAccount = null; };
const dropCode = () => { clearTimeout(codeTimer); if (code && user) fb.deleteDoc(ticket(code)).catch(() => {}); code = null; };

function attach(u) {
  closeAll(); user = u; state = 'loading'; problem = ''; host.draw();
  stopAccount = fb.onSnapshot(account(), { includeMetadataChanges: true }, snap => {
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return; // wait until the server agrees
    const to = (snap.exists() && snap.data().home) || u.uid; if (to !== home) openHome(to);
  }, lost);
}
function openHome(to) {
  closeHome(); home = to; state = 'loading'; host.draw();
  stopHome = fb.onSnapshot(ref(), { includeMetadataChanges: true }, snap => {
    const meta = snap.metadata; if (!view && meta.fromCache) return; // nothing from the server yet, which isn't the same as an empty profile
    if (!snap.exists()) {
      if (meta.fromCache || creating) return;
      if (view || (base && base.home === home)) { closeAll(); leaving = true; fb.signOut(fb.auth); host.toast('This account was deleted'); return; }
      creating = true; fb.setDoc(ref(), { members: { [user.uid]: user.email } }, { merge: true }).catch(lost); return;
    }
    if (!view && meta.hasPendingWrites) return;
    if (flush()) return; // something here had just changed, so this copy is already old and a newer one is on its way
    const data = snap.data(), cloud = fromDoc(data), was = members, first = !view; let changed = false; members = data.members;
    if (first) {
      const now = host.read(); let late = {};
      if (!base) { keep(MINE, now); keep(OFFER, { mine: true, data: flat({ ...now, diary: now.diary.filter(e => e.id[0] !== 's') }) }); } // made-up diary entries are never offered
      else {
        const d = diff(base.data, flat(now, base.data)); // changes made here while offline
        if (base.home === home) late = d;
        else if (base.uid === user.uid) offerMore(d); // the account moved to another profile in the meantime
        else keep(OFFER, null); // someone else signed in here: what's on screen isn't theirs
      }
      view = apply(cloud, late); state = 'in'; problem = ''; changed = true; if (some(late)) send(late);
    } else if (some(diff(view, cloud))) { view = cloud; changed = true; }
    if (!meta.hasPendingWrites) { base = { uid: user.uid, home, data: cloud }; keep(BASE, base); }
    const added = !first && Object.keys(members).find(id => !(id in was)), left = !first && Object.keys(was).some(id => !(id in members));
    if (added) { clearTimeout(codeTimer); code = null; host.toast(`${members[added]} is linked`); }
    if (changed) { host.write(unflat(view, host.read())); if (first) takeNames(); host.draw(true); if (first && offer()) host.offer(); } else if (added || left) host.draw();
  }, e => {
    if (e.code !== 'permission-denied' || home === user.uid) return lost(e);
    closeHome(); state = 'loading'; host.draw(); fb.setDoc(account(), { home: user.uid }).catch(lost); host.toast("This account isn't linked any more, so it's back on its own profile"); // the owner unlinked it
  });
}
function detach() {
  closeAll(); user = null;
  if (leaving) { // signed out on purpose: take the shared data off this device and bring back what was here before
    leaving = false; const mine = kept(MINE); base = null; [BASE, MINE, OFFER].forEach(k => keep(k, null)); state = 'out'; problem = '';
    host.write({ names: {}, quick: { p1: {}, p2: {} }, diary: [], saved: [], hidden: [], services: [], ...mine }); host.draw(true); return;
  }
  const next = base ? 'again' : 'out', same = next === state && !problem; state = next; if (!same) host.draw();
}

const offerMore = d => { const m = kept(OFFER) || { data: {} }; keep(OFFER, { ...m, data: { ...m.data, ...Object.fromEntries(Object.entries(d).filter(([, v]) => v !== GONE)) } }); };
const missing = () => { const m = kept(OFFER); return m && view ? Object.fromEntries(Object.entries(m.data).filter(([k, v]) => !(k in view) && good(k, v))) : {}; };
const count = (m, re) => Object.keys(m).filter(k => re.test(k)).length;
const takeNames = () => { const names = Object.entries(missing()).filter(([k]) => k.startsWith('names/')); if (names.length) take(Object.fromEntries(names)); }; // only fills in names the account doesn't have yet
const offer = () => {
  const m = missing(), r = count(m, /^quick/), d = count(m, /^diary/), s = count(m, /^saved/), h = count(m, /^hidden/), v = count(m, /^services/), n = (x, one, many) => x ? `${x} ${x === 1 ? one : many}` : '';
  const parts = [n(d, 'diary entry', 'diary entries'), n(r, 'quick rating', 'quick ratings'), n(s, 'watchlist title', 'watchlist titles'), n(h, 'hidden title', 'hidden titles'), n(v, 'streaming service', 'streaming services')].filter(Boolean);
  return parts.length ? parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0] : '';
};
const google = () => { const g = new fb.GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); return g; };
const settled = () => Promise.race([fb.waitForPendingWrites(fb.db).then(() => true), new Promise(r => setTimeout(r, 4000, false))]);
const once = async f => { if (busy || state !== 'in') return; if (!navigator.onLine) return host.toast('You need to be online for that'); busy = true; try { await f(); } finally { busy = false; } };
const take = m => { const next = { ...view, ...m }; host.write(unflat(next, host.read())); flush(); };

addEventListener('pagehide', () => flush()); addEventListener('online', () => { if (base && !fb) load().catch(() => {}); });
return {
  shop: SHOP,
  start(h) { host = h; if (base) { state = 'loading'; load().catch(() => { state = 'offline'; host.draw(); }); } },
  // Fetched before the button is pressed, because browsers block a sign-in window that opens too long after the tap.
  prepare() { if (state === 'out' || state === 'again') load().catch(() => {}); },
  redraw() { host.draw(true); },
  push() { if (view) { clearTimeout(timer); timer = setTimeout(flush, 120); } },
  async signIn() {
    problem = '';
    try { if (!fb) await load(); const { user: u } = await fb.signInWithPopup(fb.auth, google()); if (!stopAccount) attach(u); }
    catch (e) { const c = e.code || ''; if (/popup-closed|cancelled-popup/.test(c)) return; problem = /popup-blocked/.test(c) ? 'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.' : /network/.test(c) || !fb ? "Couldn't reach Google. Check your connection, then try again." : `Sign-in didn't work (${c || 'unknown reason'}).`; host.draw(); }
  },
  async signOut() {
    flush(); if (!await settled()) { host.toast("Some changes haven't been sent yet. Try again once you're online."); return; }
    leaving = true; await fb.signOut(fb.auth);
  },
  add() { const m = kept(OFFER); take(missing()); if (m && m.mine) keep(MINE, null); keep(OFFER, null); host.draw(true); },
  leave() { keep(OFFER, null); host.draw(); },
  makeCode: () => once(async () => {
    dropCode(); const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c = [...crypto.getRandomValues(new Uint8Array(8))].map(x => abc[x % 32]).join('');
    try { await fb.setDoc(ticket(c), { home, by: user.uid, made: fb.serverTimestamp() }); } catch { return host.toast("Couldn't make a code. Try again"); }
    code = c; codeTimer = setTimeout(() => { dropCode(); host.draw(); }, 15 * 60e3); host.draw();
  }),
  async useCode(text) {
    let done = false; await once(async () => {
      const c = text.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 8) return host.toast('A code has 8 letters and numbers');
      if (Object.keys(members).length > 1) return host.toast('This profile already has a linked account');
      let t; try { t = await fb.getDocFromServer(ticket(c)); } catch { return host.toast("Couldn't check that code. Try again"); }
      if (!t.exists()) return host.toast("That code isn't right, or was already used"); if (t.data().home === home) return host.toast('Enter this code on the other account');
      flush(); if (!await settled()) return host.toast('Still sending your changes. Try again in a moment');
      const before = kept(OFFER), b = fb.writeBatch(fb.db), to = t.data().home; offerMore(flat(host.read(), view));
      b.set(account(), { home: to, code: c }); b.update(ref(to), { [`members.${user.uid}`]: user.email }); b.delete(ticket(c));
      try { await b.commit(); done = true; host.toast('Linked. You now share one profile'); } catch { keep(OFFER, before); host.toast('That code has expired. Make a new one'); }
    }); return done;
  },
  unlink: id => once(async () => {
    flush(); if (!await settled()) return host.toast('Still sending your changes. Try again in a moment'); const b = fb.writeBatch(fb.db); b.update(ref(), { [`members.${id}`]: fb.deleteField() }); if (id === user.uid) b.set(account(), { home: id });
    try { await b.commit(); host.toast(id === user.uid ? 'Unlinked. This is your own profile again' : 'Unlinked'); } catch { host.toast("Couldn't unlink it. Try again"); }
  }),
  remove: () => once(async () => {
    if (home === user.uid && Object.keys(members).length > 1) return host.toast('Unlink the other account first, so its history isn\'t deleted too');
    const u = user, h = home; try { await fb.reauthenticateWithPopup(u, google()); } catch (e) { if (!/popup-closed|cancelled-popup/.test(e.code)) host.toast(/mismatch/.test(e.code) ? "That's a different account. Nothing was deleted" : "Couldn't confirm it's you. Nothing was deleted"); return; }
    closeAll(); const b = fb.writeBatch(fb.db); if (h !== u.uid) b.update(ref(h), { [`members.${u.uid}`]: fb.deleteField() }); b.delete(ref(u.uid)); b.delete(account());
    try { await b.commit(); } catch { attach(u); return host.toast("Couldn't delete the account. Try again"); }
    leaving = true; try { await fb.deleteUser(u); } catch { await fb.signOut(fb.auth); } host.toast('Your account and its data are deleted');
  }),
  get code() { return code ? `${code.slice(0, 4)} ${code.slice(4)}` : ''; }, get linked() { return Object.entries(members).filter(([id]) => !user || id !== user.uid).map(([id, email]) => ({ id, email: String(email), can: home === user.uid })); }, get guest() { return !!user && !!home && home !== user.uid; }, get id() { return user ? user.uid : ''; },
  get on() { return !!base || state === 'in'; }, get state() { return state; }, get email() { return user ? user.email : ''; }, get problem() { return problem; },
  get offer() { return state === 'in' ? offer() : ''; }, get status() { return state === 'in' ? navigator.onLine ? 'Up to date' : 'Offline, will catch up later' : state === 'offline' ? 'Offline, will catch up later' : 'Connecting'; },
};
})();
