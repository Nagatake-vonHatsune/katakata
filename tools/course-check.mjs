#!/usr/bin/env node
// The checks for a course in another language than Malay (content/<lang>/kelas, content/<lang>/bacaan), part of `npm run content:check`.
// The language's own rules are data, content/rules/<lang>.json, so this file names no language:
//   - the format (course-pack.schema.json, course-bacaan.schema.json) and IDs that say the course, the chapter and their order;
//   - the chapter word gate: every word of every pattern sentence, dialogue line, wrong reply and reading is a card of that chapter
//     or an earlier one (or a form its rules open by then, or a name);
//   - the structures: a pattern is not used before the chapter that teaches it, and forms that are never right are caught;
//   - every reply step has two wrong replies with reasons; a meaning in the language being learnt never gives the sentence away;
//   - every card stands on a row of the shared word sheet's tab for the language (tools/ledger/multilingual.mjs checks the meanings).
// `node tools/course-check.mjs [--words]` runs it alone; --words lists the words each chapter adds.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const pad = (n) => String(n).padStart(2, '0');

/** The courses on disk: every folder of content/ that has a rules file of its own. */
export function courses(root = ROOT) {
  return readdirSync(join(root, 'content')).filter((l) => /^[a-z]{2}$/.test(l) && existsSync(join(root, 'content', 'rules', `${l}.json`)));
}

export function loadCourse(lang, root = ROOT) {
  const read = (dir) => {
    const d = join(root, 'content', lang, dir);
    return existsSync(d) ? readdirSync(d).filter((f) => f.endsWith('.json')).sort().map((f) => ({ ...json(join(d, f)), _file: `content/${lang}/${dir}/${f}` })) : [];
  };
  return { lang, rules: json(join(root, 'content', 'rules', `${lang}.json`)), packs: read('kelas'), readings: read('bacaan') };
}

/** The word forms a learner may meet in a chapter. */
export class WordGate {
  constructor(rules, packs) {
    this.rules = rules;
    this.token = new RegExp(rules.token, 'g');
    this.names = new Set(rules.names);
    this.taught = new Map(); // form → the first chapter it is open in
    const add = (form, chapter) => {
      const k = this.key(form);
      if (!(this.taught.get(k) <= chapter)) this.taught.set(k, chapter);
    };
    for (const p of packs)
      for (const c of p.cards) {
        for (const text of [c.text, ...(c.forms ?? [])]) for (const w of this.tokens(text)) add(w, p.chapter);
        // A verb of several words («get up») bends on its first word: gets up, getting up.
        const words = this.tokens(c.text);
        if (words.length !== 1 && c.pos !== 'verb') continue;
        const w = this.key(words[0]);
        for (const e of rules.endings) if (e.pos.includes(c.pos)) for (const end of e.add) for (const f of withEnding(w, end)) add(f, Math.max(p.chapter, e.from));
        for (const i of rules.irregular) for (const f of i.forms[w] ?? []) add(f, Math.max(p.chapter, i.from));
      }
  }
  key(w) {
    return w.replace(/’/g, "'").toLowerCase();
  }
  tokens(text) {
    return text.match(this.token) ?? [];
  }
  known(w, chapter) {
    if (this.names.has(w)) return true;
    const k = this.key(w);
    if (this.taught.get(k) <= chapter) return true;
    // «Ms Aini's», «the manager's»
    if (k.endsWith("'s") && chapter >= this.rules.possessive_from) return this.names.has(w.slice(0, -2)) || this.taught.get(k.slice(0, -2)) <= chapter;
    return false;
  }
  unknown(text, chapter) {
    return this.tokens(text).filter((w) => !this.known(w, chapter));
  }
}

/** A regular ending on a word: study → studies, make → making, stop → stopped, big → bigger. */
export function withEnding(w, end) {
  const consonantY = /[^aeiou]y$/.test(w);
  if (end === 's' && /[^aeiou]o$/.test(w)) return [w + 's', w + 'es']; // kilos, goes
  if (end === 's') return [consonantY ? w.slice(0, -1) + 'ies' : /(?:s|x|z|ch|sh)$/.test(w) ? w + 'es' : w + 's'];
  const base = consonantY && end !== 'ing' ? w.slice(0, -1) + 'i' : /[^aeiouy]e$|ue$|se$|ve$/.test(w) ? w.slice(0, -1) : w;
  const doubled = /^[^aeiou]*[aeiou][bdgklmnprt]$/.test(w) ? [w + w.at(-1) + end] : [];
  return [base + end, ...doubled];
}

/** The structure rules a text breaks at a chapter. */
export function ruleHits(rules, text, chapter) {
  const hits = (list) => list.filter((r) => new RegExp(r.pattern, r.flags ?? '').test(text));
  return [
    ...hits(rules.structures.filter((r) => chapter < r.from)).map((r) => ({ id: r.id, why: `${r.what} starts in chapter ${r.from}` })),
    ...hits(rules.never).map((r) => ({ id: r.id, why: r.why })),
  ];
}

const REF = /\{([a-z]+)(?:\.\d+)?\}/g;
/** Every text of a reading with every value of its pools in turn. */
export function readingTexts(r) {
  const out = new Set();
  const add = (s) => {
    const n = Math.max(1, ...[...s.matchAll(REF)].map((m) => r.pools[m[1]]?.length ?? 1));
    for (let i = 0; i < n; i++) out.add(s.replace(REF, (_, k) => (r.pools[k] ? r.pools[k][i % r.pools[k].length].text : _)));
  };
  add(r.title.text);
  for (const l of r.lines) for (const s of [l.who ?? '', l.text]) add(s);
  for (const q of r.questions) for (const s of [q.q.text, ...(q.options ?? []).map((o) => o.text)]) add(s);
  return [...out].filter(Boolean);
}

/** Every string of the language being learnt in a pack, with where it is. */
export function packTexts(p) {
  return [
    { at: 'title', text: p.title.text },
    ...p.cards.map((c) => ({ at: c.id, text: c.text })),
    ...p.patterns.flatMap((f) => f.sentences.map((s, i) => ({ at: `${f.id} sentence ${i + 1}`, text: s.text }))),
    ...p.dialogue.lines.flatMap((l) => [{ at: l.id, text: l.text }, ...(l.wrong ?? []).map((w, i) => ({ at: `${l.id} wrong reply ${i + 1}`, text: w.text }))]),
  ];
}

// Japanese has kana or kanji; a plain figure («15») reads the same in every language.
const JA = /[\u3040-\u30ff\u4e00-\u9fff]|^[0-9,]+$/;
/** Every {en, ja, ms} in a value, with its path. */
function* meanings(x, path = '') {
  if (!x || typeof x !== 'object') return;
  if (typeof x.ja === 'string' && typeof x.ms === 'string') yield { path, m: x };
  for (const [k, v] of Object.entries(x)) yield* meanings(v, path ? `${path}.${k}` : k);
}
const flat = (s) => s.toLowerCase().replace(/[^a-z0-9' ]+/g, '').trim();

export function courseProblems({ lang, rules, packs, readings }, root = ROOT) {
  const out = [];
  const ajv = new Ajv({ allErrors: true });
  const okPack = ajv.compile(json(join(root, 'content', 'schema', 'course-pack.schema.json')));
  const okReading = ajv.compile(json(join(root, 'content', 'schema', 'course-bacaan.schema.json')));
  const bare = ({ _file, ...x }) => x;
  const good = [];
  for (const p of packs) {
    if (okPack(bare(p))) good.push(p);
    else out.push(...okPack.errors.map((e) => `${p._file}: schema ${e.instancePath || '/'} ${e.message}`));
  }
  good.sort((a, b) => a.chapter - b.chapter);
  good.forEach((p, i) => {
    if (p.chapter !== i + 1) out.push(`${p._file}: chapter ${p.chapter} has no chapter ${i + 1} before it`);
  });
  const gate = new WordGate(rules, good);
  const homes = new Map(); // word → the card that teaches it
  const check = (file, chapter, at, text, words = true) => {
    for (const h of ruleHits(rules, text, chapter)) out.push(`${file}: ${at} «${text}»: ${h.id}, ${h.why}`);
    if (!words) return;
    const miss = [...new Set(gate.unknown(text, chapter))];
    if (miss.length) out.push(`${file}: ${at} «${text}» uses ${miss.map((w) => `«${w}»`).join(', ')}, not taught by chapter ${chapter}`);
  };
  for (const p of good) {
    const f = p._file;
    const id = `${lang}-c${pad(p.chapter)}`;
    if (p.lang !== lang || p.id !== `c${pad(p.chapter)}` || !f.endsWith(`/${p.id}.json`)) out.push(`${f}: lang, id, chapter and file name do not agree`);
    p.cards.forEach((c, i) => c.id !== `${id}-${String(i + 1).padStart(3, '0')}` && out.push(`${f}: card ${i + 1} is ${c.id}`));
    p.patterns.forEach((x, i) => x.id !== `${id}-f${pad(i + 1)}` && out.push(`${f}: pattern ${i + 1} is ${x.id}`));
    p.dialogue.lines.forEach((x, i) => x.id !== `${id}-s${pad(i + 1)}` && out.push(`${f}: line ${i + 1} is ${x.id}`));
    for (const c of p.cards) {
      const k = `${gate.key(c.text)}|${c.pos}`;
      if (homes.has(k)) out.push(`${f}: ${c.id} «${c.text}» is already ${homes.get(k)}`);
      homes.set(k, c.id);
      for (const n of c.near ?? []) if (!p.cards.some((x) => gate.key(x.text) === gate.key(n))) out.push(`${f}: ${c.id} is near «${n}», which is no card of this pack`);
    }
    for (const c of p.prep.cards) if (!p.cards.some((x) => x.id === c)) out.push(`${f}: prep card ${c} missing`);
    for (const c of p.prep.patterns) if (!p.patterns.some((x) => x.id === c)) out.push(`${f}: prep pattern ${c} missing`);
    for (const t of packTexts(p)) check(f, p.chapter, t.at, t.text);
    const sentences = new Map();
    for (const x of p.patterns)
      for (const s of x.sentences) {
        if (sentences.has(flat(s.text))) out.push(`${f}: «${s.text}» is in ${sentences.get(flat(s.text))} and ${x.id}`);
        sentences.set(flat(s.text), x.id);
        if (flat(s.meaning[lang] ?? '') === flat(s.text)) out.push(`${f}: ${x.id} «${s.text}»: its ${lang} meaning is the sentence itself; give the situation`);
      }
    p.dialogue.lines.forEach((l, i) => {
      if (i > 0 && !l.wrong) out.push(`${f}: ${l.id} has no wrong replies`);
      if (i === 0 && l.wrong) out.push(`${f}: ${l.id} opens the dialogue, so it cannot be a reply`);
      const all = [l.text, ...(l.wrong ?? []).map((w) => w.text)].map(flat);
      if (new Set(all).size !== all.length) out.push(`${f}: ${l.id} has the same reply twice`);
    });
    for (const { path, m } of meanings(bare(p))) if (!JA.test(m.ja)) out.push(`${f}: ${path}.ja «${m.ja}» is not Japanese`);
  }
  for (const r of readings) {
    const f = r._file;
    if (!okReading(bare(r))) {
      out.push(...okReading.errors.map((e) => `${f}: schema ${e.instancePath || '/'} ${e.message}`));
      continue;
    }
    const pack = good.find((p) => p.chapter === r.chapter);
    if (!pack || r.lang !== lang || !f.endsWith(`/c${pad(r.chapter)}.json`)) out.push(`${f}: no chapter ${r.chapter} pack, or its lang or file name does not agree`);
    for (const x of r.patterns) if (!pack?.patterns.some((y) => y.id === x)) out.push(`${f}: pattern ${x} missing`);
    for (const t of readingTexts(r)) check(f, r.chapter, 'reading', t);
  }
  for (const p of good) if (!readings.some((r) => r.chapter === p.chapter)) out.push(`${p._file}: chapter ${p.chapter} has no reading`);
  return out;
}

/** Every card on a row of the language's own tab, with the word the row has; every row's card exists. */
export function courseRowProblems({ lang, packs }, rows, form) {
  const out = [];
  const cards = new Map(packs.flatMap((p) => p.cards.map((c) => [c.id, c])));
  const on = new Map();
  for (const r of rows)
    for (const id of r['Kata-Kata (card IDs)'].split(/[,;\s]+/).filter((x) => x.startsWith(`${lang}-c`))) {
      const c = cards.get(id);
      if (!c) out.push(`${r.ID} «${r[form]}» names ${id}, which is no card`);
      else if (![r[form], ...r[form].split('/')].some((w) => w.trim().toLowerCase() === c.text.toLowerCase())) out.push(`${id} «${c.text}» stands on ${r.ID} «${r[form]}»`);
      on.set(id, r.ID);
    }
  for (const [id, c] of cards) if (!on.has(id)) out.push(`${id} «${c.text}» is on no row of the shared word sheet`);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let bad = 0;
  for (const lang of courses()) {
    const c = loadCourse(lang);
    const problems = courseProblems(c);
    bad += problems.length;
    console.log(`${lang}: ${c.packs.length} chapter(s), ${c.packs.reduce((n, p) => n + p.cards.length, 0)} cards, ${problems.length} problem(s)`);
    for (const p of problems) console.log(`  ✗ ${p}`);
    if (process.argv.includes('--words')) for (const p of c.packs) console.log(`  ${p.chapter}: ${p.cards.map((x) => x.text).join(' · ')}`);
  }
  if (bad) process.exit(1);
}
