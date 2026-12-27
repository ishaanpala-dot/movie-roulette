// The three linked taste profiles.
// A small Gaussian process (a Bayesian model that also reports how unsure it is).
// Four linked "tasks": each person on their own, and each person when watching together.
// Solo ratings mostly move that person and nudge the shared taste; shared ratings do the reverse.
{
const GENRES = [...new Set(TITLES.flatMap(t => t.genres))];
const LANGS = [...new Set(TITLES.map(t => t.lang))];
const feat = t => {
  const v = [];
  GENRES.forEach(g => v.push(t.genres.includes(g) ? .9 : 0));
  t.tone.forEach(x => v.push((x - .4) * 1.5));
  LANGS.forEach(l => v.push(t.lang === l ? .45 : 0));
  v.push(t.type === 'tv' ? .5 : 0, (t.mins - 100) / 120, (t.year - 2015) / 20);
  return v;
};
TITLES.forEach(t => t.f = feat(t));
const TASKS = ['p1', 'p2', 'p1+', 'p2+'];
const LINK = [[1, .2, .6, .25], [.2, 1, .25, .6], [.6, .25, 1, .5], [.25, .6, .5, 1]];
const dist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return s; };
const kx = (a, b) => Math.exp(-dist(a.f, b.f) / 7);
const km = (a, b) => { if (!a && !b) return 1; if (!a || !b) return .55; return .25 + .75 * Math.max(0, cos(a, b)); };
const cos = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] ** 2; y += b[i] ** 2; } return x && y ? d / Math.sqrt(x * y) : 0; };

function fit(obs, noise, amp, withMood) {
  const n = obs.length, K = [];
  const k = (p, q) => amp * LINK[p.task][q.task] * kx(p.t, q.t) * (withMood ? km(p.mood, q.mood) : 1);
  for (let i = 0; i < n; i++) { K[i] = []; for (let j = 0; j <= i; j++) K[i][j] = k(obs[i], obs[j]) + (i === j ? noise : 0); }
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = K[i][j]; for (let m = 0; m < j; m++) s -= K[i][m] * K[j][m];
    K[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-9)) : s / K[j][j];
  }
  const fwd = b => { const z = []; for (let i = 0; i < n; i++) { let s = b[i]; for (let m = 0; m < i; m++) s -= K[i][m] * z[m]; z[i] = s / K[i][i]; } return z; };
  const y = fwd(obs.map(o => o.y)), a = [];
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let m = i + 1; m < n; m++) s -= K[m][i] * a[m]; a[i] = s / K[i][i]; }
  return q => {
    const kq = obs.map(o => k(o, q)); let m = 0; kq.forEach((v, i) => m += v * a[i]);
    const z = fwd(kq); let v = amp; z.forEach(x => v -= x * x);
    let best = null, bw = 0; kq.forEach((w, i) => { if (obs[i].y > .12 && obs[i].t !== q.t && w * obs[i].y > bw) { bw = w * obs[i].y; best = obs[i].t; } });
    return { m, sd: Math.sqrt(Math.max(v, 0)), because: bw > .006 ? best : null };
  };
}
// How well a title suits a mood before we've learned anything: compare its tone with what the mood wants.
const priorFit = (t, mood) => { if (!mood) return .6; let s = 0, w = 0; mood.forEach((m, i) => { s += m * (t.tone[i] - .4); w += Math.abs(m); }); return .5 + .48 * Math.tanh(2.1 * s / (w || 1)); };

window.Taste = {
  build(quick, diary) {
    const like = [], suit = [];
    ['p1', 'p2'].forEach((p, pi) => {
      Object.entries(quick[p] || {}).forEach(([id, v]) => { const t = TITLES.find(x => x.id === id); if (t && v != null) like.push({ t, task: pi, y: v - .6 }); });
    });
    diary.forEach(e => {
      const t = TITLES.find(x => x.id === e.title); if (!t) return;
      ['p1', 'p2'].forEach((p, pi) => {
        const r = e.ratings[p]; if (!r) return;
        const task = e.who === 'both' ? pi + 2 : pi, mood = e.moodBefore ? MOODS[e.moodBefore].v : null;
        like.push({ t, task, y: r.like / 100 - .6 });
        suit.push({ t, task, mood, y: r.fit / 100 - priorFit(t, mood) });
      });
    });
    const L = like.length ? fit(like, .02, .07, false) : null, S = suit.length ? fit(suit, .03, .06, true) : null;
    const clamp = x => Math.max(.02, Math.min(.98, x));
    return {
      n: like.length,
      score(t, who, mood) {
        const one = task => {
          const l = L ? L({ t, task }) : { m: 0, sd: .26, because: null };
          const s = S ? S({ t, task, mood }) : { m: 0 };
          return { like: clamp(.6 + l.m), sd: l.sd, fit: clamp(priorFit(t, mood) + s.m), because: l.because };
        };
        let r;
        if (who === 'both') {
          const a = one(2), b = one(3), mix = k => .5 * (a[k] + b[k]) / 2 + .5 * Math.min(a[k], b[k]);
          r = { like: mix('like'), fit: mix('fit'), sd: (a.sd + b.sd) / 2, because: a.because || b.because };
        } else r = one(who === 'p1' ? 0 : 1);
        r.total = mood ? .5 * r.like + .5 * r.fit : r.like * .85 + .15 * r.fit;
        return r;
      },
    };
  },
  cos,
};
}
