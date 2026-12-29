#!/usr/bin/env node
// The checks for a course in another language than Malay (content/<lang>/kelas, content/<lang>/bacaan), part of `npm run content:check`.
// The language's own rules are data, content/rules/<lang>.json, so this file names no language:
//   - the format (course-pack.schema.json, course-bacaan.schema.json) and IDs that say the course, the chapter and their order;
//   - the chapter word gate: every word of every pattern sentence, dialogue line, wrong reply and reading is a card of that chapter
//     or an earlier one (or a form its rules open by then, or a name);
//   - the structures: a pattern is not used before the chapter that teaches it, and forms that are never right are caught;
//   - every reply step has two wrong replies with reasons; a meaning in the language being learnt never gives the sentence away;
//   - every sentence of a teacher page passes it too (content/<lang>/guru, course-guru.schema.json);
//   - every drill sentence passes the same gate, its wrong answers are explained and never right (content/<lang>/latihan);
//   - a chapter's ⚡ stage (content/<lang>/stretch, course-stretch.schema.json) uses the words of its chapter, the ones before it and its
//     own, teaches no word another card teaches, and gives every pattern a decoy that is a tile of none of its sentences;
//   - every card stands on a row of the shared word sheet's tab for the language (tools/ledger/multilingual.mjs checks the meanings).
// `node tools/course-check.mjs [--words]` runs it alone; --words lists the words each chapter adds.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { bareJa, bareKanji, JaGate, kanaJa, plainJa } from './ja-reader.mjs';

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
  return { lang, rules: json(join(root, 'content', 'rules', `${lang}.json`)), packs: read('kelas'), stretch: read('stretch'), readings: read('bacaan'), drills: read('latihan'), pages: read('guru') };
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

/** The words gate of a course: by spaces, or Japanese read piece by piece (tools/ja-reader.mjs). */
export const gateFor = (rules, packs) => (rules.reader === 'ja' ? new JaGate(rules, packs) : new WordGate(rules, packs));

/** The structure rules a text breaks at a chapter. */
export function ruleHits(rules, raw, chapter) {
  const text = rules.reader === 'ja' ? bareJa(raw) : raw;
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
/** Every {en, ja, ms} in a value, with its path. (A line of the Japanese course has no Japanese meaning.) */
function* meanings(x, path = '') {
  if (!x || typeof x !== 'object') return;
  if (typeof x.ja === 'string' && typeof x.ms === 'string') yield { path, m: x };
  for (const [k, v] of Object.entries(x)) yield* meanings(v, path ? `${path}.${k}` : k);
}
const flat = (s) => (/[\u3040-\u30ff\u4e00-\u9fff]/.test(s) ? plainJa(s).replace(/[^\p{L}\p{N}]+/gu, '') : s.toLowerCase().replace(/[^a-z0-9' ]+/g, '').trim());

/** A drill item's sentence, and the sentence with another word in its gap. */
const joinText = (...parts) => parts.join('').replace(/\s+/g, ' ').replace(/\s+([.,?!。、？！])/g, '$1').trim();
export const drillText = (it) => joinText(...it.gap);
export const drillFill = (it, w) => joinText(it.gap[0], it.gap[0].trim() || !w ? w : w[0].toUpperCase() + w.slice(1), it.gap[2]);

/** The problems of a course's drills (content/<lang>/latihan): the right sentences pass the chapter's checks, the wrong ones are wrong
 *  on purpose but use only known words, every slip is explained, and no question can have two right answers. */
export function drillProblems(lang, drills, gate, check, root) {
  const out = [];
  const okDrill = new Ajv({ allErrors: true }).compile(json(join(root, 'content', 'schema', 'latihan.schema.json')));
  for (const { _file: f, ...d } of drills) {
    if (!okDrill(d)) {
      out.push(...okDrill.errors.map((e) => `${f}: schema ${e.instancePath || '/'} ${e.message}`));
      continue;
    }
    if (d.lang !== lang || d.id !== `c${pad(d.chapter)}` || !f.endsWith(`/${d.id}.json`)) out.push(`${f}: lang, id, chapter and file name do not agree`);
    const used = new Set();
    d.steps.forEach((s, i) => {
      const at = `step ${s.id}`;
      if (s.id !== 'abcde'[i]) out.push(`${f}: step ${i + 1} is ${s.id}`);
      if (!s.items[s.example]) out.push(`${f}: ${at} has no item ${s.example} for its card`);
      if (new Set(s.items.map((it) => it.gap[1])).size < 2 && !s.round.includes('hear')) out.push(`${f}: ${at} always has the same word in the gap`);
      const texts = new Map();
      const cues = { en: new Map(), ja: new Map(), ms: new Map() };
      for (const it of s.items) {
        const text = drillText(it);
        const where = `${at} «${text}»`;
        check(f, d.chapter, at, text);
        if (it.ask) check(f, d.chapter, `${at} question`, it.ask);
        for (const a of it.alts ?? []) check(f, d.chapter, `${at} other wording`, a);
        const k = flat(`${it.ask ?? ''}|${text}`);
        if (texts.has(k)) out.push(`${f}: ${where} is there twice`);
        texts.set(k, it);
        if (flat(it.meaning[lang]) === flat(text)) out.push(`${f}: ${where}: its ${lang} meaning is the sentence itself; give the situation`);
        const slips = it.slips ?? it.wrong.map(([w, n]) => [drillFill(it, w), n]);
        for (const [w, n] of [...it.wrong, ...slips]) {
          used.add(n);
          if (!d.slips[n]) out.push(`${f}: ${where}: slip «${n}» for «${w}» has no words`);
        }
        const mine = new Set([text, ...(it.alts ?? [])].map(flat));
        for (const w of [...it.wrong.map(([x]) => drillFill(it, x)), ...slips.map(([x]) => x)]) {
          if (mine.has(flat(w))) out.push(`${f}: ${where}: «${w}» is offered as wrong and is right`);
          // A slip word is a whole word; in Japanese it is the wrong piece inside a phrase (高いじゃない).
          const miss = gate.unknown(w, d.chapter).filter((x) => !(d.slip_words ?? []).some((y) => (lang === 'ja' ? x.includes(y) : x === y)));
          if (miss.length) out.push(`${f}: ${where}: the wrong «${w}» uses ${miss.join(', ')}, not taught by chapter ${d.chapter}`);
        }
        if (new Set(it.wrong.map(([w]) => flat(w))).size !== it.wrong.length || new Set(slips.map(([w]) => flat(w))).size !== slips.length) out.push(`${f}: ${where} has the same wrong answer twice`);
        // A read or listening question offers other items' meanings: two items with one meaning would both be right.
        for (const l of ['en', 'ja', 'ms']) {
          const c = `${it.meaning[l]}`;
          const was = cues[l].get(c);
          if (was && s.round.some((x) => x === 'read' || x === 'hear')) out.push(`${f}: ${where} and «${drillText(was)}» have the same ${l} meaning`);
          cues[l].set(c, it);
          for (const n of it.not ?? []) if (n[l] === c) out.push(`${f}: ${where}: a wrong ${l} meaning is its own`);
        }
      }
    });
    for (const k of Object.keys(d.slips)) if (!used.has(k)) out.push(`${f}: slip «${k}» is never used`);
    for (const { path, m } of meanings(d)) if (!JA.test(m.ja)) out.push(`${f}: ${path}.ja «${m.ja}» is not Japanese`);
  }
  return out;
}

const SPAN = /«([^«»]+)»/g;
/** The problems of a course's teacher pages (content/<lang>/guru): every sentence a learner reads or says passes the chapter's checks,
 *  and so does every «…» in a note; ‹…› is a slip or a word named, so it is not checked. */
export function pageProblems(lang, pages, packs, drills, check, root) {
  const out = [];
  const okPage = new Ajv({ allErrors: true }).compile(json(join(root, 'content', 'schema', 'course-guru.schema.json')));
  for (const { _file: f, ...d } of pages) {
    if (!okPage(d)) {
      out.push(...okPage.errors.map((e) => `${f}: schema ${e.instancePath || '/'} ${e.message}`));
      continue;
    }
    const pack = packs.find((p) => p.chapter === d.chapter);
    if (!pack || d.lang !== lang || d.id !== `g${pad(d.chapter)}` || !f.endsWith(`/c${pad(d.chapter)}.json`)) out.push(`${f}: no chapter ${d.chapter} pack, or its lang, id or file name does not agree`);
    const drill = drills.find((x) => x.chapter === d.chapter);
    d.grammar.forEach((g, i) => {
      if (g.id !== 'abcdef'[i]) out.push(`${f}: grammar note ${i + 1} is ${g.id}`);
      for (const p of g.patterns) {
        if (!pack?.patterns.some((x) => x.id === `${lang}-c${pad(d.chapter)}-${p}`)) out.push(`${f}: note ${g.id} names pattern ${p}, which the chapter does not have`);
      }
      if (g.drill && !drill?.steps.some((s) => s.id === g.drill)) out.push(`${f}: note ${g.id} names drill ${g.drill}, which the chapter does not have`);
      check(f, d.chapter, `note ${g.id} title`, g.title);
      for (const q of g.qa) for (const x of [q.a, q.b]) check(f, d.chapter, `note ${g.id}`, x);
    });
    for (const s of d.sounds) for (const x of s.lines) check(f, d.chapter, 'sound', x);
    const gaps = d.conversation.lines.flatMap((l) => l.text.match(/\[\[[^\]]+\]\]/g) ?? []);
    if (gaps.length < 5) out.push(`${f}: the conversation has ${gaps.length} gaps, at least 5 wanted`);
    for (const l of d.conversation.lines) check(f, d.chapter, 'conversation', l.text.replace(/\[\[|\]\]/g, ''));
    check(f, d.chapter, 'writing model', d.writing.model);
    for (const x of d.test) {
      if (x.prompt.split('___').length !== 2) out.push(`${f}: test item «${x.prompt}» needs exactly one ___`);
      check(f, d.chapter, 'test', x.prompt.replace('___', x.answer));
    }
    if (new Set(d.test.map((x) => x.prompt)).size !== d.test.length) out.push(`${f}: a test item is there twice`);
    for (const { path, m } of meanings(d)) {
      if (!JA.test(m.ja)) out.push(`${f}: ${path}.ja «${m.ja}» is not Japanese`);
      for (const l of ['en', 'ja', 'ms']) for (const [, span] of m[l].matchAll(SPAN)) check(f, d.chapter, `${path}.${l}`, span);
      // The note says the same thing in every language: the same English is quoted in each.
      const quoted = (l) => [...m[l].matchAll(l === 'ja' ? /«([^«»]+)»|「([^「」]*[A-Za-z][^「」]*)」/g : SPAN)].length;
      if (quoted('en') !== quoted('ms')) out.push(`${f}: ${path}: the Malay quotes ${quoted('ms')} pieces of English, the English ${quoted('en')}`);
    }
  }
  return out;
}

/** The problems of a course's ⚡ stages (content/<lang>/stretch). `packs` are the chapters; `homes` says which card teaches a word. */
export function stretchProblems(lang, rules, stages, packs, homes, checker, root) {
  const out = [];
  const ok = new Ajv({ allErrors: true }).compile(json(join(root, 'content', 'schema', 'course-stretch.schema.json')));
  const coreCards = new Map(packs.flatMap((p) => p.cards.map((c) => [c.id, p.chapter])));
  for (const { _file: f, ...x } of stages) {
    if (!ok(x)) {
      out.push(...ok.errors.map((e) => `${f}: schema ${e.instancePath || '/'} ${e.message}`));
      continue;
    }
    const id = `${lang}-x${pad(x.chapter)}`;
    const chapter = packs.find((p) => p.chapter === x.chapter);
    if (!chapter || x.lang !== lang || x.id !== `x${pad(x.chapter)}` || !f.endsWith(`/${x.id}.json`)) out.push(`${f}: no chapter ${x.chapter} pack, or its lang, id or file name does not agree`);
    else if (JSON.stringify(x.title) !== JSON.stringify(chapter.title)) out.push(`${f}: its title is not the chapter's`);
    x.cards.forEach((c, i) => c.id !== `${id}-${String(i + 1).padStart(3, '0')}` && out.push(`${f}: card ${i + 1} is ${c.id}`));
    x.patterns.forEach((p, i) => p.id !== `${id}-f${pad(i + 1)}` && out.push(`${f}: pattern ${i + 1} is ${p.id}`));
    x.dialogue.lines.forEach((l, i) => l.id !== `${id}-s${pad(i + 1)}` && out.push(`${f}: line ${i + 1} is ${l.id}`));
    // Its own words and those of the chapters up to it; never another ⚡ stage's, which the learner may not have opened.
    const gate = gateFor(rules, [...packs.filter((p) => p.chapter <= x.chapter), x]);
    const check = checker(gate, out);
    const own = new Set(x.cards.map((c) => c.id));
    for (const c of x.cards) {
      const k = `${gate.key(c.text)}|${c.pos}`;
      if (homes.has(k)) out.push(`${f}: ${c.id} «${c.text}» is already ${homes.get(k)}`);
      homes.set(k, c.id);
      for (const n of c.near ?? []) if (!own.has(n) && !(coreCards.get(n) <= x.chapter)) out.push(`${f}: ${c.id} is near «${n}», which is no card of this stage or of a chapter up to it`);
    }
    for (const t of packTexts(x)) check(f, x.chapter, t.at, t.text);
    const sentences = new Set();
    for (const p of x.patterns)
      for (const s of p.sentences) {
        if (sentences.has(flat(s.text))) out.push(`${f}: «${s.text}» is there twice`);
        sentences.add(flat(s.text));
        if (flat(s.meaning[lang] ?? '') === flat(s.text)) out.push(`${f}: ${p.id} «${s.text}»: its ${lang} meaning is the sentence itself; give the situation`);
        const tiles = s.text.split(/[\s‿]+|(?<=[。、？！])/).map(flat);
        for (const d of p.decoys) {
          if (tiles.includes(flat(d))) out.push(`${f}: ${p.id} decoy «${d}» is a tile of «${s.text}»`);
          const miss = gate.unknown(d, x.chapter);
          if (miss.length) out.push(`${f}: ${p.id} decoy «${d}» is not taught by chapter ${x.chapter}`);
        }
      }
    const replies = x.dialogue.lines.filter((l) => l.wrong);
    if (replies.length < 3 || replies.length > 5) out.push(`${f}: ${replies.length} reply steps, 3 to 5 wanted`);
    if (x.dialogue.lines[0].wrong) out.push(`${f}: ${x.dialogue.lines[0].id} opens the dialogue, so it cannot be a reply`);
    for (const l of replies) {
      const all = [l.text, ...l.wrong.map((w) => w.text)].map(flat);
      if (new Set(all).size !== all.length) out.push(`${f}: ${l.id} has the same reply twice`);
    }
    for (const { path, m } of meanings(x)) if (!JA.test(m.ja)) out.push(`${f}: ${path}.ja «${m.ja}» is not Japanese`);
  }
  return out;
}

export function courseProblems({ lang, rules, packs, stretch = [], readings, drills = [], pages = [] }, root = ROOT) {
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
  const gate = gateFor(rules, good);
  const homes = new Map(); // word → the card that teaches it
  const checker = (gate, out) => (file, chapter, at, text, words = true) => {
    // Japanese: every kanji has its reading, and the tile cuts are where the reader puts them (`node tools/ja-cuts.mjs` writes them).
    if (rules.reader === 'ja') {
      const bare = bareKanji(text);
      if (bare.length) out.push(`${file}: ${at} «${text}»: ${bare.join('')} has no reading`);
      else if (gate.cut(text) !== text) out.push(`${file}: ${at} «${text}»: the tiles are cut as «${gate.cut(text)}»`);
    }
    for (const h of ruleHits(rules, text, chapter)) out.push(`${file}: ${at} «${text}»: ${h.id}, ${h.why}`);
    if (!words) return;
    const miss = [...new Set(gate.unknown(text, chapter))];
    if (miss.length) out.push(`${file}: ${at} «${text}» uses ${miss.map((w) => `«${w}»`).join(', ')}, not taught by chapter ${chapter}`);
  };
  const check = checker(gate, out);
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
    if (!pack || r.lang !== lang || !f.endsWith(`/c${pad(r.chapter)}${r.part === 2 ? 'b' : ''}.json`)) out.push(`${f}: no chapter ${r.chapter} pack, or its lang, part or file name does not agree`);
    for (const x of r.patterns) if (!pack?.patterns.some((y) => y.id === x)) out.push(`${f}: pattern ${x} missing`);
    if (JSON.stringify(r.title).match(REF)) out.push(`${f}: the title is shown as it stands, so it takes no slot from a pool`);
    for (const t of readingTexts(r)) check(f, r.chapter, 'reading', t);
  }
  out.push(...drillProblems(lang, drills, gate, check, root));
  out.push(...pageProblems(lang, pages, good, drills, check, root));
  out.push(...stretchProblems(lang, rules, stretch, good, homes, checker, root));
  for (const p of good) if (!readings.some((r) => r.chapter === p.chapter && r.part !== 2)) out.push(`${p._file}: chapter ${p.chapter} has no reading`);
  return out;
}

/** Every card on a row of the language's own tab, with the word the row has; every row's card exists. */
export function courseRowProblems({ lang, packs, stretch = [] }, rows, form) {
  const out = [];
  const cards = new Map([...packs, ...stretch].flatMap((p) => p.cards.map((c) => [c.id, c])));
  const on = new Map();
  for (const r of rows)
    for (const id of r['Kata-Kata (card IDs)'].split(/[,;\s]+/).filter((x) => new RegExp(`^${lang}-[cx]`).test(x))) {
      const c = cards.get(id);
      if (!c) out.push(`${r.ID} «${r[form]}» names ${id}, which is no card`);
      else if (lang === 'ja') {
        // The Japanese tab has the word and its reading apart, the reading in hiragana also for a katakana word.
        // A word of two phrases (気を つけます) stands there without the space.
        const hira = (t) => t.replace(/[ァ-ヶ]/g, (k) => String.fromCharCode(k.charCodeAt(0) - 0x60));
        const one = (t) => t.replaceAll(' ', '');
        if (r[form] !== one(plainJa(c.text)) || r.Reading !== one(hira(kanaJa(c.text)))) out.push(`${id} «${c.text}» stands on ${r.ID} «${r[form]}» (${r.Reading})`);
      }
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
    console.log(`${lang}: ${c.packs.length} chapter(s), ${c.packs.reduce((n, p) => n + p.cards.length, 0)} cards, ${c.drills.reduce((n, d) => n + d.steps.reduce((m, x) => m + x.items.length, 0), 0)} drill sentences, ${c.pages.length} teacher page(s), ${c.stretch.length} ⚡ stage(s) with ${c.stretch.reduce((n, x) => n + x.cards.length, 0)} cards, ${problems.length} problem(s)`);
    for (const p of problems) console.log(`  ✗ ${p}`);
    if (process.argv.includes('--words')) for (const p of c.packs) console.log(`  ${p.chapter}: ${p.cards.map((x) => x.text).join(' · ')}`);
  }
  if (bad) process.exit(1);
}
