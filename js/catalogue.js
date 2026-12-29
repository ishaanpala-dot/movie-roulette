// Loads the catalogue that the weekly job publishes in data/. Themes never read this directly.
// TITLES holds well-known titles from 2000 on. EXTRA holds older and lesser-known ones, only for search and for things already logged.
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
  get wide() { return this.get(5, ''); }
  // Every way to watch it in Australia, by name.
  get ways() { const pay = (n, k, label) => { const l = this.get(k, []).map(i => M.shops[i]).filter(Boolean); return l.length ? [label, l] : this.a || !(this.pay & n) ? null : [label, []]; }; return [this.stream.length && ['Stream', this.stream], this.free.length && ['Free', this.free], pay(1, 6, 'Rent'), pay(2, 7, 'Buy')].filter(Boolean); }
  get page() { return `https://www.themoviedb.org/${this.type}/${this.id.slice(1)}/watch?locale=AU`; }
  get where() {
    if (this.stream.length) return list(this.stream); if (this.free.length) return `Free on ${list(this.free)}`;
    return this.pay ? ['', 'Rent', 'Buy', 'Rent or buy'][this.pay] : this.recent ? 'Not streaming yet' : 'No listing right now';
  }
}
let extra;
window.Catalogue = {
  get meta() { return M; }, get: id => byId.get(id), more,
  onchange(f) { changed = f; },
  async load() { M = await json('meta.json'); TITLES.push(...(await Promise.all(M.parts.map(json))).flat().map(r => new Title(r))); TITLES.forEach((t, i) => t.at = i); },
  extra: () => extra ||= json('search.json').then(l => { EXTRA.push(...l.map(r => new Title(r))); }).catch(() => { extra = null; }),
};
}
