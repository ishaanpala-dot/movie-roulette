// Understands what someone types into Ask by its meaning, in the browser. Nothing typed leaves the device.
// The model is a table with 128 numbers for each piece of a word. A sentence is the average of its pieces, and sentences
// that mean similar things end up close together. The weekly job does the same to every title, using the code in AskText.
// Until it has loaded, or if it can't, Ask matches key words instead (readMood in moods.js).
{
const FILLER = new Set("a an the i im i'm id i'd ive i've me my we we're were us our you your he she it its it's they them their his her is are was be been being am do does did don't dont can could would should will just really very some something somethings anything thing things one ones that this these those there here where when who whom whose which what why how and or but so if then than of in on at to from for with by about into onto up out over under as like similar movie movies film films show shows series tv watch watching see want wants need needs feel feeling feels give please maybe good great nice kind sort type stuff tonight today story stories plot find looking set have has had having get gets got".split(' '));
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’]/g, "'").toLowerCase();
const words = s => plain(s).match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) || [];
const single = w => w.length > 4 && /ies?$/.test(w) ? w.replace(/ies?$/, 'y') : w.length > 3 && /[^su]s$/.test(w) ? w.slice(0, -1) : w;
// Longest known piece first, the way the model was trained. vocab is a Map, so words like "constructor" are safe.
const pieces = (w, vocab) => { const out = []; for (let i = 0; i < w.length;) { let j = w.length, id; for (; j > i; j--) { id = vocab.get((i ? '##' : '') + w.slice(i, j)); if (id !== undefined) break; } if (j === i) return []; out.push(id); i = j; } return out; };
const vector = (s, m) => {
  const v = new Float32Array(m.dims); for (const w of words(s)) for (const id of pieces(w, m.vocab)) { const k = m.scale[id]; for (let j = 0, o = id * m.dims; j < m.dims; j++) v[j] += m.table[o + j] * k; }
  let l = 0; for (const x of v) l += x * x; l = Math.sqrt(l) || 1; return v.map(x => x / l);
};
globalThis.AskText = { plain, words, single, pieces, vector };

// Everyday ways of saying how you feel, with what suits each one, on the same scale as title tone:
// light funny cosy romantic sad tense action clever wonder weird scary
const FEEL = {
  calm: ['calming', [.9, .5, 1, .1, -.6, -1, -.4, -.4, 0, -.2, -.9], "we're exhausted|i am so tired|long week and no energy left|my head hurts|my brain has stopped working|too much on my plate|i need to unwind|stressed about exams|something easy that i can half watch|on in the background|nothing heavy|calm me down before sleep|nothing stressful|i can't concentrate on anything complicated|low effort viewing|burnt out from my job|nothing sad or upsetting"],
  comfort: ['comforting', [.9, .6, 1.2, .2, -.5, -.7, -.2, -.1, .3, 0, -.9], 'i am sick in bed with a cold|a rainy sunday under a blanket|feeling down and want comforting|i miss home|something wholesome|feeling lonely|had an awful day|heartbroken after a breakup|my relationship just ended|something gentle and cosy|like hot chocolate in winter|i want to feel safe|something with kind people|someone died and i need comfort|bad news today'],
  laugh: ['funny', [.8, 1.6, .2, 0, -.6, -.4, 0, 0, 0, .1, -.5], 'make me laugh out loud|something hilarious|silly and stupid funny|i need a proper laugh|comedy to watch with friends|cry laughing|jokes and awkward situations'],
  happy: ['feel-good', [1.3, .9, .7, .1, -.8, -.6, 0, 0, .3, 0, -.7], 'cheer me up|feel good film|in a great mood and want to keep it|uplifting and joyful|something fun and light|celebrating tonight|leave me smiling'],
  love: ['romantic', [.4, .2, .5, 1.7, 0, -.4, -.4, 0, .1, 0, -.7], 'a love story|i want to fall in love|something swoony|our anniversary|a slow burn romance|a crush that makes me giddy|butterflies in my stomach|we want to feel close again|we had an argument and want to make up'],
  date: ['good for a date', [.6, .5, .5, 1.2, -.3, -.3, -.1, .1, .1, 0, -.8], 'date night|first date movie|someone is coming over that i like|romantic comedy for two|making up after an argument'],
  cry: ['a good cry', [-.4, -.4, .2, .4, 1.8, 0, -.2, .1, .1, 0, -.3], 'i want to cry|break my heart|something devastating and emotional|a tearjerker|let me sob|moving and bittersweet'],
  thrill: ['gripping', [-.6, -.3, -.6, 0, .1, 1.6, .6, .5, 0, .2, .3], "keep me on the edge of my seat|nail biting suspense|gripping from the first minute|get my pulse racing|intense and stressful in a good way|so tense i can't breathe"],
  action: ['action', [0, .1, -.4, 0, -.1, .7, 1.7, -.2, .3, 0, -.1], 'loud explosions and fights|turn my brain off and watch things blow up|fast cars and chases|big blockbuster spectacle|so angry i could punch something|adrenaline rush|epic battles'],
  smart: ['thought-provoking', [-.1, 0, -.1, 0, 0, .5, 0, 1.7, .3, .4, 0], 'make me think|a clever story with ideas|teach me about something|thought provoking|something to discuss afterwards|based on true events and informative'],
  puzzle: ['a mystery', [-.1, 0, 0, 0, 0, 1, 0, 1.6, 0, .2, .1], 'a murder mystery to solve|guess the killer|a detective case with twists|a plot twist i will never see coming|heist with a clever plan'],
  wonder: ['full of wonder', [.3, 0, .3, .1, 0, 0, .3, .2, 1.7, .3, -.3], 'take me to a different world|blow me away visually|magical and beautiful|a grand adventure|something breathtaking|space and the stars'],
  odd: ['something odd', [0, .3, -.4, 0, 0, .3, .1, .7, .3, 1.7, .1], "something strange and different|a mind bending film|play with my mind|mess with my head|surreal and trippy|i'm bored of the usual stuff|what did i just watch|an ending nobody agrees on"],
  scare: ['scary', [-.7, -.4, -.8, 0, .1, .9, .1, .1, 0, .4, 2], "scare me|terrify us tonight|a horror that won't let me sleep|creepy and disturbing|jump scares with the lights off"],
  family: ['for everyone', [.8, .6, .9, -.1, -.4, -.5, .2, 0, .6, 0, -1], 'watching with the kids|my parents are visiting|something for all ages|family movie night|nothing embarrassing in front of the in-laws'],
};
const ME = /\b(i|i'm|im|i've|me|my|we|we're|us|our|feel|feeling|mood|need|want|something|nothing)\b/;
// News about their day, like "my cat died", rather than a request for something with a cat in it.
const STATE = /^(i|i'm|im|i've|my|we|we're|we've|our|feeling|had|having|it's|its)\b/, WISH = /\b(want|need|like|love|watch|see|show|find|about|where|mood)\b/;
// "not scary", "no zombies", "without romance": what someone doesn't want, up to the next pause.
const NOT = /\b(?:not|no|without|never|nothing|isn't|don't want|do not want|hate)\b(?: too| very| any| at all| about| with)*\s+([^,.;]*?)(?=\s+(?:but|and|just)\b|[,.;]|$)/g;

let M = null, going = false, failed = 0, last = {}; const told = [];
// Kept on the device between visits. The name changes when the file does, and old ones are cleared out.
const file = async (f, all) => {
  const url = new URL(`data/ask/${f}`, document.baseURI).href; let c = null; try { c = await caches.open('ask'); const hit = await c.match(url); if (hit) return hit; } catch { c = null; }
  const r = await fetch(url); if (!r.ok) throw Error(`${f} ${r.status}`);
  if (c) try { await c.put(url, r.clone()); for (const k of await c.keys()) if (!all.some(x => k.url.endsWith('/' + x))) await c.delete(k); } catch {} return r;
};
async function load() {
  const a = Catalogue.meta.ask, all = [a.model, a.vocab, a.titles, a.words], [table, voc, vecs, post] = await Promise.all([file(a.model, all).then(r => r.arrayBuffer()), file(a.vocab, all).then(r => r.text()), file(a.titles, all).then(r => r.arrayBuffer()), file(a.words, all).then(r => r.arrayBuffer())]);
  const list = voc.split('\n'), V = list.length, D = a.dims, n = TITLES.length; if (table.byteLength !== V * (D + 4) || vecs.byteLength !== n * D) throw Error('Ask files don\'t match the catalogue');
  const m = { dims: D, vocab: new Map(list.map((w, i) => [w, i])), scale: new Float32Array(table, 0, V), table: new Int8Array(table, V * 4), titles: new Int8Array(vecs), size: new Float32Array(n), post: new Uint8Array(post), at: new Uint32Array(V), n };
  for (let i = 0; i < n; i++) { let l = 0; for (let j = 0, o = i * D; j < D; j++) l += m.titles[o + j] ** 2; m.size[i] = Math.sqrt(l) || 1; }
  for (let id = 0, p = 0; id < V; id++) { m.at[id] = p; let c = 0, s = 0, b; do { b = m.post[p++]; c += (b & 127) * 2 ** s; s += 7; } while (b > 127); while (c) if (m.post[p++] < 128) c--; }
  m.feel = Object.entries(FEEL).flatMap(([k, [label, v, say]]) => say.split('|').map(s => ({ k, label, v, e: vector(s, m) })));
  M = m;
}
// The titles that contain a piece of a word.
const having = id => { let p = M.at[id]; const num = () => { let x = 0, s = 0, b; do { b = M.post[p++]; x += (b & 127) * 2 ** s; s += 7; } while (b > 127); return x; }; const n = num(), out = new Uint32Array(n); for (let i = 0, t = 0; i < n; i++) out[i] = t += num(); return out; };
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
// Adds up how much of the request each title's own words cover. Rare words count for more.
function shared(list) {
  const got = new Float32Array(M.n), hits = []; let most = 0;
  list.forEach(w => { const ids = [...new Set(pieces(single(w), M.vocab))]; let whole = null; ids.forEach(id => { const l = having(id); if (!l.length) return; const v = Math.log(1 + M.n / (1 + l.length)) / ids.length; most += v; l.forEach(i => got[i] += v); const s = new Set(l); whole = whole ? new Set([...whole].filter(i => s.has(i))) : s; }); if (whole && whole.size) hits.push([w, whole]); });
  if (most) for (let i = 0; i < M.n; i++) got[i] /= most; return { got, hits };
}
// What a request means: the feeling in it, and how close every title's story is to it (0 to 1, best match 1).
const content = s => words(s).filter(w => /[\p{L}\p{N}]/u.test(w) && !FILLER.has(w));
function read(text, like, tale = text) {
  const key = `${text}|${tale}|${like ? like.id : ''}`; if (last.key === key) return last;
  const s = plain(text).trim(), no = [...s.matchAll(NOT)].map(m => m[1]).filter(Boolean), rest = s.replace(NOT, ' ').trim(), keep = content(plain(tale).replace(NOT, ' '));
  const whole = vector(rest || s, M), near = M.feel.map(f => [dot(f.e, whole), f]).sort((a, b) => b[0] - a[0]).slice(0, 7), top = near[0][0] + (ME.test(s) ? .08 : -.08); let feel = like || !rest ? 0 : Math.max(0, Math.min(1, (top - .36) / .16)) * (keep.length > 4 && !ME.test(s) ? .3 : 1); // a long description without an "I" in it is a story
  if (rest && !like && STATE.test(s) && !WISH.test(s)) feel = 1;
  const v = Array(11).fill(0); let sum = 0; near.forEach(([x, f]) => { const w = Math.exp((x - near[0][0]) / .07); sum += w; f.v.forEach((y, i) => v[i] += w * y); }); v.forEach((x, i) => v[i] = x / sum);
  const story = new Float32Array(M.n), e = like ? null : vector(keep.join(' '), M), { got, hits } = shared([...new Set(like ? [] : keep)]), bad = shared([...new Set(no.flatMap(words).filter(w => /\p{L}/u.test(w) && !FILLER.has(w)))]).hits; let best = -9, mean = 0;
  for (let i = 0; i < M.n; i++) { let d = 0; const o = i * M.dims; if (like) { const q = like.at * M.dims; for (let j = 0; j < M.dims; j++) d += M.titles[o + j] * M.titles[q + j]; d /= M.size[i] * M.size[like.at]; if (i === like.at) d = 0; } else { for (let j = 0; j < M.dims; j++) d += M.titles[o + j] * e[j]; d /= M.size[i]; } story[i] = d + .4 * got[i]; mean += story[i]; if (story[i] > best) best = story[i]; }
  mean /= M.n; for (let i = 0; i < M.n; i++) story[i] = (story[i] - mean) / (best - mean || 1);
  bad.forEach(([, l]) => l.forEach(i => story[i] -= .8));
  return last = { key, v, label: near[0][1].label, feel, story, clear: !!like || feel > .25 || (keep.length > 0 && (hits.length > 0 || best > .55)), avoid: i => bad.some(([, l]) => l.has(i)), why: t => { const h = hits.filter(([, l]) => l.has(t.at)).sort((a, b) => a[1].size - b[1].size), rare = h.filter(x => x[1].size < M.n * .025); return (rare.length ? rare : h.slice(0, 1)).map(x => x[0]); } };
}
globalThis.Ask = {
  get ready() { return !!M; }, get loading() { return going; }, read, count: s => content(plain(s).replace(NOT, ' ')).length,
  // Called when someone opens Ask or taps into it. People saving data keep the key-word version.
  load() { if (M || going || Date.now() - failed < 30000 || !Catalogue.meta || !Catalogue.meta.ask || (navigator.connection && navigator.connection.saveData)) return; going = true; load().catch(e => { failed = Date.now(); console.warn('Ask is using key words:', e.message); }).then(() => { going = false; told.forEach(f => f()); }); },
  onchange(f) { told.push(f); },
};
}
