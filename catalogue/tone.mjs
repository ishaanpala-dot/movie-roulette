// Works out each title's tone from its genres, keywords and overview.
// Order: light funny cosy romantic sad tense action clever wonder weird scary (0 to 1 each).
// Three clues are added up: what the genres suggest, what the keywords say, and how close the text is in meaning to a description of each tone.
import { pipeline } from '@huggingface/transformers';
export const TONES = ['light', 'funny', 'cosy', 'romantic', 'sad', 'tense', 'action', 'clever', 'wonder', 'weird', 'scary'];
const BASE = [.38, .25, .24, .12, .3, .38, .22, .4, .25, .25, .06];
const GENRE = { //      light funny cosy  rom   sad   tense action clever wonder weird scary
  Comedy:             [ .28,  .52,  .15,  .02, -.14, -.18, -.02,  .0,  -.04,  .05, -.05],
  Family:             [ .22,  .08,  .28, -.04, -.03, -.16,  .0,  -.05,  .16, -.04, -.05],
  Animation:          [ .12,  .1,   .12, -.03, -.02, -.08,  .1,   .0,   .26,  .08, -.03],
  Romance:            [ .1,   .03,  .16,  .66,  .08, -.18, -.12, -.05,  .03, -.04, -.05],
  Drama:              [-.1,  -.12,  .0,   .04,  .22,  .04, -.08,  .1,  -.03, -.04, -.02],
  Action:             [-.08, -.02, -.12, -.03, -.03,  .2,   .56, -.05,  .06,  .0,   .02],
  Adventure:          [ .06,  .02,  .02, -.02, -.03,  .06,  .28,  .0,   .26,  .04,  .0],
  Fantasy:            [ .02,  .0,   .04,  .02,  .0,   .02,  .1,   .0,   .42,  .18,  .04],
  'Sci-fi':           [-.06, -.02, -.08, -.02,  .0,   .14,  .16,  .22,  .3,   .18,  .06],
  Thriller:           [-.26, -.18, -.24, -.05,  .04,  .42,  .1,   .12, -.08,  .02,  .16],
  Horror:             [-.36, -.18, -.32, -.08,  .02,  .4,   .06,  .0,  -.02,  .2,   .84],
  Mystery:            [-.12, -.08, -.08, -.03,  .02,  .28,  .0,   .34,  .0,   .08,  .1],
  Crime:              [-.14, -.05, -.14, -.05,  .04,  .24,  .16,  .16, -.12, -.02,  .03],
  War:                [-.28, -.18, -.2,  -.02,  .3,   .3,   .3,   .08, -.06, -.06,  .06],
  History:            [-.14, -.12, -.04,  .0,   .16,  .08,  .02,  .18,  .0,  -.06,  .0],
  Western:            [-.1,  -.05, -.08, -.02,  .04,  .2,   .3,   .04,  .0,   .0,   .0],
  Music:              [ .14,  .03,  .1,   .08,  .02, -.12, -.08,  .0,   .12,  .0,  -.03],
  Sport:              [ .04,  .0,   .02, -.02,  .08,  .16,  .24,  .02,  .02, -.04, -.03],
  Christmas:          [ .24,  .08,  .5,   .06, -.02, -.18, -.04, -.06,  .16,  .0,  -.05],
  Documentary:        [-.06, -.12,  .0,  -.06,  .06, -.04, -.1,   .3,   .06, -.02, -.02],
  Reality:            [ .3,   .15,  .12,  .0,  -.12, -.08, -.02, -.1,  -.1,   .0,  -.05],
};
// Keywords on TMDB include moods ("cheerful", "suspenseful") as well as subjects.
const WORDS = [
  [/\b(cheerful|lighthearted|light-hearted|joyful|joyous|playful|whimsical|feel-?good|optimistic|exuberant|upbeat|celebratory|carefree)\b/, { light: .3, cosy: .14, sad: -.1, tense: -.1 }],
  [/\b(hilarious|amused|comedic|slapstick|spoof|parody|satire|satirical|sitcom|stand-?up|absurd|farcical|witty|buddy comedy|dark comedy|black comedy|mockumentary|raunchy|gross out)\b/, { funny: .26 }],
  [/\b(heartwarming|comforting|gentle|relaxed|calm|sentimental|slice of life|iyashikei|cozy|cosy|small town|friendship|found family|family relationships|hopeful|tender|baking|cooking)\b/, { cosy: .2, light: .07, tense: -.05 }],
  [/\b(romantic|romance|love story|falling in love|first love|love at first sight|love triangle|rom-?com|romcom|wedding|star-?crossed|soulmates|enemies to lovers|fake relationship|shoujo|boys'? love|girls'? love)\b/, { romantic: .24 }],
  [/\b(tragic|tragedy|melancholy|melancholic|sad|depressing|heartbreaking|grief|loss of loved one|death of|terminal illness|cancer|dying|suicide|depress\w*|mourning|holocaust|widow\w*|bittersweet|abuse|orphan|emotional|loneliness|lonely \w+)\b/, { sad: .22, light: -.12, funny: -.04 }],
  [/\b(spoof|parody|slapstick comedy|slapstick|action comedy|horror comedy|comedy horror|bumbling \w+)\b/, { tense: -.2, light: .12, scary: -.14, action: -.06 }],
  [/\b(disaster|catastrophe|nuclear\b[\w ]*|terrorism|pandemic|epidemic|genocide|war crimes?|true crime|torture|plane crash|shipwreck|execution|massacre|school shooting)\b/, { tense: .24, sad: .13, light: -.15, scary: .1, funny: -.06 }],
  [/\b(sitcom|workplace comedy|whodunit|murder mystery|musical|children'?s? (book|cartoon)|dog|bakery|village)\b/, { cosy: .12 }],
  [/\b(dark fantasy|dystopia|post-apocalyptic future|domestic abuse|child abuse|rape|slavery|racism|bullying|trauma|drug addiction|mental illness|death in family|death of \w+|killed in action|war)\b/, { sad: .14, light: -.14, cosy: -.06 }],
  [/\b(biography|based on true story|courtroom drama|politics|investigative journalis\w+|historical fiction)\b/, { clever: .08, light: -.06, wonder: -.03 }],
  [/\b(suspenseful|suspense|tense|intense|anxious|ominous|survival|hostage|serial killer|cat and mouse|race against time|conspiracy|psychological thriller|neo-noir|kidnapping|nervous|urgent|dramatic|desperate|revenge)\b/, { tense: .17, light: -.07, cosy: -.07 }],
  [/\b(martial arts|superhero|car chase|gunfight|shootout|explosion|battle|heist|sword fight|kung fu|assassin|aggressive|fighting|shounen|mecha|street racing|car race|swordplay|based on comic|mercenary)\b/, { action: .2 }],
  [/\b(complex|cerebral|philosophical|thoughtful|whodunit|detective|investigation|plot twist|mind-?bending|genius|time loop|nonlinear timeline|political|courtroom|chess|scientist|provocative|critical|informative|thought-provoking|mathematics|lawyer|artificial intelligence)\b/, { clever: .19 }],
  [/\b(magic|magical|awestruck|wonder|space|outer space|dragon|fairy tale|mythology|epic|parallel world|isekai|time travel|enchant\w*|wizard|alien|inspirational|adventurous|spirit|ghibli|fantasy world)\b/, { wonder: .18 }],
  [/\b(surreal\w*|bizarre|weird|strange|quirky|eccentric|absurdis[mt]|cult film|offbeat|dreamlike|experimental|dark comedy|multiverse|time loop|parallel universe|grotesque|psychedelic|anthropomorphism|alternate reality)\b/, { weird: .22 }],
  [/\b(horror|frightened|terrifying|horrified|scary|haunted|ghost|demon|zombie|slasher|gore|supernatural horror|body horror|monster|possession|creature|vampire|disturb\w*|jump scare|evil spirit|killer)\b/, { scary: .16, cosy: -.08, light: -.06 }],
];
const MEANING = [ // [like this, unlike this]
  ['a light, cheerful, feel-good story with a happy, carefree spirit', 'a bleak, heavy, disturbing story about suffering'],
  ['a hilarious comedy full of jokes, silly mishaps and awkward situations', 'a serious, solemn drama'],
  ['a warm, gentle, comforting story about friends, family and home', 'a cold, violent and brutal story'],
  ['a love story about two people falling in love', 'a story with no romance, about work, war or crime'],
  ['a heartbreaking story about grief, loss and death that makes you cry', 'a cheerful comedy with nothing sad in it'],
  ['a gripping, suspenseful thriller where lives are in danger', 'a calm, relaxed story where nothing bad happens'],
  ['an action film with fights, chases, battles and explosions', 'a quiet story about conversations and relationships'],
  ['a clever, intricate mystery or thought-provoking story of ideas and brilliant minds', 'a simple, silly story'],
  ['a magical, wondrous adventure in a beautiful fantasy world or in space', 'an ordinary realistic story of daily life'],
  ['a strange, surreal, bizarre and offbeat story', 'a conventional, familiar story'],
  ['a terrifying horror story with monsters, ghosts or a killer', 'a sweet and harmless story for children'],
];
export const MODEL = 'Xenova/all-MiniLM-L6-v2';
export async function embedder() { const run = await pipeline('feature-extraction', MODEL, { dtype: 'q8' }); return async texts => { const t = await run(texts, { pooling: 'mean', normalize: true }), n = t.dims[1]; return texts.map((_, i) => Array.from(t.data.slice(i * n, i * n + n))); }; }
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), clamp = x => Math.max(0, Math.min(1, x));
export async function anchors(embed) { const v = await embed(MEANING.flat()); return MEANING.map((_, i) => v[2 * i].map((x, j) => x - v[2 * i + 1][j])); }
export const textOf = t => [t.overview, t.tagline, (t.keywords || []).slice(0, 14).join(', ')].filter(Boolean).join(' ');
export const WEIGHT = { genre: 1, words: 1, meaning: .06 };
// Closeness only means something compared with other titles, so it is measured against the average (stats).
export function stats(sims) { return TONES.map((_, i) => { const c = sims.map(s => s[i]), m = c.reduce((a, b) => a + b, 0) / c.length; return [m, Math.sqrt(c.reduce((a, b) => a + (b - m) ** 2, 0) / c.length) || 1]; }); }
export const closeness = (vec, anc) => anc.map(a => dot(vec, a));
export function tone(t, sim, st, w = WEIGHT) {
  const out = [...BASE], g = t.genres.filter(x => GENRE[x]), share = g.length > 3 ? 3 / g.length : 1;
  g.forEach(x => GENRE[x].forEach((v, i) => out[i] += w.genre * share * v));
  const keys = (t.keywords || []).join(' | ').toLowerCase(), add = {};
  WORDS.forEach(([re, effect]) => { const n = new Set(keys.match(new RegExp(re.source, 'g')) || []).size; if (n) Object.entries(effect).forEach(([k, v]) => add[k] = (add[k] || 0) + v * Math.min(1.6, 1 + (n - 1) * .3)); });
  Object.entries(add).forEach(([k, v]) => out[TONES.indexOf(k)] += w.words * v);
  if (sim) sim.forEach((s, i) => out[i] += w.meaning * Math.max(-2.5, Math.min(2.5, (s - st[i][0]) / st[i][1])));
  return out.map(clamp);
}
