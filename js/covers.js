// Posters come from TMDB's image server. A plain cover with the title stands in when there is no poster or it can't load.
{
const E = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), src = (t, w) => `https://image.tmdb.org/t/p/w${w}/${t.poster}${/\.\w+$/.test(t.poster) ? '' : '.jpg'}`;
const SMALL = /\b(mini|v-mini|w-th)\b/;
const plain = t => `<span class="ct"><b>${E(t.title)}</b></span>`;
// Ground, two accents, and a text colour that reads on the ground, all taken from the poster by the catalogue job.
window.palette = t => t.col ? ['#' + t.col.slice(0, 6), '#' + t.col.slice(6, 12), '#' + t.col.slice(12, 18), t.col[18] === '1' ? '#14161A' : '#FFFFFF'] : ['#3B4A5A', '#C9D3DC', '#E2B04A', '#FFFFFF'];
window.coverArt = t => t.poster ? `<img src="${src(t, 185)}" alt="" decoding="async">` : '';
window.cover = (t, cls = '') => {
  const p = palette(t), long = t.title.length > 26 ? 'l3' : t.title.length > 14 ? 'l2' : 'l1', small = SMALL.test(cls);
  const img = t.poster && `<img src="${src(t, small ? 92 : 342)}" srcset="${small ? `${src(t, 92)} 92w, ${src(t, 154)} 154w` : `${src(t, 185)} 185w, ${src(t, 342)} 342w, ${src(t, 500)} 500w`}" sizes="auto, ${small ? '52px' : '(min-width:800px) 230px, 45vw'}" alt="" loading="lazy" decoding="async" data-title="${E(t.title)}">`;
  return `<span class="cover f-cond ${long} ${cls}" style="--g:${p[0]};--ink:${p[3]}">${img || plain(t)}</span>`;
};
addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i.dataset.title && i.closest('.cover')) i.outerHTML = plain({ title: i.dataset.title }); }, true);
}
