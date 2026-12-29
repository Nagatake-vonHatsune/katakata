#!/usr/bin/env node
// The drills and teacher pages of the Malay chapters from Stage 3 on (content/ms/latihan/cNN.json, content/ms/guru/cNN.json), part of
// `npm run content:check`. Chapters 1 to 18 have trainers in code and the Guru files ported from Cikgu Sensai (content/guru/ms); a later
// chapter uses the lighter formats of the English and Japanese courses, so new chapters need content only. The shape checks are the ones
// of tools/course-check.mjs; every Malay string is held to its chapter by the Malay stage checker (tools/stage-rules.mjs), with every
// check blocking, as in the Kelas packs. `node tools/ms-course-check.mjs` runs it alone.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { guardChapter, packSegments, STAGE3_FROM } from './affix-guard.mjs';
import { drillFill, drillProblems, pageProblems } from './course-check.mjs';
import { Checker } from './stage-rules.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (dir) => {
  const d = join(ROOT, 'content', 'ms', dir);
  return existsSync(d)
    ? readdirSync(d).filter((f) => f.endsWith('.json')).sort().map((f) => ({ ...JSON.parse(readFileSync(join(d, f), 'utf8')), _file: `content/ms/${dir}/${f}` }))
    : [];
};

/** The findings of some Malay strings at a chapter, after the core packs up to it. */
export function malayFindings(packs, segs, chapter, checker = new Checker()) {
  const core = packs.filter((p) => p.kind !== 'stretch' && guardChapter(p) !== null && guardChapter(p) <= chapter).sort((a, b) => a.chapter - b.chapter);
  const r = checker.inspect([...core.flatMap(packSegments), ...segs]);
  const units = new Set(segs.map((s) => s.unit));
  return [...Object.values(r.violations), ...Object.values(r.ledger_gaps)]
    .filter((e) => units.has(e.unit))
    .flatMap((e) => e.evidence.map((ev) => `${ev.source}: ${e.check} «${e.term}» in «${ev.text}»: ${e.reasons.join(' ')}`));
}

/** @param {any[]} packs the Malay packs @param {{drills?: any[], pages?: any[]}} [opts] */
export function malayCourse(packs, opts = {}) {
  const drills = opts.drills ?? read('latihan');
  const pages = opts.pages ?? read('guru');
  const errors = [];
  const segs = new Map();
  const add = (chapter, file, at, text, kind) => {
    if (!segs.has(chapter)) segs.set(chapter, []);
    segs.get(chapter).push({ unit: file, chapter, source: `${file} ${at}`, text, kind, ...(kind === 'test' ? { field: 'prompt' } : {}), extension: true });
  };
  const check = (file, chapter, at, text) => add(chapter, file, at, text, 'model');
  for (const d of [...drills, ...pages]) if (d.chapter < STAGE3_FROM) errors.push(`${d._file}: chapters before ${STAGE3_FROM} use the trainers and content/guru/ms`);
  errors.push(...drillProblems('ms', drills, { unknown: () => [] }, check, ROOT));
  for (const d of drills)
    for (const s of d.steps ?? [])
      for (const it of s.items) {
        add(d.chapter, d._file, `step ${s.id} cue`, it.meaning.ms, 'model');
        for (const [w] of it.wrong) add(d.chapter, d._file, `step ${s.id} wrong answer`, drillFill(it, w), 'test');
        for (const w of s.decoys) add(d.chapter, d._file, `step ${s.id} decoy`, w, 'test');
      }
  // A page names its patterns «f01»; the Malay pack calls them frames.
  const shaped = packs.filter((p) => p.kind === 'kelas').map((p) => ({ chapter: p.chapter, patterns: p.frames ?? [] }));
  errors.push(...pageProblems('ms', pages, shaped, drills, check, ROOT));
  const checker = new Checker();
  for (const [chapter, list] of segs) errors.push(...new Set(malayFindings(packs, list, chapter, checker)));
  return { errors, drills, pages, segments: [...segs.values()].reduce((n, s) => n + s.length, 0) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const packs = [...read('kelas'), ...read('dunia')];
  const r = malayCourse(packs);
  console.log(`Malay course format: ${r.drills.length} drill pack(s), ${r.pages.length} teacher page(s), ${r.segments} Malay segments checked`);
  if (r.errors.length) {
    console.error(r.errors.map((e) => `  ✗ ${e}`).join('\n'));
    process.exit(1);
  }
}
