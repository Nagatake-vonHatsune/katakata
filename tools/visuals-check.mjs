// Checks content/visuals/bacaan.json (src/core/visuals.ts, docs/visuals.md): every key is a chapter with a reading, every
// entry has alt text in ja, en and ms, and a ready entry has both WebP files (under 250 KB) in public/visuals/bacaan/.
import fs from 'node:fs';
import path from 'node:path';

const LANGS = ['ja', 'en', 'ms'];
const WIDTHS = [640, 1280];

export function checkVisuals(root = path.resolve(import.meta.dirname, '..')) {
  const errors = [];
  const file = path.join(root, 'content', 'visuals', 'bacaan.json');
  if (!fs.existsSync(file)) return { errors, total: 0, ready: 0 };
  const m = JSON.parse(fs.readFileSync(file, 'utf8'));
  const dir = path.join(root, 'public', 'visuals', 'bacaan');
  let ready = 0;
  for (const [ch, v] of Object.entries(m.chapters ?? {})) {
    const w = `content/visuals/bacaan.json "${ch}"`;
    const reading = path.join(root, 'content', 'bacaan', `c${String(ch).padStart(2, '0')}.json`);
    if (!fs.existsSync(reading)) errors.push(`${w}: no reading content/bacaan/c${String(ch).padStart(2, '0')}.json`);
    if (!/^[a-z0-9_-]+$/.test(v.file ?? '')) errors.push(`${w}: file "${v.file}" must be lowercase letters, digits, _ or -`);
    for (const l of LANGS) if (!String(v.alt?.[l] ?? '').trim()) errors.push(`${w}: no alt text in "${l}"`);
    if (v.ready) {
      ready++;
      for (const width of WIDTHS) {
        const f = path.join(dir, `${v.file}-${width}.webp`);
        if (!fs.existsSync(f)) errors.push(`${w}: ready, but public/visuals/bacaan/${v.file}-${width}.webp is missing`);
        else if (fs.statSync(f).size > 250 * 1024) errors.push(`${w}: ${v.file}-${width}.webp is over 250 KB`);
      }
    }
  }
  return { errors, total: Object.keys(m.chapters ?? {}).length, ready };
}
