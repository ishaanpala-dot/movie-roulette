// For working on the site locally: copies the published catalogue into data/. Usage: node catalogue/get-data.mjs
import fs from 'node:fs'; import { execSync } from 'node:child_process';
const [, owner, repo] = execSync('git remote get-url origin').toString().trim().match(/github\.com[/:]([^/]+)\/(.+?)(?:\.git)?$/), base = `https://${owner}.github.io/${repo}/data/`;
const get = async f => { const r = await fetch(base + f); if (!r.ok) throw Error(`${f}: ${r.status}`); fs.writeFileSync(`data/${f}`, Buffer.from(await r.arrayBuffer())); };
fs.mkdirSync('data/about', { recursive: true }); await get('meta.json');
const meta = JSON.parse(fs.readFileSync('data/meta.json')), files = [...meta.parts, ...(meta.older || []), 'search.json', ...Array.from({ length: 256 }, (_, i) => `about/${i}.json`)];
for (let i = 0; i < files.length; i += 12) await Promise.all(files.slice(i, i + 12).map(get));
console.log(`Saved ${files.length + 1} files to data/`);
