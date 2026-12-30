// Loads the catalogue that the weekly job publishes in data/. Themes never read this directly.
// TITLES holds well-known titles: those from 2000 on, then the older ones, in the order Ask's files use. Settings decides how far back suggestions go.
// EXTRA holds lesser-known ones, only for search and for things already logged.
window.TITLES = []; window.EXTRA = [];
{
const byId = new Map(), files = {}; let M = null, changed = () => {}, timer;
const json = async f => {
  for (let go = 0; ; go++) try { const r = await fetch('data/' + f); if (!r.ok) throw Error(`${f} ${r.status}`); return await r.json(); }
    catch (e) { if (go > 1) throw e; await new Promise(r => setTimeout(r, 600 * (go + 1))); }
};
// Overviews, trailers and cast sit in 256 small files. The first time something asks, its file is fetched and the screen redrawn.
const more = t => files[t.n] ||= json(`about/${t.n}.json`).then(d => { Object.entries(d).forEach(([id, a]) => { const x = byId.get(id); if (x) x.a = a; }); clearTimeout(timer); timer = setTimeout(changed, 30); }).catch(() => { setTimeout(() => delete files[t.n], 5000); });
const list = a => a.length > 3 ? `${a.slice(0, 2).join(', ')} and ${a.length - 2} more` : a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0];
let mine = new Set();
const mineFirst = l => mine.size ? [...l].sort((a, b) => mine.has(b) - mine.has(a)) : l;
class Title {
  constructor(r) {
    [this.id, this.title, this.year, this.mins, this.seasons, , , , , , this.poster, this.col] = r;
    this.type = r[0][0] === 'm' ? 'movie' : 'tv'; this.lang = M.langs[r[5]]; this.genres = r[6].map(g => M.genres[g]); this.tone = Array.from(r[7], c => parseInt(c, 36) / 35);
    this.q = r[8] / 100; this.known = r[9] / 100; this.stream = r[12].map(k => M.shops[k]); this.free = r[13].map(k => M.shops[k]); this.pay = r[14]; this.malaysian = !!r[15]; this.recent = !!r[16];
    this.n = +this.id.slice(1) % 256; this.i = +this.id.slice(1); this.mask = r[6].reduce((m, g) => m | 1 << g, 0); this.a = null; byId.set(this.id, this);
  }
  get(k, none) { if (!this.a) more(this); return this.a ? this.a[k] : none; }
  get blurb() { return this.get(0, ''); }
  get about() { return this.get(1, '') || this.blurb; }
  get trailer() { return this.get(2, ''); }
  get by() { return this.get(3, []); }
  get cast() { return this.get(4, []); }
  get wide() { const w = this.get(5, ''); return /^[\w-]+$/.test(w) ? w : ''; } // goes straight into picture addresses, so nothing but a plain file name
  // Every way to watch it in Australia, the viewers' own services first: [label, [{ name, link, via, mine }]]. No link means none is known, never a guess.
  get ways() {
    const all = this.get(9, []) || [], named = l => (l || []).map(i => M.shops[i]).filter(Boolean);
    const options = (names, kind) => mineFirst(names).map(name => { const l = all.find(x => x[0] === kind && M.shops[x[1]] === name), link = l && /^https:\/\//.test(l[2]) ? l[2] : ''; return { name, link, via: link && M.shops[l[3]] || '', mine: mine.has(name) }; });
    return [['Stream', this.stream], ['Free', this.free], ['Rent', named(this.get(6, [])), 1], ['Buy', named(this.get(7, [])), 2]]
      .map(([label, names, flag], kind) => names.length || (!this.a && this.pay & flag) ? [label, options(names, kind)] : null).filter(Boolean);
  }
  // Streaming on a service they have, or free to anyone. Until services are chosen, any service counts.
  get ready() { return this.free.length > 0 || (mine.size ? this.stream.some(n => mine.has(n)) : this.stream.length > 0); }
  get page() { return `https://www.themoviedb.org/${this.type}/${this.id.slice(1)}/watch?locale=AU`; }
  get where() {
    if (this.stream.length) return list(mineFirst(this.stream)); if (this.free.length) return `Free on ${list(this.free)}`;
    return this.pay ? ['', 'Rent', 'Buy', 'Rent or buy'][this.pay] : this.recent ? 'Not streaming yet' : 'No listing right now';
  }
}
let extra;
window.Catalogue = {
  get meta() { return M; }, get: id => byId.get(id), more,
  onchange(f) { changed = f; }, set mine(l) { mine = new Set(l); },
  async load() { M = await json('meta.json'); TITLES.push(...(await Promise.all([...M.parts, ...(M.older || [])].map(json))).flat().map(r => new Title(r))); TITLES.forEach((t, i) => t.at = i); },
  extra: () => extra ||= json('search.json').then(l => { EXTRA.push(...l.map(r => new Title(r))); }).catch(() => { extra = null; }),
};
}
