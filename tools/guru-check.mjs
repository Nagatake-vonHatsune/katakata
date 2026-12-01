// Teacher material (Guru) check, run by npm run content:check (tools/check-content.mjs) and the unit tests.
//
// content/guru/<lang>/cNN.json holds one chapter's classroom material, ported from Cikgu Sensai (frozen 30 Nov 2026) in the
// format content/schema/guru.schema.json. This file checks, for every Guru file:
// - the schema, the file name (cNN = chapter, id gNN) and that a Kelas pack exists for the chapter;
// - links: every card, frame, grammar point and ledger row it names exists, at or before the chapter; every plan step's `ref`
//   names a component of the file; component IDs are unique;
// - time: each block's steps run back to back from minute 0 to its 45 minutes (the fast course's steps too);
// - the conversation: filling the gapped version with gap_key gives the model, line by line;
// - Malay: every Malay string passes the shared stage rules (content/rules/) at the chapter, with every check blocking
//   (affix, Malaysian form, register, ledger placement, ledger gap), as for Stage 2 Kelas packs. Malay is a field named `ms`,
//   an entry of `gap_key`, or a «…» span in any other string; ‹…› marks a root or standard form named in a card note (only the
//   Malaysian-form check applies). The Guru text of chapter N is checked after the core packs of chapters 1 to N (Kelas, then
//   Dunia, as the guard orders them), so the register check sees what the course taught by then; it is its own unit and
//   never counts as teaching for anything else;
// - unmarked Malay: a ledger word outside «…» in an English or Japanese string fails, so Malay cannot slip past the checks
//   (product names and English homographs are listed below).
// Japanese is a draft until a file's ja_review is "reviewed"; the Guru screen says so.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { Checker, loadLedger, tokens } from './stage-rules.mjs';
import { guardChapter, packSegments } from './affix-guard.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const GURU_DIR = join(ROOT, 'content', 'guru');

export const TARGET = /«([^«»‹›]+)»/g;
export const MENTION = /‹([^«»‹›]+)›/g;

// Product and screen names written in English text without marks (they are names, not Malay teaching).
const PRODUCT_NAMES = ['Kata-Kata', 'Sedia Kelas', 'Tanya Cikgu', 'Cikgu Sensai', 'Susun Ayat', 'Kad Kata', 'Cari Benda', 'Nombor & Masa', 'Dunia', 'Jambatan', 'Laju', 'Kelas', 'Hanashishou', 'Guru', 'Kamus Dewan'];
// English (or romanised Japanese) words spelt like a ledger entry; Cikgu Sensai's ENGLISH_HOMOGRAPHS plus the ones these files use.
export const ENGLISH_HOMOGRAPHS = new Set(
  ('zip main oh pun best bank hotel menu fail golf set unit april september november hospital internet kilometer pen tin batik ' +
    'bernama label badminton travel hiking deadline slot mamak ' +
    'formal digit idea a b c d e i k l o r u ng kh aa am pm ok per cafe platform hall town radio').split(' '),
);

/** content/guru/mentions.json: every ‹…› term with its source (Cikgu Sensai's malay-mentions.json rule). */
export function loadMentions(dir = GURU_DIR) {
  const f = join(dir, 'mentions.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).mentions : {};
}

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.json') ? [p] : [];
  });
}

/** Every Guru file on disk, parsed, with `_file` (repo-relative path). */
export function loadGuruFiles(dir = GURU_DIR) {
  return walk(dir)
    .filter((f) => basename(f) !== 'mentions.json')
    .sort()
    .map((f) => ({ ...JSON.parse(readFileSync(f, 'utf8')), _file: relative(ROOT, f) }));
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/**
 * Every string in a Guru file with its JSON path, its role and how the checker reads it.
 * role: 'ms' (whole string Malay), 'prose' (Malay only inside «» / ‹›), 'name' (speaker or label: not checked).
 * kind/field for the stage checker: test items are 'test' (prompt or answer_key); everything else is 'model'.
 */
export function guruStrings(g) {
  const out = [];
  const visit = (v, path, ctx) => {
    if (typeof v === 'string') {
      const keyName = path[path.length - 1];
      const parent = path[path.length - 2];
      let role = 'prose';
      if (keyName === 'ms' || parent === 'gap_key' || parent === 'examples' || keyName === 'a' && ctx.qa || keyName === 'b' && ctx.qa || keyName === 'read' && ctx.test || keyName === 'model' && ctx.write) role = 'ms';
      if (keyName === 'speaker' || keyName === 'label' || keyName === 'id' || keyName === 'card' || keyName === 'frame' || keyName === 'ref' ||
          keyName === 'type' || keyName === 'sub_type' || keyName === 'block' || keyName === 'schema' || keyName === 'lang' || keyName === 'status' ||
          keyName === 'ja_review' || parent === 'source' || parent === 'files' || parent === 'cards' || parent === 'core' || parent === 'frames' ||
          parent === 'points' || parent === 'ledger' || keyName === 'where') role = 'name';
      if (path[0] === 'source') role = 'name';
      let kind = 'model';
      let field;
      if (ctx.test) {
        kind = 'test';
        field = keyName === 'answer' ? 'answer_key' : 'prompt';
      }
      out.push({ path: path.join('.'), text: v, role, kind, field, ja: keyName === 'ja' || (parent === 'ja' && path[0] !== 'source') });
      return;
    }
    if (Array.isArray(v)) return v.forEach((x, i) => visit(x, [...path, i], ctx));
    if (isObj(v)) {
      for (const [k, x] of Object.entries(v)) {
        if (k.startsWith('_')) continue;
        const next = { ...ctx };
        if (k === 'qa') next.qa = true;
        if (k === 'items' && path[0] === 'tests') next.test = true;
        if (k === 'write' || k === 'tasks' && path[0] === 'writing') next.write = true;
        visit(x, [...path, k], next);
      }
    }
  };
  visit(g, [], {});
  return out;
}

/** The Malay spans of one string: [{text, mention}] ('ms' role: the whole string). */
export function malaySpans(s) {
  if (s.role === 'name') return [];
  if (s.role === 'ms') return [{ text: s.text, mention: false }];
  return [...[...s.text.matchAll(TARGET)].map((m) => ({ text: m[1], mention: false })), ...[...s.text.matchAll(MENTION)].map((m) => ({ text: m[1], mention: true }))];
}

/** Text of a prose string outside «…» and ‹…›, with product names and IDs taken out: what must not contain Malay. */
export function unmarked(text) {
  let t = text.replace(TARGET, ' ').replace(MENTION, ' ');
  t = t.replace(/\b(?:ms|L)-[A-Za-z0-9-]+/g, ' ').replace(/\b[cxg]\d\d\b/g, ' ');
  for (const n of PRODUCT_NAMES) t = t.split(n).join(' ');
  return t;
}

/** Component IDs a plan step may name. */
export function componentIds(g) {
  const ids = [];
  for (const k of ['opener', 'grammar', 'examples', 'fast']) if (g[k]?.id) ids.push(g[k].id);
  for (const k of ['drills', 'conversations', 'listening', 'reading', 'writing', 'review', 'tasks', 'culture', 'tests', 'skills']) for (const c of g[k] ?? []) ids.push(c.id);
  for (const n of g.grammar?.notes ?? []) ids.push(n.id);
  return ids;
}

function checkSteps(steps, minutes, where, errors) {
  let at = 0;
  for (const s of steps) {
    if (s.from !== at) errors.push(`${where}: step ${s.from}–${s.to} should start at minute ${at}`);
    if (s.to <= s.from) errors.push(`${where}: step ${s.from}–${s.to} ends before it starts`);
    at = s.to;
  }
  if (at !== minutes) errors.push(`${where}: steps end at minute ${at}, not ${minutes}`);
}

const fill = (line, answers) => line.replace(/___/g, () => answers.shift() ?? '___');

/**
 * Check every Guru file. `packs`: the validated content packs (tools/check-content.mjs). Returns {errors, files}.
 * @param {any[]} packs
 * @param {{files?: any[], checker?: Checker, ledger?: any[]}} [opts]
 */
export function checkGuru(packs, opts = {}) {
  const errors = [];
  const schema = JSON.parse(readFileSync(join(ROOT, 'content', 'schema', 'guru.schema.json'), 'utf8'));
  const validate = new Ajv({ allErrors: true }).compile(schema);
  const files = opts.files ?? loadGuruFiles();
  const ledger = opts.ledger ?? loadLedger();
  const ledgerIds = new Set(ledger.map((r) => r.ID));
  const ledgerWords = new Set(
    ledger.filter((r) => r['Review status'] !== 'Retired').flatMap((r) => r.Malay.replace(/\([^)]*\)/g, '').split('/')).flatMap((f) => tokens(f)),
  );
  const checker = opts.checker ?? new Checker();
  const mentions = opts.mentions ?? loadMentions();
  const cards = new Map();
  for (const p of packs) for (const c of p.cards) cards.set(c.id, c);
  const frames = new Map();
  for (const p of packs.filter((x) => x.kind === 'kelas')) for (const f of p.frames ?? []) frames.set(f.id, p.chapter);
  const core = packs
    .filter((p) => p.kind !== 'stretch' && guardChapter(p) !== null)
    .sort((a, b) => guardChapter(a) - guardChapter(b) || (a.kind === 'kelas' ? -1 : 1) - (b.kind === 'kelas' ? -1 : 1));
  const ok = [];
  const seenChapters = new Set();

  for (const g of files) {
    const at = g._file;
    const { _file, ...data } = g;
    if (!validate(data)) {
      for (const e of validate.errors) errors.push(`${at}: schema ${e.instancePath || '/'} ${e.message}`);
      continue;
    }
    const N = g.chapter;
    const nn = String(N).padStart(2, '0');
    if (basename(at) !== `c${nn}.json`) errors.push(`${at}: chapter ${N} belongs in c${nn}.json`);
    if (g.id !== `g${nn}`) errors.push(`${at}: id must be g${nn}`);
    if (!at.split(/[\\/]/).includes(g.lang)) errors.push(`${at}: lang ${g.lang} must match its folder`);
    if (seenChapters.has(N)) errors.push(`${at}: a second Guru file for chapter ${N}`);
    seenChapters.add(N);
    if (!packs.some((p) => p.kind === 'kelas' && p.chapter === N)) errors.push(`${at}: no Kelas pack for chapter ${N}`);

    // Links
    const ids = componentIds(g);
    const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
    for (const d of new Set(dup)) errors.push(`${at}: component id ${d} is used twice`);
    const pointIds = new Set(g.grammar.points.map((p) => p.id));
    for (const p of g.grammar.points) if (Number(p.id.slice(4, 6)) !== N) errors.push(`${at}: grammar point ${p.id} is not a chapter ${N} point`);
    const walkRefs = (v, path) => {
      if (Array.isArray(v)) return v.forEach((x, i) => walkRefs(x, [...path, i]));
      if (!isObj(v)) return;
      for (const [k, x] of Object.entries(v)) {
        const here = [...path, k].join('.');
        const list = Array.isArray(x) ? x : [x];
        if (k === 'card' || (k === 'cards' && path[0] !== 'tasks') || k === 'core') {
          for (const id of list.filter((y) => typeof y === 'string')) {
            const c = cards.get(id);
            if (!c) errors.push(`${at}: ${here} card ${id} does not exist`);
            else if (typeof c.chapter !== 'number' || c.chapter > N) errors.push(`${at}: ${here} card ${id} is from chapter ${c.chapter}, after ${N}`);
          }
        }
        if (k === 'frame' || k === 'frames') {
          for (const id of list) {
            if (!frames.has(id)) errors.push(`${at}: ${here} frame ${id} does not exist`);
            else if (frames.get(id) > N) errors.push(`${at}: ${here} frame ${id} is from chapter ${frames.get(id)}, after ${N}`);
          }
        }
        if (k === 'points') {
          for (const id of list) if (typeof id === 'string' && !pointIds.has(id)) errors.push(`${at}: ${here} grammar point ${id} is not in grammar.points`);
        }
        if (k === 'ledger') for (const id of list) if (!ledgerIds.has(id)) errors.push(`${at}: ${here} ledger row ${id} does not exist`);
        if (k === 'ref' && !ids.includes(x)) errors.push(`${at}: ${here} names no component (${x})`);
        walkRefs(x, [...path, k]);
      }
    };
    walkRefs(g, []);

    // Time
    for (const b of g.plan.blocks) checkSteps(b.steps, b.minutes, `${at}: plan block ${b.id}`, errors);
    const blockIds = g.plan.blocks.map((b) => `${b.unit ? b.unit + ' ' : ''}${b.id}`);
    for (const d of new Set(blockIds.filter((x, i) => blockIds.indexOf(x) !== i))) errors.push(`${at}: plan block ${d} is listed twice`);
    const units = (g.plan.units ?? []).map((u) => u.id);
    const walkUnits = (v, path) => {
      if (Array.isArray(v)) return v.forEach((x, i) => walkUnits(x, [...path, i]));
      if (!isObj(v)) return;
      if (typeof v.unit === 'string' && !units.includes(v.unit)) errors.push(`${at}: ${path.join('.')} unit ${v.unit} is not in plan.units`);
      for (const [k, x] of Object.entries(v)) if (k !== 'units') walkUnits(x, [...path, k]);
    };
    walkUnits(g, []);
    if (g.fast) checkSteps(g.fast.steps, g.fast.minutes, `${at}: fast course`, errors);

    // Conversations: the gapped version filled from gap_key is the model.
    for (const c of g.conversations) {
    const answers = [...c.gap_key];
    const gaps = c.gapped.reduce((n, l) => n + (l.ms?.match(/___/g)?.length ?? 0), 0);
    if (gaps !== c.gap_key.length) errors.push(`${at}: ${c.id} has ${gaps} gaps but ${c.gap_key.length} gap_key entries`);
    if (c.gapped.length !== c.model.length) errors.push(`${at}: ${c.id} gapped has ${c.gapped.length} lines, the model ${c.model.length}`);
    else
      c.gapped.forEach((l, i) => {
        const m = c.model[i];
        if (l.ms === undefined || m.ms === undefined) return;
        const filled = fill(l.ms, answers);
        if (filled !== m.ms || l.speaker !== m.speaker) errors.push(`${at}: ${c.id} line ${i + 1}: filled «${filled}» is not the model «${m.ms}»`);
      });
    }

    // Malay
    const strings = guruStrings(g);
    const unit = `guru-c${nn}`;
    const segs = [];
    for (const s of strings) {
      for (const span of malaySpans(s)) {
        if (span.mention && !(span.text in mentions)) errors.push(`${at}: ${s.path}: ‹${span.text}› is not listed with a source in content/guru/mentions.json`);
        segs.push({ unit, chapter: N, source: `${at}#${s.path}`, text: span.text, source_text: s.text, kind: span.mention ? 'mention' : s.kind, field: s.field });
      }
      if (s.role === 'prose') {
        const words = tokens(unmarked(s.text)).filter((w) => ledgerWords.has(w) && !ENGLISH_HOMOGRAPHS.has(w) && !checker.proper.has(w));
        if (words.length) errors.push(`${at}: ${s.path}: Malay outside «…»: ${[...new Set(words)].join(', ')} in "${s.text}"`);
      }
      if (/[«»‹›]/.test(s.text.replace(TARGET, '').replace(MENTION, ''))) errors.push(`${at}: ${s.path}: unbalanced «» or ‹› in "${s.text}"`);
    }
    const before = core.filter((p) => guardChapter(p) <= N).flatMap(packSegments);
    const r = checker.inspect([...before, ...segs]);
    for (const e of [...Object.values(r.violations), ...Object.values(r.ledger_gaps)].filter((v) => v.unit === unit))
      for (const ev of e.evidence) errors.push(`${at}: ${e.check} «${e.term}» in «${ev.text}» (${ev.source.split('#')[1]}): ${e.reasons.join(' ')}`);
    ok.push({ file: at, chapter: N, segments: segs.length });
  }
  return { errors, files: ok };
}

/** Item counts of one Guru file by type (for reports and the template). */
export function guruCounts(g) {
  const lines = (ls) => (ls ?? []).filter((l) => l.ms !== undefined).length;
  const drillItems = (g.drills ?? []).reduce((n, d) => n + d.parts.reduce((m, p) => m + p.items.length, 0), 0);
  return {
    plan_blocks: g.plan.blocks.length,
    plan_steps: g.plan.blocks.reduce((n, b) => n + b.steps.length, 0),
    grammar_points: g.grammar.points.length,
    grammar_notes: g.grammar.notes.length,
    grammar_qa: g.grammar.notes.reduce((n, x) => n + x.qa.length, 0),
    examples: g.examples.groups.reduce((n, x) => n + x.items.length, 0),
    drills: (g.drills ?? []).length,
    drill_items: drillItems,
    conversations: g.conversations.length,
    conversation_model_turns: g.conversations.reduce((n, c) => n + lines(c.model), 0),
    conversation_gaps: g.conversations.reduce((n, c) => n + c.gap_key.length, 0),
    conversation_changed_turns: g.conversations.reduce((n, c) => n + lines(c.changed.lines), 0),
    listening: (g.listening ?? []).length,
    listening_lines: (g.listening ?? []).reduce((n, x) => n + lines(x.script), 0),
    listening_questions: (g.listening ?? []).reduce((n, x) => n + x.questions.length, 0),
    reading: (g.reading ?? []).length,
    reading_questions: (g.reading ?? []).reduce((n, x) => n + x.questions.length, 0),
    writing_tasks: (g.reading ?? []).reduce((n, x) => n + (x.write?.length ?? 0), 0) + (g.writing ?? []).reduce((n, x) => n + x.tasks.length, 0),
    review_blocks: (g.review ?? []).length,
    task_cards: (g.tasks ?? []).reduce((n, x) => n + x.cards.length, 0),
    culture_notes: (g.culture ?? []).length,
    tests: g.tests.length,
    test_items: g.tests.reduce((n, x) => n + x.items.length, 0),
    skills_blocks: (g.skills ?? []).length,
    fast_core_words: g.fast?.core.length ?? 0,
  };
}
