// What each mood wants, on the same scale as title tone:
// light funny cosy romantic sad tense action clever wonder weird scary
window.MOODS = {
  tired:    { label: 'Tired',    v: [.9, .6, 1, .1, -.6, -.8, -.3, -.4, 0, -.2, -.8] },
  stressed: { label: 'Stressed', v: [1, .9, .8, .1, -.7, -1, -.2, -.3, .1, 0, -1] },
  down:     { label: 'Down',     v: [.8, .8, 1, .2, -.9, -.6, 0, 0, .4, 0, -.8] },
  happy:    { label: 'Happy',    v: [.7, .9, .4, .2, -.3, -.1, .4, .1, .4, .2, -.3] },
  bored:    { label: 'Bored',    v: [0, .4, -.4, 0, -.2, .7, .9, .3, .3, .8, .2] },
  romantic: { label: 'Romantic', v: [.4, .2, .6, 1.5, 0, -.4, -.4, 0, .1, 0, -.6] },
  curious:  { label: 'Curious',  v: [0, 0, 0, 0, 0, .4, -.1, 1.3, .8, .6, 0] },
};
window.OCCASIONS = ['Date night', 'Quiet night in', 'With friends', 'Family', 'On in the background', 'Sick day'];
window.PLACES = ['Home', 'Cinema', "Friend's place", 'Travelling'];

// Mood matching for Ask. This prototype reads key words; the finished version uses a small language model in the browser.
{
const W = [ // words, tone changes, label
  [/exhaust|tired|sleepy|wrecked|knackered|long day|drained|low effort|switch off|brain off|easy/, [.9,.6,1,0,-.6,-.8,-.3,-.5,0,-.2,-.8], 'easy to watch'],
  [/stress|anxious|overwhelm|exam|burnt|calm|relax|unwind/, [1,.7,1,0,-.6,-1,-.3,-.3,.1,0,-1], 'calming'],
  [/funny|laugh|comedy|silly|hilarious|stupid|dumb|giggle/, [.6,1.7,.1,0,-.3,-.2,0,0,0,.2,-.4], 'funny'],
  [/light|fun\b|cheer|happy|upbeat|feel.?good|wholesome|uplift/, [1.2,.6,.7,.1,-.6,-.5,0,0,.2,0,-.6], 'feel-good'],
  [/cosy|cozy|comfort|warm|blanket|rain|sick|cuddl|snuggl/, [.7,.3,1.6,.3,-.3,-.7,-.4,0,.2,0,-.8], 'cosy'],
  [/roman[ct]|\bdate\b|\blove\b|anniversary|rom.?com/, [.4,.2,.5,1.8,0,-.3,-.3,0,.1,0,-.5], 'romantic'],
  [/cry|sad|emotional|\btears?\b|heartbreak|moving/, [-.4,-.3,.2,.4,1.8,0,-.2,.1,.1,0,-.2], 'a good cry'],
  [/tense|thrill|edge|gripping|suspense|twist/, [-.6,-.2,-.5,0,.1,1.7,.4,.6,0,.2,.4], 'gripping'],
  [/action|explo|fight|adrenaline|fast|chase|epic|\bcars?\b|racing/, [0,.1,-.4,0,0,.6,1.8,0,.4,0,0], 'action'],
  [/smart|clever|think|mind|mystery|puzzle|detective|interesting/, [0,0,0,0,0,.4,0,1.8,.3,.4,0], 'clever'],
  [/magic|beautiful|wonder|fantasy|pretty|visual|gorgeous|dream/, [.1,0,.3,.1,.1,0,.2,.2,1.8,.3,0], 'full of wonder'],
  [/weird|strange|different|unusual|chaotic|unhinged|random|bored/, [0,.4,-.3,0,0,.2,.3,.3,.2,1.7,0], 'something odd'],
  [/scary|horror|creepy|spook|terrif|halloween/, [-.7,-.3,-.7,0,0,.8,.1,.2,0,.4,2], 'scary'],
];
const G = { animated: 'Animation', animation: 'Animation', cartoon: 'Animation', anime: 'Animation', christmas: 'Christmas', sport: 'Sport', musical: 'Music', music: 'Music', 'sci-fi': 'Sci-fi', scifi: 'Sci-fi', space: 'Sci-fi', crime: 'Crime', family: 'Family', romance: 'Romance', thriller: 'Thriller', horror: 'Horror', documentary: 'Documentary', fantasy: 'Fantasy', western: 'Western' };
const L = { korean: 'Korean', kdrama: 'Korean', 'k-drama': 'Korean', japanese: 'Japanese', anime: 'Japanese', hindi: 'Hindi', bollywood: 'Hindi', telugu: 'Telugu', tamil: 'Tamil', malayalam: 'Malayalam', punjabi: 'Punjabi', indian: 'Indian', cantonese: 'Cantonese', mandarin: 'Mandarin', chinese: 'Chinese', 'c-drama': 'Mandarin', malaysian: 'Malay', malay: 'Malay', french: 'French', spanish: 'Spanish' }, GROUP = { Indian: ['Hindi', 'Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Punjabi', 'Bengali', 'Marathi'], Chinese: ['Mandarin', 'Cantonese'] };
window.readMood = text => {
  const s = ' ' + text.toLowerCase() + ' ', v = Array(11).fill(0), tags = [], out = { v: null, tags, genres: [], langs: [], max: 0, type: '' };
  W.forEach(([re, w, label]) => {
    const m = s.match(re); if (!m) return;
    const before = s.slice(Math.max(0, m.index - 16), m.index);
    const no = /\b(not|no|nothing|without|isn'?t|don'?t want|never|hate)\b(?!.*\bbut\b)[^,.]*$/.test(before) || /\b(not|nothing|no) (too|very|at all)? ?$/.test(before);
    w.forEach((x, i) => v[i] += no ? -x : x); tags.push((no ? 'not ' : '') + label);
  });
  Object.entries(G).forEach(([k, g]) => { if (s.includes(k) && !out.genres.includes(g) && !new RegExp(`\\b(not|no|without|never|hate)\\b[^,.]*${k}`).test(s)) { out.genres.push(g); tags.push(g.toLowerCase()); } });
  Object.entries(L).forEach(([k, l]) => { if (new RegExp(`\\b${k}\\b`).test(s) && !tags.includes(l)) { out.langs.push(...(GROUP[l] || [l])); tags.push(l); if (k === 'malaysian') out.malaysian = true; } });
  let m = s.match(/(?:under|less than|below|max|only have|got)\s*(\d+)\s*(h|m)/); if (m) out.max = m[2] === 'h' ? m[1] * 60 : +m[1];
  if (!out.max && /\bshort\b|quick/.test(s)) out.max = 100;
  if (out.max) tags.push(`under ${out.max} min`);
  if (/\b(movies?|films?)\b/.test(s)) { out.type = 'movie'; tags.push('movies'); }
  else if (/\b(tv|shows?|series|episodes?|binge)\b/.test(s)) { out.type = 'tv'; tags.push('shows'); }
  if (v.some(x => x)) out.v = v;
  return out;
};
}
