// The three linked taste profiles.
// A small Gaussian process (a Bayesian model that also reports how unsure it is).
// Four linked "tasks": each person on their own, and each person when watching together.
// Solo ratings mostly move that person and nudge the shared taste; shared ratings do the reverse.
{
const LINK = [[1, .2, .6, .25], [.2, 1, .25, .6], [.6, .25, 1, .5], [.25, .6, .5, 1]];
const bits = n => { n -= n >>> 1 & 0x55555555; n = (n & 0x33333333) + (n >>> 2 & 0x33333333); return Math.imul(n + (n >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24; };
const size = t => t.mins || (t.type === 'tv' ? 45 : 105);
// How different two titles are: genres, tone, language, type, length and year.
const dist = (a, b) => {
  let s = .81 * bits(a.mask ^ b.mask) + (a.lang === b.lang ? 0 : .405) + (a.type === b.type ? 0 : .25) + ((size(a) - size(b)) / 120) ** 2 + ((a.year - b.year) / 20) ** 2;
  for (let i = 0; i < 11; i++) { const d = a.tone[i] - b.tone[i]; s += 2.25 * d * d; } return s;
};
const kx = (a, b) => Math.exp(-dist(a, b) / 7);
// How close one rated title is to every title in the catalogue. This never changes, so it is worked out once per
// rated title and kept: a new rating, viewer or mood then costs a few milliseconds instead of starting again.
const columns = new Map();
const column = t => { let c = columns.get(t); if (!c) { c = new Float32Array(TITLES.length); for (let i = 0; i < c.length; i++) c[i] = kx(t, TITLES[i]); columns.set(t, c); } return c; };
let waiting = [];
// Works those out in spare moments, so the first page is ready by the time someone picks who is watching.
const warm = () => { if (!waiting.length) return; const end = performance.now() + 12; while (waiting.length && performance.now() < end) column(waiting.pop()); setTimeout(warm, 4); };
const cos = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] ** 2; y += b[i] ** 2; } return x && y ? d / Math.sqrt(x * y) : 0; };
const km = (a, b) => { if (!a && !b) return 1; if (!a || !b) return .55; return .25 + .75 * Math.max(0, cos(a, b)); };
// Before any ratings, expect people to like what is well regarded a little more.
const priorLike = t => .6 + (t.q - .6) * .35;

function fit(obs, noise, amp, withMood) {
  const n = obs.length, K = [];
  for (let i = 0; i < n; i++) { K[i] = new Float64Array(i + 1); for (let j = 0; j <= i; j++) K[i][j] = amp * LINK[obs[i].task][obs[j].task] * kx(obs[i].t, obs[j].t) * (withMood ? km(obs[i].mood, obs[j].mood) : 1) + (i === j ? noise : 0); }
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = K[i][j]; for (let m = 0; m < j; m++) s -= K[i][m] * K[j][m];
    K[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-9)) : s / K[j][j];
  }
  const fwd = b => { const z = new Float64Array(n); for (let i = 0; i < n; i++) { let s = b[i]; for (let m = 0; m < i; m++) s -= K[i][m] * z[m]; z[i] = s / K[i][i]; } return z; };
  const y = fwd(obs.map(o => o.y)), a = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let m = i + 1; m < n; m++) s -= K[m][i] * a[m]; a[i] = s / K[i][i]; }
  return {
    weights: LINK.map(row => Float64Array.from(obs, (o, i) => amp * row[o.task] * a[i])),
    sd(t, task) { const kq = Float64Array.from(obs, o => amp * LINK[task][o.task] * kx(o.t, t)); let v = amp; fwd(kq).forEach(x => v -= x * x); return Math.sqrt(Math.max(v, 0)); },
    because(t, task) { let best = null, bw = 0; obs.forEach(o => { if (o.up > .12 && o.t !== t) { const w = amp * LINK[task][o.task] * kx(o.t, t) * o.up; if (w > bw) { bw = w; best = o.t; } } }); return bw > .0045 ? best : null; },
  };
}
// How well a title suits a mood before we've learned anything: compare its tone with what the mood wants.
const priorFit = (t, mood) => { if (!mood) return .6; let s = 0, w = 0; for (let i = 0; i < 11; i++) { s += mood[i] * (t.tone[i] - .4); w += Math.abs(mood[i]); } return .5 + .48 * Math.tanh(2.1 * s / (w || 1)); };
const clamp = x => Math.max(.02, Math.min(.98, x));

window.Taste = {
  build(quick, diary) {
    const like = [], suit = [];
    ['p1', 'p2'].forEach((p, pi) => {
      Object.entries(quick[p] || {}).forEach(([id, v]) => { const t = Catalogue.get(id); if (t && v != null) like.push({ t, task: pi, y: v - priorLike(t), up: v - .6 }); });
    });
    diary.forEach(e => {
      const t = Catalogue.get(e.title); if (!t) return;
      ['p1', 'p2'].forEach((p, pi) => {
        const r = e.ratings[p]; if (!r) return;
        const task = e.who === 'both' ? pi + 2 : pi, mood = e.moodBefore ? MOODS[e.moodBefore].v : null, v = r.like / 100;
        like.push({ t, task, y: v - priorLike(t), up: v - .6 });
        suit.push({ t, task, mood, y: r.fit / 100 - priorFit(t, mood) });
      });
    });
    waiting = [...new Set(like.map(o => o.t))].filter(t => !columns.has(t));
    const L = like.length ? fit(like, .02, .07, false) : null, S = suit.length ? fit(suit, .03, .06, true) : null;
    // The learned part of the score for the whole catalogue at once, for one task (and mood).
    const sums = new Map();
    const learned = (model, obs, task, mood) => {
      const key = `${model === L ? 'like' : 'fit'}${task}${mood || ''}`; if (sums.has(key)) return sums.get(key);
      const w = Float64Array.from(obs, (o, i) => model.weights[task][i] * (model === S ? km(o.mood, mood) : 1)), out = new Float64Array(TITLES.length);
      obs.forEach((o, i) => { const c = column(o.t), v = w[i]; for (let n = 0; n < out.length; n++) out[n] += c[n] * v; });
      const f = { out, one: t => obs.reduce((m, o, i) => m + kx(o.t, t) * w[i], 0) }; sums.set(key, f); return f;
    };
    const both = v => v.length > 1 ? .25 * (v[0] + v[1]) + .5 * Math.min(v[0], v[1]) : v[0]; // favours what neither would dislike
    // sd and because cost more, so they are only worked out when something asks for them.
    class Score {
      constructor(t, tasks, like, fit, total) { this.t = t; this.tasks = tasks; this.like = like; this.fit = fit; this.total = total; }
      get sd() { return L ? this.tasks.reduce((s, k) => s + L.sd(this.t, k), 0) / this.tasks.length : .26; }
      get because() { for (const k of L ? this.tasks : []) { const b = L.because(this.t, k); if (b) return b; } return null; }
    }
    return {
      n: like.length,
      score(t, who, mood) {
        const tasks = who === 'both' ? [2, 3] : [who === 'p1' ? 0 : 1], at = f => t.at == null ? f.one(t) : f.out[t.at], m0 = priorLike(t), f0 = priorFit(t, mood);
        const a = both(tasks.map(k => clamp(m0 + (L ? at(learned(L, like, k)) : 0)))), f = both(tasks.map(k => clamp(f0 + (S ? at(learned(S, suit, k, mood)) : 0))));
        return new Score(t, tasks, a, f, mood ? .5 * a + .5 * f : a * .85 + .15 * f);
      },
    };
  },
  cos, warm,
};
}
