// Makes the files Ask reads in the browser: the model, made smaller, and every main title's place in it.
// The model is potion-base-4M by Minish (MIT licence): https://huggingface.co/minishlab/potion-base-4M
import fs from 'node:fs'; import crypto from 'node:crypto'; import '../js/ask.js';
const { words, single, pieces, vector } = globalThis.AskText;
const FROM = 'https://huggingface.co/minishlab/potion-base-4M/resolve/9b3cff412d30be9ae8603fe10224c224f3401869/', SUM = { 'model.safetensors': '8a7140edd17ffab30ddcff1135eda127df57abfae856203dbd7b3d061295c31a', 'tokenizer.json': 'e67e803f624fb4d67dea1c730d06e1067e1b14d830e2c2202569e3ef0f70bb50' };
const LICENCE = 'The model in this folder is made from potion-base-4M.\n\nMIT License\n\nCopyright (c) 2024 Thomas van Dongen\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.\n';
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
async function get(f) { for (let go = 0; ; go++) try { const r = await fetch(FROM + f, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw Error(`${f} ${r.status}`); const b = Buffer.from(await r.arrayBuffer()); if (hash(b) !== SUM[f]) throw Error(`${f} isn't the file expected`); return b; } catch (e) { if (go > 2) throw e; await new Promise(r => setTimeout(r, 2000 * 2 ** go)); } }
const textOf = t => [t.title, t.overview, t.tagline, (t.keywords || []).slice(0, 24).join(', '), t.genres.join(', ')].filter(Boolean).join('. ');

// list must be in the same order as the published titles.
export async function askFiles(list, out) {
  const [weights, tok] = await Promise.all([get('model.safetensors'), get('tokenizer.json')]), n = Number(weights.readBigUInt64LE(0)), head = JSON.parse(weights.subarray(8, 8 + n)), e = head.embeddings, [V, D] = e.shape;
  const full = new Float32Array(weights.buffer.slice(weights.byteOffset + 8 + n + e.data_offsets[0], weights.byteOffset + 8 + n + e.data_offsets[1])), names = []; Object.entries(JSON.parse(tok).model.vocab).forEach(([w, i]) => names[i] = w);
  if (e.dtype !== 'F32' || names.length !== V || names.some(w => w.includes('\n'))) throw Error('The model is not laid out as expected');
  // One byte for each number instead of four, with a scale for each word.
  const scale = new Float32Array(V), table = new Int8Array(V * D); for (let i = 0; i < V; i++) { let m = 0; for (let j = 0; j < D; j++) m = Math.max(m, Math.abs(full[i * D + j])); scale[i] = m / 127; for (let j = 0; j < D; j++) table[i * D + j] = m ? Math.round(full[i * D + j] / m * 127) : 0; }
  const model = { dims: D, vocab: new Map(names.map((w, i) => [w, i])), scale, table }, titles = new Int8Array(list.length * D), found = Array.from({ length: V }, () => []);
  list.forEach((t, i) => { const s = textOf(t), v = vector(s, model), m = Math.max(...v.map(Math.abs)) || 1; v.forEach((x, j) => titles[i * D + j] = Math.round(x / m * 127)); new Set(words(s).filter(w => /[\p{L}\p{N}]/u.test(w)).flatMap(w => pieces(single(w), model.vocab))).forEach(id => found[id].push(i)); });
  // For each piece of a word, the titles that contain it, as gaps between their positions. Very common ones say nothing, so they're left out.
  const bytes = [], num = x => { while (x > 127) { bytes.push(x % 128 + 128); x = Math.floor(x / 128); } bytes.push(x); };
  found.forEach(l => { if (l.length > list.length * .2) l = []; num(l.length); let at = 0; l.forEach(i => { num(i - at); at = i; }); });
  fs.mkdirSync(`${out}/ask`, { recursive: true }); const save = (name, ext, b) => { const f = `${name}-${hash(b).slice(0, 10)}.${ext}`; fs.writeFileSync(`${out}/ask/${f}`, b); return f; };
  fs.writeFileSync(`${out}/ask/licence.txt`, LICENCE);
  const a = { dims: D, model: save('model', 'bin', Buffer.concat([Buffer.from(scale.buffer), Buffer.from(table.buffer)])), vocab: save('vocab', 'txt', Buffer.from(names.join('\n'))), titles: save('titles', 'bin', Buffer.from(titles.buffer)), words: save('words', 'bin', Buffer.from(bytes)) };
  console.log('Ask files', ['model', 'vocab', 'titles', 'words'].map(k => `${k} ${(fs.statSync(`${out}/ask/${a[k]}`).size / 1e6).toFixed(2)} MB`).join(', ')); return a;
}
