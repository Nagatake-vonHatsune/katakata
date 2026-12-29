#!/usr/bin/env node
// Puts the tile cuts (‿) into the Japanese course's content: before the first particle or です of every phrase, where
// tools/ja-reader.mjs reads one. `node tools/ja-cuts.mjs --write` after writing content; content:check fails on a cut out of place.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gateFor, loadCourse, ROOT } from './course-check.mjs';

const lang = 'ja';
const c = loadCourse(lang);
const gate = gateFor(c.rules, c.packs.sort((a, b) => a.chapter - b.chapter));
const cut = (s) => gate.cut(s);
const spans = (m) => {
  for (const l of ['en', 'ms']) if (m?.[l]) m[l] = m[l].replace(/«([^«»]+)»/g, (_, s) => `«${cut(s)}»`);
};
const each = (x, f) => {
  if (!x || typeof x !== 'object') return;
  f(x);
  for (const v of Object.values(x)) each(v, f);
};
for (const p of c.packs) {
  for (const f of p.patterns) for (const s of f.sentences) s.text = cut(s.text);
  for (const l of p.dialogue.lines) for (const x of [l, ...(l.wrong ?? [])]) x.text = cut(x.text);
}
// A ⚡ stage is read with its own words and those of the chapters up to it.
for (const x of c.stretch) {
  const own = gateFor(c.rules, [...c.packs.filter((p) => p.chapter <= x.chapter), x]);
  for (const p of x.patterns) for (const s of p.sentences) s.text = own.cut(s.text);
  for (const l of x.dialogue.lines) for (const y of [l, ...(l.wrong ?? [])]) y.text = own.cut(y.text);
}
for (const r of c.readings) each(r, (x) => typeof x.text === 'string' && (x.text = cut(x.text)));
for (const d of c.drills)
  for (const s of d.steps)
    for (const it of s.items) {
      it.gap = gate.cutParts(it.gap);
      it.wrong.forEach((w) => (w[0] = cut(w[0])));
      (it.slips ?? []).forEach((w) => (w[0] = cut(w[0])));
      if (it.ask) it.ask = cut(it.ask);
      if (it.alts) it.alts = it.alts.map(cut);
    }
for (const g of c.pages) {
  for (const n of g.grammar) {
    n.title = cut(n.title);
    for (const q of n.qa) [q.a, q.b] = [cut(q.a), cut(q.b)];
  }
  for (const s of g.sounds) s.lines = s.lines.map(cut);
  for (const l of g.conversation.lines) l.text = cut(l.text);
  g.writing.model = cut(g.writing.model);
  for (const x of g.test) {
    const [a, b] = x.prompt.split('___');
    const [p, q, r] = gate.cutParts([a, x.answer, b]);
    x.prompt = `${p}___${r}`;
    x.answer = q;
  }
  each(g, (x) => typeof x.en === 'string' && spans(x));
}
let n = 0;
for (const { _file, ...x } of [...c.packs, ...c.stretch, ...c.readings, ...c.drills, ...c.pages]) {
  const f = join(ROOT, _file);
  const was = readFileSync(f, 'utf8');
  const now = JSON.stringify(x, null, was.startsWith('{\n  ') ? 2 : 1) + '\n';
  if (now === was) continue;
  n++;
  if (process.argv.includes('--write')) writeFileSync(f, now);
}
console.log(`${n} file(s) ${process.argv.includes('--write') ? 'changed' : 'to change'}`);
if (n && !process.argv.includes('--write')) process.exit(1);
