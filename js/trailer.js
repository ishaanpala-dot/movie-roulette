// Trailers, played in place from YouTube's no-cookie player. Nothing is fetched from YouTube until the trailer is on screen.
// The controls sit under the player, never over it.
window.Trailer = (() => {
const HOST = 'https://www.youtube-nocookie.com', live = new Map(); // one entry for each trailer on screen
const still = t => t.wide ? `https://image.tmdb.org/t/p/w780/${t.wide}.jpg` : '';
const html = (t, words = {}) => {
  const id = t.trailer; if (!/^[\w-]{11}$/.test(id)) return ''; const w = { play: 'Play trailer', sound: 'Turn sound on', mute: 'Turn sound off', full: 'Full size', ...words }, name = t.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  return `<div class="tv" data-key="tv${id}" data-live data-trailer="${id}" data-name="${name}" data-on="${w.sound}" data-off="${w.mute}"><div class="tv-screen">${still(t) ? `<img src="${still(t)}" alt="" decoding="async">` : ''}<button class="tv-play" data-act="tvplay:${id}" aria-label="Play the trailer for ${name}">${icon('play', 1.6)}<span>${w.play}</span></button></div><div class="tv-bar"><button class="tv-sound" data-act="tvsound:${id}">${icon('sound', 1.8)}<span>${w.sound}</span></button><button class="tv-full" data-act="tvfull:${id}">${icon('full', 1.8)}<span>${w.full}</span></button></div></div>`;
};
const say = (x, func, ...args) => x.frame && x.frame.contentWindow && x.frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), HOST);
function start(x) {
  if (x.frame) return; const f = x.frame = document.createElement('iframe');
  f.src = `${HOST}/embed/${x.id}?autoplay=1&mute=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`; f.title = `Trailer for ${x.el.dataset.name}`; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.onload = () => { let n = 0; const hello = setInterval(() => { if (x.ready || n++ > 20 || !f.isConnected) return clearInterval(hello); f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: x.id }), HOST); }, 250); };
  x.el.querySelector('.tv-screen').replaceChildren(f); x.el.classList.add('playing');
}
const sound = (x, on) => { x.loud = on; if (on) { say(x, 'unMute'); say(x, 'setVolume', 100); say(x, 'playVideo'); } else say(x, 'mute'); const b = x.el.querySelector('.tv-sound'); b.lastElementChild.textContent = on ? x.el.dataset.off : x.el.dataset.on; };
addEventListener('message', e => {
  if (e.origin !== HOST) return; const x = [...live.values()].find(y => y.frame && y.frame.contentWindow === e.source); if (!x) return; let d; try { d = JSON.parse(e.data); } catch { return; }
  if (d.event === 'onReady' || d.event === 'initialDelivery') { const first = !x.ready; x.ready = true; if (first && x.loud) sound(x, true); }
  if (d.event === 'infoDelivery' && d.info && typeof d.info.playerState === 'number') x.state = d.info.playerState;
  if (d.event === 'infoDelivery' && d.info && typeof d.info.muted === 'boolean' && x.ready && d.info.muted === x.loud && Date.now() - (x.at || 0) > 1500) { x.loud = !d.info.muted; const b = x.el.querySelector('.tv-sound'); b.lastElementChild.textContent = x.loud ? x.el.dataset.off : x.el.dataset.on; } // changed inside the player
  if (d.event === 'onError') { const p = document.createElement('p'); p.className = 'tv-sorry'; p.innerHTML = `This trailer can't play here. <a href="https://www.youtube.com/watch?v=${x.id}" target="_blank" rel="noopener">Watch it on YouTube</a>`; x.el.replaceChildren(p); x.off(); live.delete(x.el); }
});
// Starts muted once most of it is in view, and pauses when it's scrolled away. People who ask for less motion or data press play themselves.
function attach(root) {
  live.forEach((x, el) => { if (!el.isConnected) { x.off(); live.delete(el); } });
  root.querySelectorAll('[data-trailer]').forEach(el => {
    if (live.has(el)) return; const x = { el, id: el.dataset.trailer, loud: false }; let wait;
    if (!document.fullscreenEnabled) el.querySelector('.tv-full').hidden = true; // iPhones only allow this from the player's own button
    const io = new IntersectionObserver(([v]) => { clearTimeout(wait);
      if (v.intersectionRatio >= .6) { if (x.frame) { if (x.paused) { x.paused = false; say(x, 'playVideo'); } } else if (!Motion.calm() && !(navigator.connection && navigator.connection.saveData)) wait = setTimeout(() => el.isConnected && start(x), 700); }
      else if (v.intersectionRatio < .15 && x.frame && x.state === 1 && !document.fullscreenElement) { x.paused = true; say(x, 'pauseVideo'); }
    }, { threshold: [0, .15, .6] });
    x.off = () => { clearTimeout(wait); io.disconnect(); }; io.observe(el.querySelector('.tv-screen')); live.set(el, x);
  });
}
const of = b => live.get(b.closest('[data-trailer]'));
return { html, attach,
  play: b => { const x = of(b); if (x) { start(x); x.frame.focus({ preventScroll: true }); } },
  sound: b => { const x = of(b); if (!x) return; start(x); x.at = Date.now(); sound(x, !x.loud); },
  full: b => { const x = of(b); if (!x) return; start(x); x.at = Date.now(); sound(x, true); const p = x.frame.requestFullscreen && x.frame.requestFullscreen(); if (p) p.catch(() => {}); },
};
})();
