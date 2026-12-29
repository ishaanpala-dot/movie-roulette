// Names of streaming services, and how the two where-to-watch sources are put together for one title.
// The same service appears under several plan and reseller names. Keep one plain name for each, best-known services first.
const PLAIN = { 'amazon prime video': 'Prime Video', 'amazon video': 'Prime Video Store', 'disney plus': 'Disney+', 'paramount plus': 'Paramount+', 'binge': 'Binge', 'amc plus': 'AMC+', 'britbox': 'BritBox', 'acorntv': 'Acorn TV', 'netflix kids': 'Netflix', 'tubi tv': 'Tubi', 'apple tv plus': 'Apple TV', 'apple tv+': 'Apple TV', 'foxtel now': 'Foxtel', 'mubi': 'MUBI', 'hayu': 'Hayu', 'curiosity stream': 'CuriosityStream' };
const FIRST = ['Netflix', 'Prime Video', 'Disney+', 'Stan', 'Binge', 'HBO Max', 'Paramount+', 'Apple TV', 'Crunchyroll', 'SBS On Demand', 'ABC iview', '7plus', '9Now', '10', 'Tubi'];
const uniq = a => [...new Set(a)], place = n => FIRST.includes(n) ? FIRST.indexOf(n) : 99;
export const service = n => { const x = n.trim().replace(/\s+(Amazon|Apple TV) Channel$/i, '').replace(/\s+(Standard |Basic |Premium )?with Ads$/i, '').replace(/^(Paramount Plus|Paramount\+).*$/i, 'Paramount+').trim(); return PLAIN[x.toLowerCase()] || x; };
const services = l => uniq((l || []).filter(Boolean).map(service)).sort((a, b) => place(a) - place(b));

// Only plain https addresses are ever published.
export const safe = u => { try { const x = new URL(u); return x.protocol === 'https:' && !x.username && !x.password && x.hostname.includes('.') && u.length < 500 ? x.href : ''; } catch { return ''; } };
const STREAM = 0, FREE = 1, RENT = 2, BUY = 3, KIND = { subscription: STREAM, addon: STREAM, free: FREE, rent: RENT, buy: BUY };

// au: TMDB's listing, collected this week. seen: what links.mjs last found, { on: day number, ways: [[type, service, link, add-on, last day]] }.
// TMDB's listing decides what is shown. A link found up to 90 days ago is still used for a service TMDB lists,
// and a service only the second source knows about is added if it was seen in the last 30 days.
export function merge(au, seen, today = Date.now() / 864e5) {
  const p = au || {}, w = [services(p.flatrate), services([...(p.free || []), ...(p.ads || [])]), services(p.rent), services(p.buy)], links = [];
  w[FREE] = w[FREE].filter(x => !w[STREAM].includes(x));
  const age = seen ? today - seen.on : 999; if (age > 90) return { w, links };
  const found = seen.ways.map(([type, shop, link, addon, until]) => ({ kind: KIND[type], addon, until, link: safe(link), shop: service(shop) })).filter(x => x.kind !== undefined && x.link && !(x.until && x.until < today)).sort((a, b) => !!a.addon - !!b.addon);
  for (const x of found) {
    const store = x.kind === RENT || x.kind === BUY, name = x.addon ? service(x.addon) : store && /^(Prime Video|Apple TV)$/.test(x.shop) ? `${x.shop} Store` : x.shop;
    let kind = x.kind; if (kind === STREAM && w[FREE].includes(name)) kind = FREE; else if (kind === FREE && w[STREAM].includes(name)) kind = STREAM;
    if (links.some(l => l[0] === kind && l[1] === name)) continue;
    if (!w[kind].includes(name)) { if (age > 30) continue; w[kind] = services([...w[kind], name]); }
    links.push([kind, name, x.link, x.addon ? x.shop : '']); // the last part names the service an add-on is watched through
  }
  return { w, links };
}
