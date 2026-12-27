// Placeholder covers: original geometric artwork, never based on a title's real poster.
// The finished site swaps this one function for real poster images.
{
const PAL = [ // ground, shape, accent, ink
  ['#E4412F','#F9C22E','#1B2A6B','#FFFFFF'],['#1E3FAE','#F2F0E6','#FF6A3D','#FFFFFF'],['#F6C6D0','#C2213F','#2B4C3F','#5A0F24'],['#0F5B4C','#F3B61F','#EFE9DA','#FFFFFF'],
  ['#F4B400','#D0361F','#22304F','#22180A'],['#5B2A86','#FF8FA3','#FFD166','#FFFFFF'],['#CFE3EA','#1C4E80','#EA5A3A','#10283F'],['#2B2D42','#EF8354','#BFC0C0','#FFFFFF'],
  ['#7FB7A3','#143D33','#F6E27F','#0B2A22'],['#B5392C','#F1D7B5','#2A1A1F','#FFFFFF'],['#E9E4D4','#2F5D9B','#D9482B','#1B2433'],['#0B3954','#BFD7EA','#FF6663','#FFFFFF'],
  ['#D98E04','#7A1F1F','#FFF1CF','#2B0F0A'],['#3A7D44','#F8F5F0','#DF2935','#FFFFFF'],['#EFA7C8','#3D348B','#F7B801','#2A1F6B'],['#151E3F','#D72638','#F49D37','#FFFFFF'],
];
const R = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
const ART = {
  sun: (r, a, b) => { const y = 95 + r() * 40, x = 60 + r() * 80; return [70, 54, 38, 22].map((q, i) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${i % 2 ? b : a}"/>`).join('') + `<rect y="${y + 18}" width="200" height="200" fill="${b}"/><rect y="${y + 34}" width="200" height="10" fill="${a}"/><rect y="${y + 56}" width="200" height="6" fill="${a}"/>`; },
  steps: (r, a, b) => { let o = ''; const n = 6; for (let i = 0; i < n; i++) o += `<rect x="${i * 34}" y="${190 - i * 28}" width="34" height="${120 + i * 28}" fill="${i % 2 ? b : a}"/>`; return o + `<circle cx="${40 + r() * 40}" cy="70" r="24" fill="${b}"/>`; },
  arcs: (r, a, b) => { let o = ''; for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) { const f = r() > .5 ? a : b, q = Math.floor(r() * 4), X = x * 50, Y = 40 + y * 50; o += `<path d="${['M0 0H50A50 50 0 0 1 0 50Z', 'M50 0V50A50 50 0 0 1 0 0Z', 'M50 50H0A50 50 0 0 1 50 0Z', 'M0 50V0A50 50 0 0 1 50 50Z'][q]}" transform="translate(${X} ${Y})" fill="${f}"/>`; } return o; },
  blinds: (r, a, b) => { let o = ''; for (let i = 0; i < 13; i++) o += `<path d="M0 ${20 + i * 20}L200 ${-10 + i * 20 + r() * 6}v${5 + i * .9}L0 ${26 + i * 21}Z" fill="${i % 4 === 2 ? b : a}"/>`; return o; },
  waves: (r, a, b) => { let o = ''; for (let i = 0; i < 6; i++) { const y = 95 + i * 32; o += `<path d="M0 ${y}q25 ${-26 - r() * 14} 50 0t50 0 50 0 50 0V300H0Z" fill="${i % 2 ? b : a}"/>`; } return o; },
  dots: (r, a, b) => { let o = ''; for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) { const q = 3 + 14 * Math.abs(Math.sin((x + 1) * (y + 2) * .37 + r() * .2)); o += `<circle cx="${17 + x * 33.4}" cy="${35 + y * 33}" r="${q.toFixed(1)}" fill="${(x + y) % 5 === 0 ? b : a}"/>`; } return o; },
  road: (r, a, b) => `<path d="M-10 300L88 90h24L210 300Z" fill="${a}"/>${[0, 1, 2, 3].map(i => `<path d="M${98 - i * 1.6} ${112 + i * i * 14 + i * 14}h${4 + i * 3.2}l${1 + i} ${12 + i * 8}h${-(6 + i * 5)}Z" fill="${b}"/>`).join('')}<circle cx="${50 + r() * 100}" cy="58" r="26" fill="${b}"/>`,
  peaks: (r, a, b) => `<path d="M-20 300L60 ${90 + r() * 30} 130 300Z" fill="${a}"/><path d="M60 300L140 ${130 + r() * 30} 230 300Z" fill="${b}"/><circle cx="150" cy="70" r="22" fill="${a}"/>`,
  grid: (r, a, b) => { let o = ''; for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) if (r() > .32) o += `<rect x="${12 + x * 36}" y="${28 + y * 32}" width="30" height="26" fill="${r() > .78 ? b : a}"/>`; return o; },
  pair: (r, a, b) => { const y = 120 + r() * 40; return `<circle cx="70" cy="${y}" r="56" fill="${a}"/><circle cx="130" cy="${y + 20}" r="56" fill="${b}"/><path d="M${100} ${y - 38}A56 56 0 0 1 ${100} ${y + 58}A56 56 0 0 1 100 ${y - 38}" fill="none"/>`; },
  burst: (r, a, b) => { let o = ''; const n = 14, cx = 100, cy = 130; for (let i = 0; i < n; i++) { const t = i / n * 6.283, w = 6.283 / n / 2.1; o += `<path d="M${cx} ${cy}L${(cx + 260 * Math.cos(t - w / 2)).toFixed(0)} ${(cy + 260 * Math.sin(t - w / 2)).toFixed(0)}L${(cx + 260 * Math.cos(t + w / 2)).toFixed(0)} ${(cy + 260 * Math.sin(t + w / 2)).toFixed(0)}Z" fill="${a}"/>`; } return o + `<circle cx="${cx}" cy="${cy}" r="40" fill="${b}"/>`; },
};
const pick = t => { const g = t.genres, n = t.i;
  const o = g.includes('Sport') ? ['road', 'blinds'] : g.includes('Horror') ? ['blinds', 'steps'] : g.includes('Romance') ? ['pair', 'sun', 'waves'] : g.includes('Sci-fi') ? ['sun', 'dots', 'grid'] : g.includes('Mystery') || g.includes('Crime') ? ['steps', 'grid', 'blinds'] : g.includes('Fantasy') || g.includes('Adventure') ? ['peaks', 'waves', 'sun'] : g.includes('Action') ? ['burst', 'blinds'] : g.includes('Animation') || g.includes('Family') ? ['arcs', 'dots', 'burst'] : ['arcs', 'grid', 'waves', 'dots']; return o[n % o.length]; };
const face = t => t.genres.includes('Animation') || t.genres.includes('Family') ? 'f-round' : t.genres.includes('Romance') || t.genres.includes('Drama') ? 'f-serif' : t.genres.includes('Sci-fi') || t.genres.includes('Fantasy') ? 'f-wide' : 'f-cond';
window.palette = t => PAL[(t.i * 7 + 3) % PAL.length];
const memo = {};
window.coverArt = t => { if (memo[t.id]) return memo[t.id]; const p = palette(t), r = R(t.i * 991 + 77); r(); return memo[t.id] = `<svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="300" fill="${p[0]}"/>${ART[pick(t)](r, p[1], p[2])}</svg>`; };
window.cover = (t, cls = '') => { const p = palette(t), long = t.title.length > 26 ? 'l3' : t.title.length > 14 ? 'l2' : 'l1', E = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); return `<span class="cover ${face(t)} ${long} ${cls}" style="--g:${p[0]};--ink:${p[3]}"><span class="art">${coverArt(t)}</span><span class="ct"><b>${E(t.title)}</b></span></span>`; };
}
